import type { Express, Request, Response, NextFunction } from "express";
import { Client, Environment } from "square";
import { promises as fs } from "fs";
import path from "path";
import { timingSafeEqual, randomBytes } from "crypto";
import multer from "multer";
import { logger } from "../lib/logger";
import { DATA_DIR } from "../storage/types";
import { rateLimit } from "../rateLimit";

/**
 * Susan Grant art site — public catalog (SSR + JSON) and admin dashboard.
 *
 * Public:
 *   GET /api/susangrant/catalog        JSON catalog (cached)
 *   GET /susangrant                    SSR'd gallery HTML
 *   GET /susangrant/bio.jpg            bio photo (uploaded /data version wins, falls back to bundled)
 *
 * Admin:
 *   POST /api/susangrant/admin/login   rate-limited password login
 *   POST /api/susangrant/admin/logout  destroys session
 *   GET  /api/susangrant/admin/me      auth status
 *   GET  /api/susangrant/admin/bio     read bio paragraphs
 *   PUT  /api/susangrant/admin/bio     overwrite bio paragraphs
 *   POST /api/susangrant/admin/bio/image  multipart upload, single image
 *   PUT  /api/susangrant/admin/items/:id  edit title / description / price; writes back to Square Catalog
 *   GET  /susangrant/dashboard         the dashboard page (auth checked client-side)
 */

declare module "express-session" {
  interface SessionData {
    susangrantAdmin?: boolean;
  }
}

// ---- Types ------------------------------------------------------------------

interface NormalizedItem {
  id: string;
  title: string;
  description: string | null;
  formattedPrice: string;
  priceCents: number;
  imageUrl: string | null;
  category: string | null;
  available: boolean;
}

interface CatalogResponse {
  items: NormalizedItem[];
  categories: string[];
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

  const normalized: NormalizedItem[] = items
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

      const firstCategoryId = data.categories?.[0]?.id ?? data.categoryId;
      const categoryName = firstCategoryId
        ? categoriesById.get(firstCategoryId)
        : undefined;

      const variationId = data.variations?.[0]?.id;
      const stockCount = variationId
        ? inventoryByVariation.get(variationId)
        : undefined;
      const available = stockCount === undefined ? true : stockCount > 0;

      return {
        id: obj.id,
        title: data.name ?? "Untitled",
        description: data.description ?? null,
        formattedPrice: formatPrice(priceCents),
        priceCents,
        imageUrl,
        category: categoryName ?? null,
        available,
      };
    });

  const categories = Array.from(
    new Set(normalized.map((i) => i.category).filter((c): c is string => Boolean(c)))
  ).sort();

  const payload: CatalogResponse = { items: normalized, categories };
  cache = { data: payload, expiresAt: Date.now() + CACHE_TTL_MS };

  logger.info(`[SUSANGRANT] Catalog refreshed: ${normalized.length} items, ${categories.length} categories`);
  return payload;
}

// ---- Bio content storage ----------------------------------------------------

const SUSANGRANT_DATA_DIR = path.join(DATA_DIR, "susangrant");
const BIO_CONTENT_PATH = path.join(SUSANGRANT_DATA_DIR, "content.json");
const BIO_IMAGE_EXTS = ["jpg", "jpeg", "png", "webp"] as const;

// Defaults are the original copy that shipped in susangrant.html.
const DEFAULT_BIO_PARAGRAPHS = [
  "My career began as a professional dancer. Now, I enjoy watching my paintbrush dance across a landscape canvas reflecting the music of rustling wind through fall trees, rushing water down a rock-strewn stream, echoing vistas over Lake Superior, and cracking twigs in a snow-covered forest.",
  "As a dancer, I traveled around the world with the opportunity to visit museums, explore the world of art, study masterworks, interact with local artists, and collect museum books.",
  "Moving back to the Upper Peninsula of Michigan I fell in love again with the natural beauty of my birthplace. With serious help from my daughter, an artist, I began painting with acrylics, then worked briefly with oil paints. Water-based oil paints offered a more environmentally friendly alternative, so I now paint exclusively in that medium.",
  "My joy is painting local landscapes that are familiar to me through mountain biking, kayaking, hiking, and cross-country skiing. These outdoor activities reflect the Upper Peninsula's independent culture and rugged natural habitats, which are both slowly giving way to technology and urbanization.",
  "My goal as an artist is to capture for you the mood and music of nature before it disappears.",
];

