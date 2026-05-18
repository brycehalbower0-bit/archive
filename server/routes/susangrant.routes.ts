import type { Express, Request, Response, NextFunction } from "express";
import { Client, Environment, FileWrapper } from "square";
import { promises as fs } from "fs";
import path from "path";
import { Readable } from "stream";
import { timingSafeEqual, randomBytes, createHmac } from "crypto";
import multer from "multer";
import nodemailer, { type Transporter } from "nodemailer";
import { logger } from "../lib/logger";
import { DATA_DIR } from "../storage/types";
import { rateLimit } from "../rateLimit";

/**
 * Susan Grant art site — public catalog (SSR + JSON) and admin dashboard.
 *
 * Public:
 *   GET /api/susangrant/catalog        JSON catalog (cached)
 *   POST /api/susangrant/checkout      create a Square-hosted checkout link
 *   GET /susangrant                    SSR'd gallery HTML
 *   GET /susangrant/bio.jpg            bio photo (uploaded /data version wins, falls back to bundled)
 *
 * Admin:
 *   POST /api/susangrant/admin/login   rate-limited password login
 *   POST /api/susangrant/admin/logout  destroys session
 *   GET  /api/susangrant/admin/me      auth status
 *   GET  /api/susangrant/admin/bio     read artist statement and bio paragraphs
 *   PUT  /api/susangrant/admin/bio     overwrite artist statement and bio paragraphs
 *   POST /api/susangrant/admin/bio/image  multipart upload, single image
 *   PUT  /api/susangrant/admin/items/:id  edit title / description / price plus local availability/category metadata
 *   GET  /susangrant/dashboard         the dashboard page (server-side admin session required)
 */

declare module "express-session" {
  interface SessionData {
    susangrantAdmin?: boolean;
  }
}

// ---- Types ------------------------------------------------------------------

interface PrintSummary {
  id: string;
  priceCents: number;
  formattedPrice: string;
  available: boolean;
  onHand: number | null;
  variationId: string | null;
}

interface NormalizedItem {
  id: string;
  title: string;
  description: string | null;
  formattedPrice: string;
  priceCents: number;
  variationId: string | null;
  imageUrl: string | null;
  /** Categories this painting belongs to. Empty array == uncategorized. */
  categories: string[];
  available: boolean;
  onHand: number | null;
  /** Derived: true when a linked print exists AND has stock. */
  printsAvailable: boolean;
  /** Linked print item summary (separate Square item). */
  print: PrintSummary | null;
  updatedAt: string | null;
}

interface CatalogItemMeta {
  /** New canonical field — array of category names. */
  categories?: string[];
  /** Legacy single-category field. Migrated to `categories` on read. */
  category?: string | null;
  available?: boolean;
  onHand?: number | null;
  /** Legacy flag — preserved for items that don't have a linked print yet. */
  printsAvailable?: boolean;
  /** Square catalog object ID of the linked print item. Null/missing = no print. */
  printItemId?: string | null;
  updatedAt?: string;
}

interface CatalogMeta {
  categories: string[];
  items: Record<string, CatalogItemMeta>;
}

interface CatalogResponse {
  items: NormalizedItem[];
  categories: string[];
  /** Square IDs of items that are linked as prints from another item.
   *  Filtered out of the public gallery; surfaced as the originals'
   *  buy-print CTA instead. Always present in the admin response. */
  printIds: string[];
}

// ---- Cache & state ----------------------------------------------------------

const CACHE_TTL_MS = 5 * 60 * 1000;
let cache: { data: CatalogResponse; expiresAt: number } | null = null;
let templateCache: { html: string; readAt: number } | null = null;

function invalidateCatalogCache(): void {
  cache = null;
}

// ---- Square client ----------------------------------------------------------

function buildClient(): Client | null {
  const token = process.env.SQUARE_ACCESS_TOKEN;
  if (!token) return null;
  return new Client({
    accessToken: token,
    environment:
      process.env.SQUARE_ENVIRONMENT === "production"
        ? Environment.Production
        : Environment.Sandbox,
  });
}

function formatPrice(cents: number): string {
  const dollars = cents / 100;
  return dollars % 1 === 0 ? `$${dollars.toFixed(0)}` : `$${dollars.toFixed(2)}`;
}

// ---- Catalog fetch (shared by JSON + SSR) ----------------------------------

async function fetchCatalog(): Promise<CatalogResponse> {
  if (cache && cache.expiresAt > Date.now()) return cache.data;

  const client = buildClient();
  if (!client) throw new Error("Square is not configured");

  const locationId = process.env.SQUARE_LOCATION_ID!;

  const { result } = await client.catalogApi.searchCatalogObjects({
    objectTypes: ["ITEM"],
    includeRelatedObjects: true,
    limit: 200,
  });

  const items = result.objects ?? [];
  const related = result.relatedObjects ?? [];

  const categoriesById = new Map<string, string>();
  const imageUrlById = new Map<string, string>();
  for (const obj of related) {
    if (obj.type === "CATEGORY" && obj.categoryData?.name) {
      categoriesById.set(obj.id, obj.categoryData.name);
    } else if (obj.type === "IMAGE" && obj.imageData?.url) {
      imageUrlById.set(obj.id, obj.imageData.url);
    }
  }

  const variationIds: string[] = items
    .flatMap((item) => item.itemData?.variations ?? [])
    .map((v) => v.id)
    .filter((id): id is string => Boolean(id));

  const inventoryByVariation = new Map<string, number>();
  if (variationIds.length > 0) {
    try {
      const inv = await client.inventoryApi.batchRetrieveInventoryCounts({
        catalogObjectIds: variationIds,
        locationIds: [locationId],
      });
      for (const count of inv.result.counts ?? []) {
        if (!count.catalogObjectId || count.state !== "IN_STOCK") continue;
        inventoryByVariation.set(
          count.catalogObjectId,
          Number(count.quantity ?? "0")
        );
      }
    } catch (invErr) {
      logger.warn("[SUSANGRANT] Inventory lookup failed; assuming all in-stock:", invErr);
    }
  }

  const meta = await readCatalogMeta();

  // First pass: build NormalizedItem records without linked-print enrichment.
  const baseItems: NormalizedItem[] = items
    .filter((obj) => obj.type === "ITEM" && obj.itemData)
    .map((obj) => {
      const data = obj.itemData!;
      const firstVariation = data.variations?.[0]?.itemVariationData;
      const priceMoney = firstVariation?.priceMoney;
      const priceCents = Number(priceMoney?.amount ?? 0);

      const firstImageId = data.imageIds?.[0];
      const imageUrl = firstImageId
        ? imageUrlById.get(firstImageId) ?? null
        : null;

      const squareCategoryNames: string[] = [];
      if (Array.isArray(data.categories)) {
        for (const c of data.categories) {
          const name = c.id ? categoriesById.get(c.id) : undefined;
          if (name) squareCategoryNames.push(name);
        }
      }
      if (squareCategoryNames.length === 0 && data.categoryId) {
        const legacyName = categoriesById.get(data.categoryId);
        if (legacyName) squareCategoryNames.push(legacyName);
      }

      const variationId = data.variations?.[0]?.id ?? null;
      const stockCount = variationId
        ? inventoryByVariation.get(variationId)
        : undefined;
      const itemMeta = meta.items[obj.id] ?? {};
      const onHand = itemMeta.onHand ?? stockCount ?? null;
      const available = itemMeta.available ?? (onHand === null ? true : onHand > 0);

      // Local meta wins over Square's categorization. Once an item has
      // any local meta entry — even an explicitly-empty categories array
      // — that's authoritative. Without this gate, deleting a category
      // that only existed on Square's side would silently reappear here.
      const hasLocalMetaEntry = obj.id in meta.items;
      const localCats = Array.isArray(itemMeta.categories) ? itemMeta.categories : [];
      const categories = hasLocalMetaEntry
        ? localCats
        : squareCategoryNames;

      return {
        id: obj.id,
        title: data.name ?? "Untitled",
        description: data.description ?? null,
        formattedPrice: formatPrice(priceCents),
        priceCents,
        variationId,
        imageUrl,
        categories,
        available,
        onHand,
        printsAvailable: false, // filled in by the second pass below
        print: null,             // filled in by the second pass below
        updatedAt: itemMeta.updatedAt ?? null,
      } as NormalizedItem;
    });

  // Second pass: link prints to their originals.
  const itemsById = new Map<string, NormalizedItem>(baseItems.map((i) => [i.id, i]));
  const printIds = new Set<string>();
  for (const item of baseItems) {
    const itemMeta = meta.items[item.id];
    const printId = itemMeta?.printItemId;
    if (!printId) continue;
    const print = itemsById.get(printId);
    if (!print) continue;
    printIds.add(printId);
    item.print = {
      id: print.id,
      priceCents: print.priceCents,
      formattedPrice: print.formattedPrice,
      available: print.available,
      onHand: print.onHand,
      variationId: print.variationId,
    };
    item.printsAvailable = print.available;
  }
  // Legacy fallback: items that already had printsAvailable in meta keep it
  // as a hint until Susan migrates them to linked print items.
  for (const item of baseItems) {
    if (item.print) continue;
    const legacyFlag = meta.items[item.id]?.printsAvailable;
    if (typeof legacyFlag === "boolean") item.printsAvailable = legacyFlag;
  }

  // Categories surface only if they exist in the meta registry OR are
  // actively referenced by at least one item. We deliberately do NOT
  // union DEFAULT_CATEGORIES here — those are first-run seeds, not
  // invariants. Otherwise deleting a seed category would auto-resurrect
  // it on the next catalog fetch.
  const categories = Array.from(
    new Set([
      ...meta.categories,
      ...baseItems.flatMap((i) => i.categories),
    ])
  ).sort();

  const payload: CatalogResponse = {
    items: baseItems,
    categories,
    printIds: Array.from(printIds),
  };
  cache = { data: payload, expiresAt: Date.now() + CACHE_TTL_MS };

  logger.info(`[SUSANGRANT] Catalog refreshed: ${baseItems.length} items (${printIds.size} prints), ${categories.length} categories`);
  return payload;
}

