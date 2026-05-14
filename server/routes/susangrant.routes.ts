import type { Express, Request, Response } from "express";
import { Client, Environment } from "square";
import { promises as fs } from "fs";
import path from "path";
import { logger } from "../lib/logger";

/**
 * Susan Grant art site — Square Catalog read endpoints.
 *
 * Two surfaces share the same in-memory catalog cache:
 *   - GET /api/susangrant/catalog → JSON for client-side use
 *   - GET /susangrant            → server-rendered HTML; images start
 *                                  loading during HTML parse, no fetch
 *                                  round-trip on first paint.
 */

interface NormalizedItem {
  id: string;
  title: string;
  description: string | null;
  /** Display string already formatted, e.g. "$150". */
  formattedPrice: string;
  /** Raw cents; useful when we add checkout. */
  priceCents: number;
  /** First image URL or null. */
  imageUrl: string | null;
  /** Raw category name from Square (e.g. "Lakes & Rivers"), or null. */
  category: string | null;
  /** false → render in Sold / Archive tab. */
  available: boolean;
}

interface CatalogResponse {
  items: NormalizedItem[];
  categories: string[];
}

let cache: { data: CatalogResponse; expiresAt: number } | null = null;
const CACHE_TTL_MS = 5 * 60 * 1000;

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

/**
 * Fetch the catalog from Square (cached). Throws when Square is misconfigured
 * or the API call fails — callers handle the user-facing error response.
 */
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

/** Escape a string for safe interpolation into HTML body or attribute. */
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
  // value goes into a JS string literal — escape single quotes
  const jsValue = value.replace(/\\/g, "\\\\").replace(/'/g, "\\'");
  return `<button class="filter-btn${active ? " active" : ""}" onclick="filterGallery('${jsValue}', this)">${escapeHtml(label)}</button>`;
}

/** Resolve where susangrant.html lives — dist in prod, source in dev. */
function resolveTemplatePath(): string {
  const isProd = process.env.NODE_ENV === "production";
  return isProd
    ? path.resolve(process.cwd(), "dist/public/susangrant.html")
    : path.resolve(process.cwd(), "client/public/susangrant.html");
}

/**
 * Read the template once and cache the file contents. The template changes
 * only on deploy, so re-reading on every request is pointless I/O.
 */
let templateCache: { html: string; readAt: number } | null = null;
async function loadTemplate(): Promise<string> {
  if (templateCache && Date.now() - templateCache.readAt < CACHE_TTL_MS) {
    return templateCache.html;
  }
  const html = await fs.readFile(resolveTemplatePath(), "utf-8");
  templateCache = { html, readAt: Date.now() };
  return html;
}

export function registerSusanGrantRoutes(app: Express): void {
  // ---- JSON endpoint (kept for any client-side refresh paths) ------------
  app.get("/api/susangrant/catalog", async (_req: Request, res: Response) => {
    try {
      const payload = await fetchCatalog();
      res.set("Cache-Control", "public, max-age=300");
      res.json(payload);
    } catch (err) {
      if (err instanceof Error && err.message.includes("not configured")) {
        return res
          .status(503)
          .json({ message: "Square is not configured on this server." });
      }
      logger.error("[SUSANGRANT] Failed to fetch catalog:", err);
      res.status(500).json({ message: "Failed to fetch catalog" });
    }
  });

  // ---- SSR HTML endpoint -------------------------------------------------
  // Rendered server-side so <img> tags ship in the initial HTML response;
  // browser starts pulling images during HTML parse, not after JS init.
  app.get(["/susangrant", "/susangrant/"], async (_req: Request, res: Response) => {
    let template: string;
    try {
      template = await loadTemplate();
    } catch (err) {
      logger.error("[SUSANGRANT] Failed to read template:", err);
      return res.status(500).send("Failed to load page");
    }

    let teaserHtml = "";
    let filtersHtml = "";
    let availableHtml = "";
    let soldHtml = "";
    let statusHtml = "";

    try {
      const { items, categories } = await fetchCatalog();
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
    } catch (err) {
      logger.error("[SUSANGRANT] SSR catalog fetch failed:", err);
      statusHtml = `<div class="gallery-status">Couldn't load the gallery — refresh to try again.</div>`;
    }

    const html = template
      .replace("<!--SSR:TEASER-->", teaserHtml)
      .replace("<!--SSR:FILTERS-->", filtersHtml)
      .replace("<!--SSR:STATUS-->", statusHtml)
      .replace("<!--SSR:AVAILABLE-->", availableHtml)
      .replace("<!--SSR:SOLD-->", soldHtml);

    res.set("Cache-Control", "public, max-age=300");
    res.type("html").send(html);
  });
}