async function readBio(): Promise<{ paragraphs: string[] }> {
  try {
    const text = await fs.readFile(BIO_CONTENT_PATH, "utf-8");
    const parsed = JSON.parse(text);
    if (Array.isArray(parsed?.paragraphs)) {
      const paragraphs = parsed.paragraphs.filter((p: unknown): p is string => typeof p === "string");
      if (paragraphs.length > 0) return { paragraphs };
    }
  } catch {
    // No content.json yet — use defaults.
  }
  return { paragraphs: DEFAULT_BIO_PARAGRAPHS };
}

async function writeBio(content: { paragraphs: string[] }): Promise<void> {
  await fs.mkdir(SUSANGRANT_DATA_DIR, { recursive: true });
  await fs.writeFile(BIO_CONTENT_PATH, JSON.stringify(content, null, 2), "utf-8");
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
  const cat = item.category ? ` data-cat="${escapeHtml(item.category)}"` : "";
  const imgTag = item.imageUrl
    ? `<img src="${escapeHtml(item.imageUrl)}" alt="${title}" loading="lazy">`
    : "";
  const onClick = sold ? "" : ` onclick="openLightbox(this)"`;
  const priceText = sold ? "Sold" : escapeHtml(item.formattedPrice);
  const soldClass = sold ? " sold" : "";
  return `<div class="gallery-card${soldClass}"${cat}${onClick}><div class="g-img">${imgTag}</div><div class="g-title">${title}</div><div class="g-size">${desc}</div><div class="g-price">${priceText}</div></div>`;
}