/**
 * Shape the catalog for public/visitor consumers:
 *  - All items are passed through (prints included so they appear as their
 *    own cards under the Prints filter; admins see exactly the same items
 *    in the dashboard).
 *  - Categories are reordered: the explicit PUBLIC_CATEGORY_ORDER names
 *    come first (in that order), then everything else alphabetically.
 *    Only categories that at least one item actually has are surfaced.
 *
 *  Earlier this function HARD-FILTERED to PUBLIC_CATEGORY_ORDER, which
 *  meant the public site rendered an empty filter row whenever Susan's
 *  items were still tagged with their original Square category names
 *  (e.g. "Lakes and Rivers") instead of the cleaned-up vocabulary. We
 *  now surface every present category and rely on the Manage Categories
 *  panel for removing unwanted buckets.
 */
function publicView(payload: CatalogResponse): CatalogResponse {
  const present = new Set(payload.items.flatMap((i) => i.categories));
  const ordered = PUBLIC_CATEGORY_ORDER.filter((c) => present.has(c));
  const extras = Array.from(present)
    .filter((c) => !PUBLIC_CATEGORY_ORDER.includes(c))
    .sort();
  return {
    items: payload.items,
    categories: [...ordered, ...extras],
    printIds: payload.printIds,
  };
}

// ---- Bio content storage ----------------------------------------------------

const SUSANGRANT_DATA_DIR = path.join(DATA_DIR, "susangrant");
const BIO_CONTENT_PATH = path.join(SUSANGRANT_DATA_DIR, "content.json");
const CATALOG_META_PATH = path.join(SUSANGRANT_DATA_DIR, "catalog-meta.json");
const BIO_IMAGE_EXTS = ["jpg", "jpeg", "png", "webp"] as const;

// Fixed left-to-right order for the public filter row. "All" is rendered
// first by the SSR layer; this array drives everything after it. Categories
// not in this list won't render their own filter button on the public site
// (admin dashboard still shows every category present in the data).
const PUBLIC_CATEGORY_ORDER = ["Prints", "Lake", "Forest", "Golf", "Other"];

// Defaults are the original copy that shipped in susangrant.html.
const DEFAULT_ARTIST_STATEMENT = [
  "My joy is painting local landscapes that are familiar to me through mountain biking, kayaking, hiking, and cross-country skiing. These outdoor activities reflect the Upper Peninsula's independent culture and rugged natural habitats.",
  "My goal as an artist is to capture for you the mood and music of nature before it disappears.",
];

const DEFAULT_BIO_PARAGRAPHS = [
  "My career began as a professional dancer. Now, I enjoy watching my paintbrush dance across a landscape canvas reflecting the music of rustling wind through fall trees, rushing water down a rock-strewn stream, echoing vistas over Lake Superior, and cracking twigs in a snow-covered forest.",
  "As a dancer, I traveled around the world with the opportunity to visit museums, explore the world of art, study masterworks, interact with local artists, and collect museum books.",
  "Moving back to the Upper Peninsula of Michigan I fell in love again with the natural beauty of my birthplace. With serious help from my daughter, an artist, I began painting with acrylics, then worked briefly with oil paints. Water-based oil paints offered a more environmentally friendly alternative, so I now paint exclusively in that medium.",
  "My joy is painting local landscapes that are familiar to me through mountain biking, kayaking, hiking, and cross-country skiing. These outdoor activities reflect the Upper Peninsula's independent culture and rugged natural habitats, which are both slowly giving way to technology and urbanization.",
  "My goal as an artist is to capture for you the mood and music of nature before it disappears.",
];

interface ImageFilter {
  brightness: number;
  contrast: number;
  saturation: number;
}

interface ImageFilters {
  hero: ImageFilter;
  bio: ImageFilter;
}

interface SusanGrantContent {
  artistStatement: string[];
  paragraphs: string[];
  imageFilters: ImageFilters;
}

const DEFAULT_FILTER: ImageFilter = { brightness: 1, contrast: 1, saturation: 1 };
const DEFAULT_FILTERS: ImageFilters = { hero: { ...DEFAULT_FILTER }, bio: { ...DEFAULT_FILTER } };

function normalizeParagraphs(value: unknown): string[] {
  return Array.isArray(value)
    ? value.map((p) => (typeof p === "string" ? p.trim() : "")).filter(Boolean)
    : [];
}

function clampFilterValue(value: unknown): number {
  const n = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(n)) return 1;
  return Math.max(0.3, Math.min(2, Number(n.toFixed(2))));
}

function normalizeFilter(value: unknown): ImageFilter {
  if (!value || typeof value !== "object") return { ...DEFAULT_FILTER };
  const f = value as Record<string, unknown>;
  return {
    brightness: clampFilterValue(f.brightness),
    contrast: clampFilterValue(f.contrast),
    saturation: clampFilterValue(f.saturation),
  };
}

function normalizeFilters(value: unknown): ImageFilters {
  if (!value || typeof value !== "object") return { hero: { ...DEFAULT_FILTER }, bio: { ...DEFAULT_FILTER } };
  const f = value as Record<string, unknown>;
  return {
    hero: normalizeFilter(f.hero),
    bio: normalizeFilter(f.bio),
  };
}

function filterToCss(f: ImageFilter): string {
  return `brightness(${f.brightness}) contrast(${f.contrast}) saturate(${f.saturation})`;
}

async function readBio(): Promise<SusanGrantContent> {
  try {
    const text = await fs.readFile(BIO_CONTENT_PATH, "utf-8");
    const parsed = JSON.parse(text);
    const paragraphs = normalizeParagraphs(parsed?.paragraphs);
    const artistStatement = normalizeParagraphs(parsed?.artistStatement);
    const imageFilters = normalizeFilters(parsed?.imageFilters);
    return {
      artistStatement: artistStatement.length > 0 ? artistStatement : DEFAULT_ARTIST_STATEMENT,
      paragraphs: paragraphs.length > 0 ? paragraphs : DEFAULT_BIO_PARAGRAPHS,
      imageFilters,
    };
  } catch {
    // No content.json yet — use defaults.
  }
  return {
    artistStatement: DEFAULT_ARTIST_STATEMENT,
    paragraphs: DEFAULT_BIO_PARAGRAPHS,
    imageFilters: { hero: { ...DEFAULT_FILTER }, bio: { ...DEFAULT_FILTER } },
  };
}

async function writeBio(content: SusanGrantContent): Promise<void> {
  await fs.mkdir(SUSANGRANT_DATA_DIR, { recursive: true });
  await fs.writeFile(BIO_CONTENT_PATH, JSON.stringify(content, null, 2), "utf-8");
}

/** Returns the absolute path of the uploaded hero image if any /data variant exists. */
async function findUploadedHeroImage(): Promise<string | null> {
  for (const ext of BIO_IMAGE_EXTS) {
    const candidate = path.join(SUSANGRANT_DATA_DIR, `hero.${ext}`);
    try {
      await fs.access(candidate);
      return candidate;
    } catch {
      // try next
    }
  }
  return null;
}

