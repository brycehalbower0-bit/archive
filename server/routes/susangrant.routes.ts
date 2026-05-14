import type { Express, Request, Response } from "express";
import { Client, Environment } from "square";
import { logger } from "../lib/logger";

/**
 * Susan Grant art site — Square Catalog read endpoint.
 *
 * Fetches her active paintings from Square Catalog + Inventory, normalizes
 * into a flat shape the static page can render, and caches in-memory.
 * No auth: the catalog is public.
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

export function registerSusanGrantRoutes(app: Express): void {
  app.get("/api/susangrant/catalog", async (_req: Request, res: Response) => {
    if (cache && cache.expiresAt > Date.now()) {
      return res.json(cache.data);
    }

    const client = buildClient();
    if (!client) {
      return res.status(503).json({
        message: "Square is not configured on this server.",
      });
    }

    try {
      const locationId = process.env.SQUARE_LOCATION_ID!;

      // One round trip: items + related categories + related images.
      const { result } = await client.catalogApi.searchCatalogObjects({
        objectTypes: ["ITEM"],
        includeRelatedObjects: true,
        limit: 200,
      });

      const items = result.objects ?? [];
      const related = result.relatedObjects ?? [];

      // Lookup maps for resolving related IDs → display values.
      const categoriesById = new Map<string, string>();
      const imageUrlById = new Map<string, string>();
      for (const obj of related) {
        if (obj.type === "CATEGORY" && obj.categoryData?.name) {
          categoriesById.set(obj.id, obj.categoryData.name);
        } else if (obj.type === "IMAGE" && obj.imageData?.url) {
          imageUrlById.set(obj.id, obj.imageData.url);
        }
      }

      // Optional: fetch inventory counts to mark sold-out originals.
      // Cheap call — one request batched by item-variation ID.
      const variationIds: string[] = items
        .flatMap((item) => item.itemData?.variations ?? [])
        .map((v) => v.id)
        .filter((id): id is string => Boolean(id));

      let inventoryByVariation = new Map<string, number>();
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
          // If we have an inventory count and it's zero → sold.
          // If we have no count → assume available (no inventory tracking).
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
      res.json(payload);
    } catch (err) {
      logger.error("[SUSANGRANT] Failed to fetch catalog:", err);
      res.status(500).json({ message: "Failed to fetch catalog" });
    }
  });
}