function renderFilterButton(value: string, label: string, active: boolean): string {
  const jsValue = value.replace(/\\/g, "\\\\").replace(/'/g, "\\'");
  return `<button class="filter-btn${active ? " active" : ""}" onclick="filterGallery('${jsValue}', this)">${escapeHtml(label)}</button>`;
}

function renderBioParagraphs(paragraphs: string[]): string {
  return paragraphs.map((p) => `<p>${escapeHtml(p)}</p>`).join("");
}

// ---- Template loading -------------------------------------------------------

function resolveTemplatePath(name: "susangrant" | "susangrant-dashboard"): string {
  const isProd = process.env.NODE_ENV === "production";
  const fileName = `${name}.html`;
  return isProd
    ? path.resolve(process.cwd(), "dist/public", fileName)
    : path.resolve(process.cwd(), "client/public", fileName);
}

async function loadGalleryTemplate(): Promise<string> {
  if (templateCache && Date.now() - templateCache.readAt < CACHE_TTL_MS) {
    return templateCache.html;
  }
  const html = await fs.readFile(resolveTemplatePath("susangrant"), "utf-8");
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

// ---- Route registration ----------------------------------------------------

export function registerSusanGrantRoutes(app: Express): void {
  // ==================== Public: JSON catalog ====================
  app.get("/api/susangrant/catalog", async (_req: Request, res: Response) => {
    try {
      const payload = await fetchCatalog();
      res.set("Cache-Control", "public, max-age=300");
      res.json(payload);
    } catch (err) {
      if (err instanceof Error && err.message.includes("not configured")) {
        return res.status(503).json({ message: "Square is not configured on this server." });
      }
      logger.error("[SUSANGRANT] Failed to fetch catalog:", err);
      res.status(500).json({ message: "Failed to fetch catalog" });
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
    let bioHtml = "";

    try {
      const [{ items, categories }, bio] = await Promise.all([
        fetchCatalog(),
        readBio(),
      ]);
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
      bioHtml = renderBioParagraphs(bio.paragraphs);
    } catch (err) {
      logger.error("[SUSANGRANT] SSR catalog fetch failed:", err);
      statusHtml = `<div class="gallery-status">Couldn't load the gallery — refresh to try again.</div>`;
      // Bio still renders from defaults even when catalog fails.
      try {
        bioHtml = renderBioParagraphs((await readBio()).paragraphs);
      } catch {
        bioHtml = renderBioParagraphs(DEFAULT_BIO_PARAGRAPHS);
      }
    }

    const html = template
      .replace("<!--SSR:TEASER-->", teaserHtml)
      .replace("<!--SSR:FILTERS-->", filtersHtml)
      .replace("<!--SSR:STATUS-->", statusHtml)
      .replace("<!--SSR:AVAILABLE-->", availableHtml)
      .replace("<!--SSR:SOLD-->", soldHtml)
      .replace("<!--SSR:BIO-->", bioHtml);

    res.set("Cache-Control", "public, max-age=300");
    res.type("html").send(html);
  });

  // ==================== Public: bio image ====================
  // Prefer an admin-uploaded image in /data; otherwise fall through to
  // express.static which serves the bundled default at /susangrant/bio.jpg.
  app.get("/susangrant/bio.jpg", async (_req, res, next) => {
    const uploaded = await findUploadedBioImage();
    if (!uploaded) {
      return next();
    }
    res.set("Cache-Control", "no-store"); // updates should be visible immediately
    res.sendFile(uploaded);
  });

  // ==================== Dashboard page ====================
  app.get("/susangrant/dashboard", async (_req, res) => {
    try {
      const html = await fs.readFile(resolveTemplatePath("susangrant-dashboard"), "utf-8");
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
    const paragraphs = req.body?.paragraphs;
    if (!Array.isArray(paragraphs) || !paragraphs.every((p) => typeof p === "string")) {
      return res.status(400).json({ message: "paragraphs must be an array of strings" });
    }
    if (paragraphs.length === 0) {
      return res.status(400).json({ message: "At least one paragraph required" });
    }
    if (paragraphs.length > 20) {
      return res.status(400).json({ message: "Too many paragraphs (max 20)" });
    }
    if (paragraphs.some((p) => p.length > 5000)) {
      return res.status(400).json({ message: "Paragraph too long (max 5000 chars each)" });
    }
    await writeBio({ paragraphs });
    logger.info("[SUSANGRANT] Bio paragraphs updated");
    res.json({ ok: true });
  });

  // ==================== Admin: bio image ====================
  app.post(
    "/api/susangrant/admin/bio/image",
    requireAdmin,
    (req, res, next) => {
      upload.single("image")(req, res, (err) => {
        if (err) {
          const msg = err instanceof Error ? err.message : "Upload failed";
          return res.status(400).json({ message: msg });
        }
        next();
      });
    },
    async (req, res) => {
      const file = (req as Request & { file?: Express.Multer.File }).file;
      if (!file) {
        return res.status(400).json({ message: "No image file uploaded" });
      }
      try {
        await fs.mkdir(SUSANGRANT_DATA_DIR, { recursive: true });
        const ext = extForMime(file.mimetype);
        // Remove any existing variants so we only keep the latest extension.
        for (const otherExt of BIO_IMAGE_EXTS) {
          if (otherExt === ext) continue;
          try {
            await fs.unlink(path.join(SUSANGRANT_DATA_DIR, `bio.${otherExt}`));
          } catch {
            /* not present */
          }
        }
        await fs.writeFile(path.join(SUSANGRANT_DATA_DIR, `bio.${ext}`), file.buffer);
        logger.info(`[SUSANGRANT] Bio image uploaded (${file.size} bytes, ${ext})`);
        res.json({ ok: true });
      } catch (err) {
        logger.error("[SUSANGRANT] Bio image upload failed:", err);
        res.status(500).json({ message: "Failed to save image" });
      }
    }
  );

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

      const idempotencyKey = randomBytes(16).toString("hex");
      const upsertResp = await client.catalogApi.upsertCatalogObject({
        idempotencyKey,
        object: { ...current, itemData },
      });

      invalidateCatalogCache();
      logger.info(`[SUSANGRANT] Updated item ${itemId}`);
      res.json({
        ok: true,
        id: upsertResp.result.catalogObject?.id ?? itemId,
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
}