/** Coerce assorted shapes into a clean string[] of trimmed unique categories. */
function normalizeCategoryList(value: unknown, legacySingle?: unknown): string[] {
  const raw: string[] = [];
  if (Array.isArray(value)) {
    for (const v of value) if (typeof v === "string" && v.trim()) raw.push(v.trim());
  } else if (typeof legacySingle === "string" && legacySingle.trim()) {
    raw.push(legacySingle.trim());
  }
  return Array.from(new Set(raw));
}

/**
 * Case-insensitive category canonicalisation. If `name` matches an existing
 * registry entry ignoring case, return the registry's casing so we don't end
 * up with "Lake" and "lake" as separate categories. Otherwise return the
 * trimmed input unchanged.
 */
function canonicalCategoryName(name: string, registry: string[]): string {
  const trimmed = name.trim();
  if (!trimmed) return "";
  const match = registry.find((c) => c.toLowerCase() === trimmed.toLowerCase());
  return match ?? trimmed;
}

/** Dedup a list of categories preserving the first-seen casing. */
function caseDedupe(values: string[]): string[] {
  const seen = new Map<string, string>();
  for (const v of values) {
    const trimmed = v.trim();
    if (!trimmed) continue;
    const key = trimmed.toLowerCase();
    if (!seen.has(key)) seen.set(key, trimmed);
  }
  return Array.from(seen.values());
}

async function readCatalogMeta(): Promise<CatalogMeta> {
  try {
    const text = await fs.readFile(CATALOG_META_PATH, "utf-8");
    const parsed = JSON.parse(text);
    const categories = Array.isArray(parsed?.categories)
      ? parsed.categories.filter((c: unknown): c is string => typeof c === "string" && c.trim().length > 0)
      : [];
    const items: Record<string, CatalogItemMeta> = {};
    if (parsed?.items && typeof parsed.items === "object") {
      for (const [id, meta] of Object.entries(parsed.items as Record<string, unknown>)) {
        if (!meta || typeof meta !== "object") continue;
        const src = meta as Record<string, unknown>;
        const normalizedCats = normalizeCategoryList(src.categories, src.category);
        items[id] = {
          // categories is the canonical field; category is kept as legacy
          // back-compat for any tooling that still reads the singular form.
          categories: normalizedCats,
          category: normalizedCats[0] ?? null,
          available: typeof src.available === "boolean" ? src.available : undefined,
          onHand: typeof src.onHand === "number" && Number.isInteger(src.onHand) && src.onHand >= 0 ? src.onHand : src.onHand === null ? null : undefined,
          printsAvailable: typeof src.printsAvailable === "boolean" ? src.printsAvailable : undefined,
          printItemId: typeof src.printItemId === "string" && src.printItemId.length > 0 ? src.printItemId : src.printItemId === null ? null : undefined,
          updatedAt: typeof src.updatedAt === "string" ? src.updatedAt : undefined,
        };
      }
    }
    return { categories, items };
  } catch {
    return { categories: [], items: {} };
  }
}

async function writeCatalogMeta(meta: CatalogMeta): Promise<void> {
  // Trim, dedup case-insensitively (first casing wins), sort. No
  // DEFAULT_CATEGORIES union — once a delete strips a seed, it stays gone.
  const categories = caseDedupe(meta.categories).sort();
  await fs.mkdir(SUSANGRANT_DATA_DIR, { recursive: true });
  await fs.writeFile(CATALOG_META_PATH, JSON.stringify({ ...meta, categories }, null, 2), "utf-8");
}

/** Returns the absolute path of the uploaded bio image if any /data variant exists. */
async function findUploadedBioImage(): Promise<string | null> {
  for (const ext of BIO_IMAGE_EXTS) {
    const candidate = path.join(SUSANGRANT_DATA_DIR, `bio.${ext}`);
    try {
      await fs.access(candidate);
      return candidate;
    } catch {
      // try next
    }
  }
  return null;
}

// ---- HTML rendering helpers -------------------------------------------------

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function renderTeaserCard(item: NormalizedItem): string {
  const title = escapeHtml(item.title);
  const detail = item.description
    ? `<div class="card-detail">${escapeHtml(item.description)}</div>`
    : "";
  const imgTag = item.imageUrl
    ? `<img src="${escapeHtml(item.imageUrl)}" alt="${title}" loading="lazy">`
    : "";
  return `<div class="teaser-card"><div class="card-img">${imgTag}</div><div class="card-info"><div class="card-title">${title}</div>${detail}<div class="card-price">${escapeHtml(item.formattedPrice)}</div></div></div>`;
}

function renderGalleryCard(item: NormalizedItem, sold: boolean): string {
  const title = escapeHtml(item.title);
  const desc = item.description ? escapeHtml(item.description) : "";
  // JSON-encode so category names containing pipes, ampersands, quotes,
  // or HTML entities round-trip safely through the attribute parser.
  const cat = item.categories.length > 0
    ? ` data-cats="${escapeHtml(JSON.stringify(item.categories))}"`
    : "";
  const imgTag = item.imageUrl
    ? `<img src="${escapeHtml(item.imageUrl)}" alt="${title}" loading="lazy">`
    : "";
  const priceText = sold ? "Sold" : escapeHtml(item.formattedPrice);
  const soldClass = sold ? " sold" : "";
  const buyBadge = !sold ? `<span class="g-badge buy">Buy</span>` : "";
  // Print badge shows whenever a linked print is in stock, even if the
  // original itself is sold — that's the whole point of decoupling them.
  const printsBadge = item.print && item.print.available
    ? `<span class="g-badge prints">Prints</span>`
    : (!item.print && item.printsAvailable ? `<span class="g-badge prints">Prints</span>` : "");
  const printAttrs = item.print && item.print.available
    ? ` data-print-id="${escapeHtml(item.print.id)}" data-print-price="${escapeHtml(item.print.formattedPrice)}"`
    : "";
  return `<div class="gallery-card${soldClass}"${cat} data-item-id="${escapeHtml(item.id)}" data-variation-id="${escapeHtml(item.variationId ?? "")}" data-buy="${sold ? "false" : "true"}"${printAttrs} onclick="openLightbox(this)"><div class="g-img">${imgTag}${buyBadge}${printsBadge}</div><div class="g-title">${title}</div><div class="g-size">${desc}</div><div class="g-price">${priceText}</div></div>`;
}

function renderFilterButton(value: string, label: string, active: boolean): string {
  // Click handler is attached in the public site's DOMContentLoaded hook
  // off data-cat-value, so we avoid the HTML-entity-decoding ambiguity that
  // inline onclick="..." had for names containing & or " or '.
  return `<button class="filter-btn${active ? " active" : ""}" type="button" data-cat-value="${escapeHtml(value)}">${escapeHtml(label)}</button>`;
}

function renderBioParagraphs(paragraphs: string[]): string {
  return paragraphs.map((p) => `<p>${escapeHtml(p)}</p>`).join("");
}

// ---- Template loading -------------------------------------------------------

function resolveSusanSitePath(name: "index" | "dashboard" | "hero" | "bio"): string {
  const isProd = process.env.NODE_ENV === "production";
  const root = isProd
    ? path.resolve(process.cwd(), "dist/client/susan_site")
    : path.resolve(process.cwd(), "client/susan_site");
  if (name === "hero") return path.join(root, "assets/hero.jpg");
  if (name === "bio") return path.join(root, "assets/bio.jpg");
  return path.join(root, `${name}.html`);
}

async function loadGalleryTemplate(): Promise<string> {
  if (templateCache && Date.now() - templateCache.readAt < CACHE_TTL_MS) {
    return templateCache.html;
  }
  const html = await fs.readFile(resolveSusanSitePath("index"), "utf-8");
  templateCache = { html, readAt: Date.now() };
  return html;
}

// ---- Auth helpers -----------------------------------------------------------

function constantTimeEqual(a: string, b: string): boolean {
  // timingSafeEqual requires same-length buffers. Pad both to the longer length
  // and compare; comparing lengths up front would leak length via timing.
  const aBuf = Buffer.from(a, "utf-8");
  const bBuf = Buffer.from(b, "utf-8");
  const maxLen = Math.max(aBuf.length, bBuf.length);
  const aPad = Buffer.alloc(maxLen, 0);
  const bPad = Buffer.alloc(maxLen, 0);
  aBuf.copy(aPad);
  bBuf.copy(bPad);
  // Still compare lengths after timing-safe byte compare to require exact match.
  return timingSafeEqual(aPad, bPad) && aBuf.length === bBuf.length;
}

function requireAdmin(req: Request, res: Response, next: NextFunction): void {
  if (req.session.susangrantAdmin) {
    next();
    return;
  }
  res.status(401).json({ message: "Not authenticated" });
}

// ---- Multer setup -----------------------------------------------------------

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 8 * 1024 * 1024 }, // 8 MB cap on bio photo
  fileFilter: (_req, file, cb) => {
    if (/^image\/(jpe?g|png|webp)$/i.test(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error("Only JPG, PNG, or WebP images allowed"));
    }
  },
});

