/**
 * Smoke-test for the SQLite DB client (Phase 1).
 *
 * Verifies that:
 *   1. The client module loads without throwing.
 *   2. All expected tables were created by the Drizzle migrator.
 *
 * Uses DATABASE_URL=":memory:" so no file is written to disk.
 */

import { describe, it, expect, beforeAll } from "vitest";

// Must be set before the module is imported so the client opens :memory:.
process.env.DATABASE_URL = ":memory:";

// Dynamic import defers module evaluation until after the env var is set.
let db: Awaited<typeof import("./client")>["db"];

beforeAll(async () => {
  const mod = await import("./client");
  db = mod.db;
});

describe("DB client (Phase 1 — :memory:)", () => {
  it("opens without throwing", () => {
    expect(db).toBeDefined();
  });

  it("has all expected tables", () => {
    const rows = db.$client.prepare(
      "SELECT name FROM sqlite_master WHERE type='table' ORDER BY name"
    ).all() as { name: string }[];

    const tableNames = rows.map((r) => r.name);

    const expected = [
      "accounts",
      "audit_logs",
      "calendar_events",
      "categories",
      "daily_gauntlets",
      "dashboard_layouts",
      "feature_permissions",
      "game_logs",
      "game_sessions",
      "game_stats",
      "items",
      "leaderboard_entries",
      "movies",
      "recurring_transactions",
      "sub_categories",
      "todos",
      "tool_settings",
      "transactions",
      "user_preferences",
      "users",
    ];

    for (const table of expected) {
      expect(tableNames, `missing table: ${table}`).toContain(table);
    }
  });
});
