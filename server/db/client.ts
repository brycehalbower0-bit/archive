/**
 * SQLite database client — Phase 1 of the P3-5 migration.
 *
 * Opens a better-sqlite3 connection, sets WAL pragmas, and runs any pending
 * Drizzle migrations at startup. JSON storage (FileStorage) remains the
 * source of truth at this phase; this module just brings the SQLite layer
 * online so Phase 2 (import script) and Phase 3 (dual-write) can build on it.
 *
 * Database path resolution:
 *   - DATABASE_URL env var if set (":memory:" for CI / tests)
 *   - Otherwise: path.join(DATA_DIR, "app.db")
 */

import Database from "better-sqlite3";
import { drizzle } from "drizzle-orm/better-sqlite3";
import { migrate } from "drizzle-orm/better-sqlite3/migrator";
import path from "path";
import { fileURLToPath } from "url";

import * as schema from "./schema";
import { logger } from "../lib/logger";
import { DATA_DIR } from "../storage/types";

// ---------------------------------------------------------------------------
// Resolve database path
// ---------------------------------------------------------------------------

function resolveDbPath(): string {
  const envUrl = process.env.DATABASE_URL;
  if (envUrl) return envUrl;
  return path.join(DATA_DIR, "app.db");
}

// ---------------------------------------------------------------------------
// Resolve migrations folder (works from both source and compiled CJS bundle)
// ---------------------------------------------------------------------------

function resolveMigrationsDir(): string {
  // __filename is defined in CJS; import.meta.url is ESM — handle both.
  // The migrations folder is always at <project-root>/drizzle/.
  // We walk up from this file's location to find the project root.
  try {
    // ESM context
    const dir = fileURLToPath(new URL(".", import.meta.url));
    // server/db/ → server/ → project root
    return path.resolve(dir, "..", "..", "drizzle");
  } catch {
    // CJS context (compiled bundle)
    return path.resolve(process.cwd(), "drizzle");
  }
}

// ---------------------------------------------------------------------------
// Open connection + initialise
// ---------------------------------------------------------------------------

const dbPath = resolveDbPath();
const migrationsDir = resolveMigrationsDir();
const isMemory = dbPath === ":memory:";

const sqlite = new Database(dbPath);

// WAL mode for concurrent reads; FK enforcement; 5 s busy wait.
sqlite.pragma("journal_mode = WAL");
sqlite.pragma("synchronous = NORMAL");
sqlite.pragma("foreign_keys = ON");
sqlite.pragma("busy_timeout = 5000");

export const db = drizzle(sqlite, { schema });

// Run pending migrations synchronously at module load time.
// better-sqlite3 is synchronous — this completes before the server starts.
try {
  migrate(db, { migrationsFolder: migrationsDir });
  logger.info(`[DB] SQLite ready — ${isMemory ? ":memory:" : dbPath}`);
} catch (err) {
  logger.error("[DB] Migration failed:", err);
  throw err; // Abort startup — a broken DB is not safe to run with.
}

// ---------------------------------------------------------------------------
// Graceful shutdown
// ---------------------------------------------------------------------------

process.on("SIGTERM", () => {
  sqlite.close();
  logger.info("[DB] SQLite connection closed");
});

process.on("SIGINT", () => {
  sqlite.close();
});