function extForMime(mime: string): "jpg" | "png" | "webp" {
  if (/png/i.test(mime)) return "png";
  if (/webp/i.test(mime)) return "webp";
  return "jpg";
}

// ---- SMTP (contact form) ----------------------------------------------------

let smtpTransporter: Transporter | null = null;
let smtpReady = false;
function getSmtpTransporter(): Transporter | null {
  if (smtpReady) return smtpTransporter;
  smtpReady = true;
  const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS } = process.env;
  if (!SMTP_HOST || !SMTP_USER || !SMTP_PASS) return null;
  const port = SMTP_PORT ? parseInt(SMTP_PORT, 10) : 587;
  smtpTransporter = nodemailer.createTransport({
    host: SMTP_HOST,
    port,
    secure: port === 465,
    auth: { user: SMTP_USER, pass: SMTP_PASS },
  });
  return smtpTransporter;
}

const EMAIL_REGEX = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

// ---- Route registration ----------------------------------------------------

export function registerSusanGrantRoutes(app: Express): void {
  // ==================== Public: JSON catalog ====================
  // Query param `includePrints=true` returns linked print items in the list
  // (used by the admin dashboard). Default hides them so the public gallery
  // never renders a print as its own card.
  app.get("/api/susangrant/catalog", async (req: Request, res: Response) => {
    try {
      const payload = await fetchCatalog();
      const includePrints = req.query.includePrints === "true" && Boolean(req.session.susangrantAdmin);
      const response = includePrints ? payload : publicView(payload);
      res.set("Cache-Control", includePrints ? "no-store" : "public, max-age=300");
      res.json(response);
    } catch (err) {
      if (err instanceof Error && err.message.includes("not configured")) {
        return res.status(503).json({ message: "Square is not configured on this server." });
      }
      logger.error("[SUSANGRANT] Failed to fetch catalog:", err);
      res.status(500).json({ message: "Failed to fetch catalog" });
    }
  });

  // ==================== Public: Square checkout ====================
  app.post("/api/susangrant/checkout", rateLimit(30, 60 * 1000), async (req: Request, res: Response) => {
    const client = buildClient();
    const locationId = process.env.SQUARE_LOCATION_ID;
    if (!client || !locationId) {
      return res.status(503).json({ message: "Square checkout is not configured on this server." });
    }

    const itemId = req.body?.itemId;
    if (typeof itemId !== "string" || itemId.length === 0) {
      return res.status(400).json({ message: "itemId is required" });
    }

    try {
      const { items } = await fetchCatalog();
      const item = items.find((candidate) => candidate.id === itemId);
      if (!item) {
        return res.status(404).json({ message: "Painting not found" });
      }
      if (!item.available) {
        return res.status(409).json({ message: "This painting is already marked sold." });
      }
      if (!item.variationId) {
        return res.status(409).json({ message: "This painting is missing a Square product variation." });
      }

      const { result } = await client.checkoutApi.createPaymentLink({
        idempotencyKey: randomBytes(16).toString("hex"),
        description: `Susan Grant Art purchase: ${item.title}`,
        order: {
          locationId,
          referenceId: `susangrant:${item.id}`,
          source: { name: "Susan Grant Art website" },
          lineItems: [
            {
              name: item.title,
              quantity: "1",
              catalogObjectId: item.variationId,
              basePriceMoney: { amount: BigInt(item.priceCents), currency: "USD" },
              metadata: { susangrant_item_id: item.id },
            },
          ],
        },
        checkoutOptions: {
          askForShippingAddress: true,
          merchantSupportEmail: "susangrantart@gmail.com",
          allowTipping: false,
        },
        paymentNote: `Susan Grant Art purchase: ${item.title}`,
      });

      const url = result.paymentLink?.url ?? result.paymentLink?.longUrl;
      if (!url) {
        return res.status(502).json({ message: "Square did not return a checkout URL." });
      }
      res.set("Cache-Control", "no-store");
      res.json({ url });
    } catch (err) {
      logger.error("[SUSANGRANT] Square checkout link creation failed:", err);
      res.status(500).json({ message: "Could not start Square checkout. Please try again or contact Susan." });
    }
  });

  // ==================== Public: SSR gallery ====================
  app.get(["/susangrant", "/susangrant/"], async (_req: Request, res: Response) => {
    let template: string;
    try {
      template = await loadGalleryTemplate();
    } catch (err) {
      logger.error("[SUSANGRANT] Failed to read template:", err);
      return res.status(500).send("Failed to load page");
    }

    let teaserHtml = "";
    let filtersHtml = "";
    let availableHtml = "";
    let soldHtml = "";
    let statusHtml = "";
    let statementHtml = "";
    let bioHtml = "";
    let imageFiltersCss = "";

    try {
      const [rawCatalog, bio] = await Promise.all([
        fetchCatalog(),
        readBio(),
      ]);
      const { items, categories } = publicView(rawCatalog);
      imageFiltersCss = `.hero-image{filter:${filterToCss(bio.imageFilters.hero)};} .bio-photo img{filter:${filterToCss(bio.imageFilters.bio)};}`;
      const available = items.filter((i) => i.available);
      const sold = items.filter((i) => !i.available);

      if (items.length === 0) {
        statusHtml = `<div class="gallery-status">New paintings coming soon.</div>`;
      } else {
        teaserHtml = available.slice(0, 3).map(renderTeaserCard).join("");
        availableHtml = available.map((i) => renderGalleryCard(i, false)).join("");
        soldHtml = sold.map((i) => renderGalleryCard(i, true)).join("");
        filtersHtml = [
          renderFilterButton("all", "All", true),
          ...categories.map((c) => renderFilterButton(c, c, false)),
        ].join("");
      }
      statementHtml = renderBioParagraphs(bio.artistStatement);
      bioHtml = renderBioParagraphs(bio.paragraphs);
    } catch (err) {
      logger.error("[SUSANGRANT] SSR catalog fetch failed:", err);
      statusHtml = `<div class="gallery-status">Couldn't load the gallery — refresh to try again.</div>`;
      // Bio still renders from defaults even when catalog fails.
      try {
        const fallbackBio = await readBio();
        statementHtml = renderBioParagraphs(fallbackBio.artistStatement);
        bioHtml = renderBioParagraphs(fallbackBio.paragraphs);
        imageFiltersCss = `.hero-image{filter:${filterToCss(fallbackBio.imageFilters.hero)};} .bio-photo img{filter:${filterToCss(fallbackBio.imageFilters.bio)};}`;
      } catch {
        statementHtml = renderBioParagraphs(DEFAULT_ARTIST_STATEMENT);
        bioHtml = renderBioParagraphs(DEFAULT_BIO_PARAGRAPHS);
        imageFiltersCss = `.hero-image{filter:${filterToCss(DEFAULT_FILTER)};} .bio-photo img{filter:${filterToCss(DEFAULT_FILTER)};}`;
      }
    }

    const html = template
      .replace("<!--SSR:TEASER-->", teaserHtml)
      .replace("<!--SSR:FILTERS-->", filtersHtml)
      .replace("<!--SSR:STATUS-->", statusHtml)
      .replace("<!--SSR:ARTIST_STATEMENT-->", statementHtml)
      .replace("<!--SSR:AVAILABLE-->", availableHtml)
      .replace("<!--SSR:SOLD-->", soldHtml)
      .replace("<!--SSR:BIO-->", bioHtml)
      .replace("/*SSR:IMAGE_FILTERS*/", imageFiltersCss);

    res.set("Cache-Control", "public, max-age=300");
    res.type("html").send(html);
  });

  // ==================== Public: Square webhook ====================
  // Square POSTs catalog/inventory change events here. We verify the HMAC
  // signature with SQUARE_WEBHOOK_SIGNATURE_KEY (set in the Square developer
  // dashboard) and invalidate the catalog cache so visitor-facing changes
  // propagate within seconds instead of waiting on the 5-minute TTL.
  app.post("/api/susangrant/square-webhook", (req: Request, res: Response) => {
    const signatureKey = process.env.SQUARE_WEBHOOK_SIGNATURE_KEY;
    if (!signatureKey) {
      logger.warn("[SUSANGRANT] Webhook received but SQUARE_WEBHOOK_SIGNATURE_KEY is unset; ignoring");
      return res.status(503).json({ message: "Webhook not configured" });
    }

    const notificationUrl = process.env.SQUARE_WEBHOOK_URL;
    if (!notificationUrl) {
      logger.warn("[SUSANGRANT] Webhook received but SQUARE_WEBHOOK_URL is unset; cannot verify");
      return res.status(503).json({ message: "Webhook URL not configured" });
    }

    const signatureHeader = req.header("x-square-hmacsha256-signature");
    if (!signatureHeader) {
      return res.status(400).json({ message: "Missing Square signature header" });
    }

    const rawBody = req.rawBody;
    const bodyString = Buffer.isBuffer(rawBody)
      ? rawBody.toString("utf-8")
      : typeof rawBody === "string"
        ? rawBody
        : "";
    if (!bodyString) {
      return res.status(400).json({ message: "Empty request body" });
    }

    const expectedSig = createHmac("sha256", signatureKey)
      .update(notificationUrl + bodyString)
      .digest("base64");

    const sigBuf = Buffer.from(signatureHeader);
    const expectedBuf = Buffer.from(expectedSig);
    if (sigBuf.length !== expectedBuf.length || !timingSafeEqual(sigBuf, expectedBuf)) {
      logger.warn("[SUSANGRANT] Webhook signature mismatch — ignoring");
      return res.status(401).json({ message: "Invalid signature" });
    }

    // Past this point the request is verifiably from Square. Catalog and
    // inventory events both invalidate the same cache; everything else is
    // a no-op (we still 200 so Square doesn't retry).
    let eventType = "unknown";
    try {
      const parsed = JSON.parse(bodyString);
      eventType = typeof parsed?.type === "string" ? parsed.type : "unknown";
    } catch {
      // Body wasn't JSON — accept it anyway since the signature checked out.
    }

    if (eventType.startsWith("catalog.") || eventType.startsWith("inventory.")) {
      invalidateCatalogCache();
      logger.info(`[SUSANGRANT] Webhook ${eventType} → cache invalidated`);
    } else {
      logger.info(`[SUSANGRANT] Webhook received (${eventType}) — no cache action`);
    }

    res.json({ ok: true });
  });

  // ==================== Admin: manual cache refresh ====================
  app.post("/api/susangrant/admin/refresh", requireAdmin, async (_req, res) => {
    invalidateCatalogCache();
    logger.info("[SUSANGRANT] Admin manually invalidated catalog cache");
    res.json({ ok: true });
  });

  // ==================== Public: contact form ====================
  // Multipart so commission requests can attach a reference image. Rate-limited
  // by IP. Honeypot field 'website' must be empty — bots fill it, humans don't.
  app.post(
    "/api/susangrant/contact",
    rateLimit(5, 60 * 60 * 1000),
    (req, res, next) => {
      // Reuse the same image-only multer config but field name 'attachment'.
      upload.single("attachment")(req, res, (err) => {
        if (err) {
          const msg = err instanceof Error ? err.message : "Upload failed";
          return res.status(400).json({ message: msg });
        }
        next();
      });
    },
    async (req: Request, res: Response) => {
      const honeypot = typeof req.body?.website === "string" ? req.body.website.trim() : "";
      if (honeypot.length > 0) {
        // Silent success so bots don't learn they were filtered.
        logger.info("[SUSANGRANT] Contact form honeypot triggered — drop");
        return res.json({ ok: true });
      }

      const transporter = getSmtpTransporter();
      const toEmail = process.env.CONTACT_TO_EMAIL;
      if (!transporter || !toEmail) {
        return res.status(503).json({ message: "Contact form is not configured on this server." });
      }

      const name = typeof req.body?.name === "string" ? req.body.name.trim() : "";
      const email = typeof req.body?.email === "string" ? req.body.email.trim() : "";
      const message = typeof req.body?.message === "string" ? req.body.message.trim() : "";
      const isCommission = req.body?.commission === "true" || req.body?.commission === true;
      const file = (req as Request & { file?: Express.Multer.File }).file;

      if (!name) return res.status(400).json({ message: "Name is required" });
      if (!EMAIL_REGEX.test(email)) return res.status(400).json({ message: "A valid email is required" });
      if (!message) return res.status(400).json({ message: "Message is required" });
      if (message.length > 5000) return res.status(400).json({ message: "Message is too long (5000 char max)" });

      const fromName = process.env.SMTP_FROM_NAME || "Susan Grant Art Site";
      const fromAddress = process.env.SMTP_USER!;
      const subject = isCommission
        ? `COMMISSION - ${name}`
        : `New inquiry from ${name}`;

      const lines: string[] = [];
      lines.push(`Name:  ${name}`);
      lines.push(`Email: ${email}`);
      if (isCommission) {
        lines.push("Type:  Commission request");
        lines.push("");
        lines.push("Note: Commissions are limited to landscape and nature work.");
        lines.push("Customer may have referenced an existing painting they want a similar piece to.");
      }
      lines.push("");
      lines.push("Message:");
      lines.push(message);
      const text = lines.join("\n");

      const attachments: { filename: string; content: Buffer; contentType: string }[] = [];
      if (isCommission && file) {
        attachments.push({
          filename: `commission-reference.${extForMime(file.mimetype)}`,
          content: file.buffer,
          contentType: file.mimetype,
        });
      }

      try {
        await transporter.sendMail({
          from: `"${fromName}" <${fromAddress}>`,
          to: toEmail,
          replyTo: email,
          subject,
          text,
          attachments,
        });
        logger.info(`[SUSANGRANT] Contact email sent (${isCommission ? "commission" : "inquiry"} from ${email})`);
        res.json({ ok: true });
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        logger.error("[SUSANGRANT] Contact send failed:", err);
        res.status(500).json({ message: `Could not send message: ${msg}` });
      }
    }
  );

  app.get("/susangrant/hero.jpg", async (_req, res) => {
    const uploaded = await findUploadedHeroImage();
    if (!uploaded) {
      res.set("Cache-Control", "public, max-age=86400");
      return res.sendFile(resolveSusanSitePath("hero"));
    }
    res.set("Cache-Control", "no-store"); // updates appear immediately
    res.sendFile(uploaded);
  });

  app.get("/susangrant/hero-default.jpg", (_req, res) => {
    res.set("Cache-Control", "public, max-age=86400");
    res.sendFile(resolveSusanSitePath("hero"));
  });

  // ==================== Public: bio image ====================
  // Prefer an admin-uploaded image in /data; otherwise fall through to
  // express.static which serves the bundled default at /susangrant/bio.jpg.
  app.get("/susangrant/bio.jpg", async (_req, res) => {
    const uploaded = await findUploadedBioImage();
    if (!uploaded) {
      res.set("Cache-Control", "public, max-age=86400");
      return res.sendFile(resolveSusanSitePath("bio"));
    }
    res.set("Cache-Control", "no-store"); // updates should be visible immediately
    res.sendFile(uploaded);
  });

  app.get("/susangrant/bio-default.jpg", (_req, res) => {
    res.set("Cache-Control", "public, max-age=86400");
    res.sendFile(resolveSusanSitePath("bio"));
  });

  // ==================== Dashboard page ====================
  app.get(["/dashboard", "/susangrant-dashboard.html"], (req, res) => {
    if (req.session.susangrantAdmin) {
      return res.redirect(302, "/susangrant/dashboard");
    }
    return res.redirect(302, "/susangrant");
  });

  app.get("/susangrant/dashboard", async (req, res) => {
    if (!req.session.susangrantAdmin) {
      return res.redirect(302, "/susangrant");
    }
    try {
      const html = await fs.readFile(resolveSusanSitePath("dashboard"), "utf-8");
      res.set("Cache-Control", "no-store");
      res.type("html").send(html);
    } catch (err) {
      logger.error("[SUSANGRANT] Failed to read dashboard template:", err);
      res.status(500).send("Failed to load dashboard");
    }
  });

  // ==================== Admin: auth ====================
  app.post(
    "/api/susangrant/admin/login",
    rateLimit(5, 15 * 60 * 1000),
    async (req: Request, res: Response) => {
      const password = req.body?.password;
      if (typeof password !== "string" || password.length === 0) {
        return res.status(400).json({ message: "Password required" });
      }
      const expected = process.env.SUSANGRANT_DASHPASS;
      if (!expected) {
        return res.status(503).json({ message: "Admin login is not configured on this server" });
      }
      if (!constantTimeEqual(password, expected)) {
        return res.status(401).json({ message: "Invalid credentials" });
      }
      // Regenerate session to prevent session fixation.
      await new Promise<void>((resolve, reject) => {
        req.session.regenerate((err) => (err ? reject(err) : resolve()));
      });
      req.session.susangrantAdmin = true;
      await new Promise<void>((resolve, reject) => {
        req.session.save((err) => (err ? reject(err) : resolve()));
      });
      logger.info("[SUSANGRANT] Admin login succeeded");
      res.json({ ok: true });
    }
  );

  app.post("/api/susangrant/admin/logout", (req: Request, res: Response) => {
    req.session.destroy((err) => {
      if (err) {
        logger.error("[SUSANGRANT] Logout failed:", err);
        return res.status(500).json({ message: "Logout failed" });
      }
      res.json({ ok: true });
    });
  });

  app.get("/api/susangrant/admin/me", (req: Request, res: Response) => {
    res.json({ authed: Boolean(req.session.susangrantAdmin) });
  });

  // ==================== Admin: bio text ====================
  app.get("/api/susangrant/admin/bio", requireAdmin, async (_req, res) => {
    const bio = await readBio();
    res.json(bio);
  });

  app.put("/api/susangrant/admin/bio", requireAdmin, async (req, res) => {
    const paragraphs = normalizeParagraphs(req.body?.paragraphs);
    const artistStatement = normalizeParagraphs(req.body?.artistStatement);
    if (!Array.isArray(req.body?.paragraphs) || !Array.isArray(req.body?.artistStatement)) {
      return res.status(400).json({ message: "artistStatement and paragraphs must be arrays of strings" });
    }
    if (artistStatement.length === 0 || paragraphs.length === 0) {
      return res.status(400).json({ message: "Artist statement and bio each need at least one paragraph" });
    }
    if (artistStatement.length > 10 || paragraphs.length > 20) {
      return res.status(400).json({ message: "Too many paragraphs" });
    }
    if ([...artistStatement, ...paragraphs].some((paragraph) => paragraph.length > 5000)) {
      return res.status(400).json({ message: "Paragraph too long (max 5000 chars each)" });
    }
    const current = await readBio();
    await writeBio({ artistStatement, paragraphs, imageFilters: current.imageFilters });
    logger.info("[SUSANGRANT] Artist statement and bio paragraphs updated");
    res.json({ ok: true });
  });

  // ==================== Admin: bio + hero image upload ====================
  function makeImageUploadHandler(prefix: "bio" | "hero") {
    return async (req: Request, res: Response) => {
      const file = (req as Request & { file?: Express.Multer.File }).file;
      if (!file) {
        return res.status(400).json({ message: "No image file uploaded" });
      }
      try {
        await fs.mkdir(SUSANGRANT_DATA_DIR, { recursive: true });
        const ext = extForMime(file.mimetype);
        // Remove other extensions so only the latest variant remains on disk.
        for (const otherExt of BIO_IMAGE_EXTS) {
          if (otherExt === ext) continue;
          try {
            await fs.unlink(path.join(SUSANGRANT_DATA_DIR, `${prefix}.${otherExt}`));
          } catch {
            /* not present */
          }
        }
        await fs.writeFile(path.join(SUSANGRANT_DATA_DIR, `${prefix}.${ext}`), file.buffer);
        logger.info(`[SUSANGRANT] ${prefix} image uploaded (${file.size} bytes, ${ext})`);
        res.json({ ok: true });
      } catch (err) {
        logger.error(`[SUSANGRANT] ${prefix} image upload failed:`, err);
        res.status(500).json({ message: "Failed to save image" });
      }
    };
  }

  const multerWrap = (req: Request, res: Response, next: NextFunction) => {
    upload.single("image")(req, res, (err) => {
      if (err) {
        const msg = err instanceof Error ? err.message : "Upload failed";
        return res.status(400).json({ message: msg });
      }
      next();
    });
  };

  app.post("/api/susangrant/admin/bio/image", requireAdmin, multerWrap, makeImageUploadHandler("bio"));
  app.post("/api/susangrant/admin/hero/image", requireAdmin, multerWrap, makeImageUploadHandler("hero"));

  // ==================== Admin: image filters ====================
  app.put("/api/susangrant/admin/image-filters", requireAdmin, async (req, res) => {
    const heroIn = req.body?.hero;
    const bioIn = req.body?.bio;
    if (!heroIn && !bioIn) {
      return res.status(400).json({ message: "hero and/or bio filter values required" });
    }
    const current = await readBio();
    const next: ImageFilters = {
      hero: heroIn ? normalizeFilter(heroIn) : current.imageFilters.hero,
      bio: bioIn ? normalizeFilter(bioIn) : current.imageFilters.bio,
    };
    await writeBio({ ...current, imageFilters: next });
    logger.info("[SUSANGRANT] Image filters updated");
    res.json({ ok: true, imageFilters: next });
  });

  // ==================== Admin: item write ====================
  app.put("/api/susangrant/admin/items/:id", requireAdmin, async (req, res) => {
    const client = buildClient();
    if (!client) {
      return res.status(503).json({ message: "Square is not configured" });
    }

    const itemId = req.params.id;
    const body = req.body as {
      title?: unknown;
      description?: unknown;
      priceCents?: unknown;
      /** Canonical multi-category field. */
      categories?: unknown;
      /** Legacy single-category field — still accepted for back-compat. */
      category?: unknown;
      available?: unknown;
      onHand?: unknown;
      printsAvailable?: unknown;
    };

    if (body.title !== undefined && (typeof body.title !== "string" || !body.title.trim())) {
      return res.status(400).json({ message: "title must be a non-empty string" });
    }
    if (body.description !== undefined && body.description !== null && typeof body.description !== "string") {
      return res.status(400).json({ message: "description must be a string or null" });
    }
    if (
      body.priceCents !== undefined &&
      (typeof body.priceCents !== "number" ||
        !Number.isInteger(body.priceCents) ||
        body.priceCents < 0)
    ) {
      return res.status(400).json({ message: "priceCents must be a non-negative integer" });
    }
    if (body.categories !== undefined) {
      if (!Array.isArray(body.categories)) {
        return res.status(400).json({ message: "categories must be an array of strings" });
      }
      if ((body.categories as unknown[]).some((c) => typeof c !== "string")) {
        return res.status(400).json({ message: "each category must be a string" });
      }
      if (body.categories.length > 20) {
        return res.status(400).json({ message: "Too many categories (max 20)" });
      }
    }
    if (body.category !== undefined && body.category !== null && typeof body.category !== "string") {
      return res.status(400).json({ message: "category must be a string or null" });
    }
    if (body.available !== undefined && typeof body.available !== "boolean") {
      return res.status(400).json({ message: "available must be a boolean" });
    }
    if (
      body.onHand !== undefined &&
      body.onHand !== null &&
      (typeof body.onHand !== "number" || !Number.isInteger(body.onHand) || body.onHand < 0)
    ) {
      return res.status(400).json({ message: "onHand must be a non-negative integer or null" });
    }
    if (body.printsAvailable !== undefined && typeof body.printsAvailable !== "boolean") {
      return res.status(400).json({ message: "printsAvailable must be a boolean" });
    }

    try {
      const { result } = await client.catalogApi.retrieveCatalogObject(itemId);
      const current = result.object;
      if (!current || current.type !== "ITEM" || !current.itemData) {
        return res.status(404).json({ message: "Item not found" });
      }

      const itemData = { ...current.itemData };
      if (typeof body.title === "string") {
        itemData.name = body.title.trim();
      }
      if (body.description !== undefined) {
        itemData.description = body.description === null ? undefined : (body.description as string);
      }

      // Price lives on the first variation.
      if (body.priceCents !== undefined && itemData.variations && itemData.variations.length > 0) {
        const firstVariation = itemData.variations[0];
        if (firstVariation.itemVariationData) {
          const newVariationData = {
            ...firstVariation.itemVariationData,
            priceMoney: {
              amount: BigInt(body.priceCents as number),
              currency: "USD",
            },
          };
          itemData.variations = [
            { ...firstVariation, itemVariationData: newVariationData },
            ...itemData.variations.slice(1),
          ];
        }
      }

      const hasSquareChanges =
        body.title !== undefined ||
        body.description !== undefined ||
        body.priceCents !== undefined;
      let updatedId = itemId;
      if (hasSquareChanges) {
        const idempotencyKey = randomBytes(16).toString("hex");
        const upsertResp = await client.catalogApi.upsertCatalogObject({
          idempotencyKey,
          object: { ...current, itemData },
        });
        updatedId = upsertResp.result.catalogObject?.id ?? itemId;
      }

      if (
        body.categories !== undefined ||
        body.category !== undefined ||
        body.available !== undefined ||
        body.onHand !== undefined ||
        body.printsAvailable !== undefined
      ) {
        const meta = await readCatalogMeta();
        const existing = meta.items[itemId] ?? {};
        const next: CatalogItemMeta = { ...existing, updatedAt: new Date().toISOString() };
        if (body.categories !== undefined) {
          // Canonicalise each incoming category against the registry so
          // "Lake" vs "lake" collapses to one stored value.
          const cleaned = caseDedupe(
            (body.categories as string[]).map((c) => canonicalCategoryName(c, meta.categories))
          );
          next.categories = cleaned;
          next.category = cleaned[0] ?? null; // legacy mirror
          for (const c of cleaned) {
            if (!meta.categories.some((existing) => existing.toLowerCase() === c.toLowerCase())) {
              meta.categories.push(c);
            }
          }
        } else if (body.category !== undefined) {
          // Legacy single-category path.
          const raw = typeof body.category === "string" ? body.category.trim() : "";
          const category = raw ? canonicalCategoryName(raw, meta.categories) : null;
          next.category = category || null;
          next.categories = category ? [category] : [];
          if (category && !meta.categories.some((existing) => existing.toLowerCase() === category.toLowerCase())) {
            meta.categories.push(category);
          }
        }
        if (typeof body.available === "boolean") next.available = body.available;
        if (body.onHand !== undefined) next.onHand = body.onHand === null ? null : (body.onHand as number);
        if (typeof body.printsAvailable === "boolean") next.printsAvailable = body.printsAvailable;
        meta.items[itemId] = next;
        await writeCatalogMeta(meta);
      }

      invalidateCatalogCache();
      logger.info(`[SUSANGRANT] Updated item ${itemId}`);
      res.json({
        ok: true,
        id: updatedId,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      logger.error(`[SUSANGRANT] Item update failed for ${itemId}:`, err);
      // Surface Square version conflicts so the dashboard can tell the user to refresh.
      if (msg.includes("VERSION_MISMATCH") || msg.includes("409")) {
        return res.status(409).json({ message: "Item was changed elsewhere — refresh and try again." });
      }
      res.status(500).json({ message: "Failed to update item" });
    }
  });

  // ==================== Admin: create new painting ====================
  // Multipart: title (required), description, priceCents (required), category,
  // image (required). Image is uploaded to Square Catalog first; the resulting
  // image ID is attached to the new item.
  app.post(
    "/api/susangrant/admin/items",
    requireAdmin,
    multerWrap,
    async (req, res) => {
      const client = buildClient();
      if (!client) return res.status(503).json({ message: "Square is not configured" });

      const file = (req as Request & { file?: Express.Multer.File }).file;
      const title = typeof req.body?.title === "string" ? req.body.title.trim() : "";
      const description = typeof req.body?.description === "string" ? req.body.description : "";
      const priceCentsRaw = req.body?.priceCents;
      const priceCents = typeof priceCentsRaw === "string" ? parseInt(priceCentsRaw, 10) : priceCentsRaw;

      // Multi-select shape: a JSON-string in `categories`. Single-select
      // shape: a plain string in `category`. Either works; both write both
      // fields on disk for forward + backward compatibility.
      let categoriesIn: string[] = [];
      if (typeof req.body?.categories === "string" && req.body.categories.trim()) {
        try {
          const parsed = JSON.parse(req.body.categories);
          if (Array.isArray(parsed)) categoriesIn = parsed.filter((c): c is string => typeof c === "string");
        } catch {
          /* fall through */
        }
      }
      if (categoriesIn.length === 0 && typeof req.body?.category === "string") {
        const single = req.body.category.trim();
        if (single) categoriesIn = [single];
      }

      if (!title) return res.status(400).json({ message: "title is required" });
      if (!Number.isInteger(priceCents) || priceCents < 0) {
        return res.status(400).json({ message: "priceCents must be a non-negative integer" });
      }
      if (!file) return res.status(400).json({ message: "image file is required" });
      if (categoriesIn.length > 20) {
        return res.status(400).json({ message: "Too many categories (max 20)" });
      }

      try {
        // 1. Upload the image to Square Catalog as a standalone image object.
        const stream = Readable.from(file.buffer);
        const fileWrapper = new FileWrapper(stream, {
          filename: `painting-${Date.now()}.${extForMime(file.mimetype)}`,
          contentType: file.mimetype,
        });
        const imgResp = await client.catalogApi.createCatalogImage(
          {
            idempotencyKey: randomBytes(16).toString("hex"),
            image: {
              type: "IMAGE",
              id: "#new_image",
              imageData: { name: title },
            },
          },
          fileWrapper
        );
        const imageId = imgResp.result.image?.id;
        if (!imageId) {
          return res.status(502).json({ message: "Square did not return an image ID" });
        }

        // 2. Create the catalog item, attached to the new image.
        const tempItemId = "#new_item";
        const tempVariationId = "#new_variation";
        const itemResp = await client.catalogApi.upsertCatalogObject({
          idempotencyKey: randomBytes(16).toString("hex"),
          object: {
            type: "ITEM",
            id: tempItemId,
            itemData: {
              name: title,
              description: description || undefined,
              imageIds: [imageId],
              variations: [
                {
                  type: "ITEM_VARIATION",
                  id: tempVariationId,
                  itemVariationData: {
                    itemId: tempItemId,
                    name: "Original",
                    pricingType: "FIXED_PRICING",
                    priceMoney: { amount: BigInt(priceCents), currency: "USD" },
                  },
                },
              ],
            },
          },
        });
        const newId = itemResp.result.catalogObject?.id;
        if (!newId) {
          return res.status(502).json({ message: "Square did not return an item ID" });
        }

        // 3. Save local metadata (category overrides + timestamp). Always
        // write a meta entry — even if empty — so the "Square fallback"
        // gate in fetchCatalog doesn't surface stale Square categories
        // for items the dashboard explicitly created.
        const meta = await readCatalogMeta();
        const canonical = caseDedupe(
          categoriesIn.map((c) => canonicalCategoryName(c, meta.categories))
        );
        meta.items[newId] = {
          categories: canonical,
          category: canonical[0] ?? null,
          updatedAt: new Date().toISOString(),
        };
        for (const c of canonical) {
          if (!meta.categories.some((existing) => existing.toLowerCase() === c.toLowerCase())) {
            meta.categories.push(c);
          }
        }
        await writeCatalogMeta(meta);

        invalidateCatalogCache();
        logger.info(`[SUSANGRANT] Created new item ${newId} (${title})`);
        res.status(201).json({ ok: true, id: newId });
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        logger.error("[SUSANGRANT] Item create failed:", err);
        res.status(500).json({ message: `Failed to create item: ${msg}` });
      }
    }
  );

  // ==================== Admin: create a linked Print item ====================
  // Creates a new Square catalog item priced & categorized as a print, then
  // records the original→print linkage in catalog-meta. The original's card
  // on the dashboard reflects the new print on next refresh; the public
  // lightbox surfaces a "Buy Print" CTA whenever the print is in stock.
  app.post("/api/susangrant/admin/items/:id/create-print", requireAdmin, async (req, res) => {
    const client = buildClient();
    if (!client) return res.status(503).json({ message: "Square is not configured" });

    const originalId = req.params.id;
    const priceCentsRaw = req.body?.priceCents;
    const priceCents = typeof priceCentsRaw === "number" ? priceCentsRaw : 3500; // default $35
    if (!Number.isInteger(priceCents) || priceCents < 0) {
      return res.status(400).json({ message: "priceCents must be a non-negative integer" });
    }

    try {
      // Load the original so we can clone its image + title onto the print.
      const { result } = await client.catalogApi.retrieveCatalogObject(originalId);
      const original = result.object;
      if (!original || original.type !== "ITEM" || !original.itemData) {
        return res.status(404).json({ message: "Original item not found" });
      }

      const originalTitle = original.itemData.name ?? "Painting";
      const imageIds = original.itemData.imageIds ?? [];

      const tempItemId = "#new_print_item";
      const tempVariationId = "#new_print_variation";
      const itemResp = await client.catalogApi.upsertCatalogObject({
        idempotencyKey: randomBytes(16).toString("hex"),
        object: {
          type: "ITEM",
          id: tempItemId,
          itemData: {
            name: `${originalTitle} (Print)`,
            description: original.itemData.description,
            imageIds: imageIds.length > 0 ? imageIds : undefined,
            variations: [
              {
                type: "ITEM_VARIATION",
                id: tempVariationId,
                itemVariationData: {
                  itemId: tempItemId,
                  name: "Print",
                  pricingType: "FIXED_PRICING",
                  priceMoney: { amount: BigInt(priceCents), currency: "USD" },
                },
              },
            ],
          },
        },
      });

      const printId = itemResp.result.catalogObject?.id;
      if (!printId) {
        return res.status(502).json({ message: "Square did not return a print item ID" });
      }

      // Save linkage + tag the print under a "Prints" category in local meta.
      const meta = await readCatalogMeta();
      meta.items[originalId] = {
        ...(meta.items[originalId] ?? {}),
        printItemId: printId,
        printsAvailable: true,
        updatedAt: new Date().toISOString(),
      };
      meta.items[printId] = {
        categories: ["Prints"],
        category: "Prints",
        updatedAt: new Date().toISOString(),
      };
      if (!meta.categories.includes("Prints")) meta.categories.push("Prints");
      await writeCatalogMeta(meta);

      invalidateCatalogCache();
      logger.info(`[SUSANGRANT] Created print ${printId} linked to original ${originalId}`);
      res.status(201).json({ ok: true, printId });
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      logger.error(`[SUSANGRANT] Create print failed for ${originalId}:`, err);
      res.status(500).json({ message: `Failed to create print: ${msg}` });
    }
  });

  // ==================== Admin: list categories with item counts ====================
  app.get("/api/susangrant/admin/categories", requireAdmin, async (_req, res) => {
    try {
      const payload = await fetchCatalog();
      const counts = new Map<string, number>();
      for (const item of payload.items) {
        for (const c of item.categories) counts.set(c, (counts.get(c) ?? 0) + 1);
      }
      const meta = await readCatalogMeta();
      // Include meta-registered names even if no items reference them yet,
      // so empty buckets are still visible in the manage panel. Default
      // seed categories are NOT injected here — once an admin deletes one,
      // it should stay gone until they re-create it explicitly.
      for (const c of meta.categories) {
        if (!counts.has(c)) counts.set(c, 0);
      }
      const list = Array.from(counts.entries())
        .map(([name, count]) => ({ name, count }))
        .sort((a, b) => a.name.localeCompare(b.name));
      res.json({ categories: list });
    } catch (err) {
      logger.error("[SUSANGRANT] List categories failed:", err);
      res.status(500).json({ message: "Failed to load categories" });
    }
  });

  // ==================== Admin: create an empty category ====================
  // Pre-creates a category in the registry without attaching any items, so
  // Susan can plan buckets before painting them. Case-insensitive dedup;
  // returns 409 if the category already exists.
  app.post("/api/susangrant/admin/categories", requireAdmin, async (req, res) => {
    const raw = typeof req.body?.name === "string" ? req.body.name.trim() : "";
    if (!raw) return res.status(400).json({ message: "Category name required" });
    if (raw.length > 80) return res.status(400).json({ message: "Category name too long (max 80 chars)" });

    const meta = await readCatalogMeta();
    const collision = meta.categories.find((c) => c.toLowerCase() === raw.toLowerCase());
    if (collision) {
      return res.status(409).json({ message: `Category already exists (as "${collision}")` });
    }
    meta.categories.push(raw);
    await writeCatalogMeta(meta);
    invalidateCatalogCache();
    logger.info(`[SUSANGRANT] Created empty category "${raw}"`);
    res.status(201).json({ ok: true, name: raw });
  });

  // ==================== Admin: rename a category ====================
  // Renames in the registry AND on every item that uses the old name.
  // Case-insensitive collision check against the destination name; if the
  // destination already exists (different casing or otherwise), refuses.
  app.put("/api/susangrant/admin/categories/:name", requireAdmin, async (req, res) => {
    const oldName = decodeURIComponent(req.params.name || "").trim();
    const newName = typeof req.body?.newName === "string" ? req.body.newName.trim() : "";
    if (!oldName || !newName) return res.status(400).json({ message: "Both name and newName are required" });
    if (newName.length > 80) return res.status(400).json({ message: "New name too long (max 80 chars)" });
    if (oldName.toLowerCase() === newName.toLowerCase()) {
      // Same name, just casing change — allow it, but skip the heavy walk
      // if there's literally no change at all.
      if (oldName === newName) return res.json({ ok: true, renamed: 0 });
    }

    let catalog;
    try {
      catalog = await fetchCatalog();
    } catch (err) {
      logger.error("[SUSANGRANT] Rename category: catalog fetch failed:", err);
      return res.status(500).json({ message: "Could not load catalog to apply the rename" });
    }

    const meta = await readCatalogMeta();
    // Collision: destination already exists as a different category.
    const collision = meta.categories.find(
      (c) => c.toLowerCase() === newName.toLowerCase() && c.toLowerCase() !== oldName.toLowerCase()
    );
    if (collision) {
      return res.status(409).json({ message: `"${collision}" already exists. Merge by deleting one first.` });
    }

    let renamedItems = 0;
    const now = new Date().toISOString();
    for (const item of catalog.items) {
      if (!item.categories.some((c) => c.toLowerCase() === oldName.toLowerCase())) continue;
      const next = caseDedupe(item.categories.map((c) =>
        c.toLowerCase() === oldName.toLowerCase() ? newName : c
      ));
      const existing = meta.items[item.id] ?? {};
      meta.items[item.id] = {
        ...existing,
        categories: next,
        category: next[0] ?? null,
        updatedAt: now,
      };
      renamedItems += 1;
    }

    meta.categories = meta.categories
      .map((c) => (c.toLowerCase() === oldName.toLowerCase() ? newName : c));
    meta.categories = caseDedupe(meta.categories);

    await writeCatalogMeta(meta);
    invalidateCatalogCache();
    logger.info(`[SUSANGRANT] Renamed category "${oldName}" → "${newName}" (${renamedItems} item(s))`);
    res.json({ ok: true, renamed: renamedItems, name: newName });
  });

  // ==================== Admin: delete a category globally ====================
  // Removes the category from every painting's metadata + from the meta-level
  // categories registry. Covers two cases:
  //   1. Item already had a local meta entry — we strip the category from it.
  //   2. Item's category came from Square's own catalog object — we create
  //      a local meta override so the next fetchCatalog won't resurface it.
  // The paintings themselves stay; only the bucket assignment is removed.
  app.delete("/api/susangrant/admin/categories/:name", requireAdmin, async (req, res) => {
    const name = decodeURIComponent(req.params.name || "").trim();
    if (!name) return res.status(400).json({ message: "Category name required" });

    let catalog;
    try {
      catalog = await fetchCatalog();
    } catch (err) {
      logger.error("[SUSANGRANT] Delete category: catalog fetch failed:", err);
      return res.status(500).json({ message: "Could not load catalog to apply the delete" });
    }

    const meta = await readCatalogMeta();
    let removedFromItems = 0;
    const now = new Date().toISOString();

    for (const item of catalog.items) {
      if (!item.categories.includes(name)) continue;
      const remaining = item.categories.filter((c) => c !== name);
      const existing = meta.items[item.id] ?? {};
      meta.items[item.id] = {
        ...existing,
        categories: remaining,
        category: remaining[0] ?? null,
        updatedAt: now,
      };
      removedFromItems += 1;
    }

    meta.categories = meta.categories.filter((c) => c !== name);

    await writeCatalogMeta(meta);
    invalidateCatalogCache();
    logger.info(`[SUSANGRANT] Deleted category "${name}" from ${removedFromItems} item(s)`);
    res.json({ ok: true, removedFromItems });
  });

  // ==================== Admin: unlink a print ====================
  app.delete("/api/susangrant/admin/items/:id/print-link", requireAdmin, async (req, res) => {
    const originalId = req.params.id;
    const meta = await readCatalogMeta();
    if (meta.items[originalId]?.printItemId) {
      delete meta.items[originalId].printItemId;
      meta.items[originalId].updatedAt = new Date().toISOString();
      await writeCatalogMeta(meta);
      invalidateCatalogCache();
    }
    res.json({ ok: true });
  });

  // ==================== Admin: delete painting ====================
  app.delete("/api/susangrant/admin/items/:id", requireAdmin, async (req, res) => {
    const client = buildClient();
    if (!client) return res.status(503).json({ message: "Square is not configured" });

    const itemId = req.params.id;
    try {
      await client.catalogApi.deleteCatalogObject(itemId);

      // Drop the local metadata entry and clear any print-link that points
      // at this item from another item's metadata.
      const meta = await readCatalogMeta();
      let metaChanged = false;
      if (meta.items[itemId]) {
        delete meta.items[itemId];
        metaChanged = true;
      }
      for (const [otherId, otherMeta] of Object.entries(meta.items)) {
        if (otherMeta?.printItemId === itemId) {
          delete meta.items[otherId].printItemId;
          meta.items[otherId].updatedAt = new Date().toISOString();
          metaChanged = true;
        }
      }
      if (metaChanged) await writeCatalogMeta(meta);

      invalidateCatalogCache();
      logger.info(`[SUSANGRANT] Deleted item ${itemId}`);
      res.json({ ok: true });
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      logger.error(`[SUSANGRANT] Delete failed for ${itemId}:`, err);
      if (msg.includes("NOT_FOUND") || msg.includes("404")) {
        return res.status(404).json({ message: "Item not found" });
      }
      res.status(500).json({ message: "Failed to delete item" });
    }
  });
}
