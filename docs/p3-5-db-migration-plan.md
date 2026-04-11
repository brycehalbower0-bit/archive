# P3-5: SQLite + Drizzle Migration Plan

> **Scope**: Design only. No storage code is changed in this document.  
> **Goal**: Replace the flat-JSON file store (`storage.json`) with SQLite, managed via Drizzle ORM.

---

## 1. Current State

`FileStorage` (`server/storage/file-storage.ts`) reads the entire `StorageData` blob from a single JSON file (`storage.json`) into memory at boot, modifies it in-place, and flushes it back to disk through a mutex-guarded write queue. Key characteristics:

| Property | Detail |
|---|---|
| Persistence | Single JSON file; rolling `.bak` on every write |
| Concurrency | Single Node.js process; mutex (async-mutex) prevents write races |
| IDs | Monotone integer counters stored inside the JSON (`nextUserId`, etc.) |
| Queries | JavaScript `.find()` / `.filter()` over in-memory arrays |
| Backup | Periodic `setInterval` copy; skip-when-clean since P3-3 |
| Caching | Module-level `Map` caches in `permissions.store` and `users.store` (P3-4) |

**Pain points today**:
- Full JSON round-trip on every write (typically 1–2 MB); I/O is the bottleneck.
- No relational integrity — orphan rows accumulate silently.
- No indexing; O(n) scans for hot read paths.
- Cross-process deployments (e.g., two Render instances) would corrupt data.
- Backup is a full file copy, not incremental.

---

## 2. Target State

SQLite database file managed by **Drizzle ORM** + `better-sqlite3`.

### Why SQLite over Postgres/MySQL

This app is deployed as a single Render service backed by a persistent disk (`/data`). A single-file embedded database is operationally simpler than a managed external DB — no connection strings, no cold-start latency, no additional service cost, and SQLite's WAL mode handles all single-process concurrency natively.

### Why Drizzle over Prisma

| Criterion | Drizzle | Prisma |
|---|---|---|
| Bundle footprint | ~40 kB (pure JS) | ~50 MB (Rust query engine binary) |
| Deployment | Zero native binaries | Requires `prisma generate` + engine binary matching the OS/arch |
| Schema style | TypeScript-first, SQL-close | DSL (`.prisma` files) |
| Migrations | Plain SQL files under `drizzle/` | Generated migration files |
| Sync queries | Yes (`better-sqlite3` sync API) | No (always async, even for SQLite) |
| ESM / CJS compat | Clean | Historically fragile |

For a single-server deployment the Drizzle path is lighter, faster to start up, and avoids binary reproducibility issues during CI and Render deploys.

---

## 3. Schema Sketch

All tables use `INTEGER PRIMARY KEY` (SQLite autoincrement alias). `NOT NULL` constraints omitted for brevity; the real migration will add them.

```sql
-- Users
CREATE TABLE users (
  id          INTEGER PRIMARY KEY,
  username    TEXT    UNIQUE NOT NULL,
  password    TEXT    NOT NULL DEFAULT '',
  google_id   TEXT    UNIQUE,
  email       TEXT,
  role        TEXT    NOT NULL DEFAULT 'user',
  created_at  TEXT    NOT NULL
);

-- User preferences (1-to-1 with users)
CREATE TABLE user_preferences (
  id          INTEGER PRIMARY KEY,
  user_id     INTEGER NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
  language    TEXT,
  currency    TEXT,
  theme       TEXT,
  -- … other preference columns
  updated_at  TEXT    NOT NULL
);

-- Feature permissions
CREATE TABLE feature_permissions (
  id          INTEGER PRIMARY KEY,
  user_id     INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  feature     TEXT    NOT NULL,
  granted     INTEGER NOT NULL DEFAULT 1,   -- 0/1 boolean
  granted_by  INTEGER REFERENCES users(id),
  granted_at  TEXT,
  created_at  TEXT    NOT NULL,
  updated_at  TEXT    NOT NULL,
  UNIQUE (user_id, feature)
);

-- Budget: accounts
CREATE TABLE accounts (
  id          INTEGER PRIMARY KEY,
  user_id     INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name        TEXT    NOT NULL,
  type        TEXT    NOT NULL,
  balance     REAL    NOT NULL DEFAULT 0,
  created_at  TEXT    NOT NULL
);

-- Budget: categories
CREATE TABLE categories (
  id          INTEGER PRIMARY KEY,
  user_id     INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name        TEXT    NOT NULL,
  type        TEXT    NOT NULL,   -- 'income' | 'expense'
  created_at  TEXT    NOT NULL
);

-- Budget: sub-categories
CREATE TABLE sub_categories (
  id          INTEGER PRIMARY KEY,
  user_id     INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  category_id INTEGER NOT NULL REFERENCES categories(id) ON DELETE CASCADE,
  name        TEXT    NOT NULL,
  created_at  TEXT    NOT NULL
);

-- Budget: transactions
CREATE TABLE transactions (
  id                  INTEGER PRIMARY KEY,
  user_id             INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  account_id          INTEGER REFERENCES accounts(id),
  category_id         INTEGER REFERENCES categories(id),
  sub_category_id     INTEGER REFERENCES sub_categories(id),
  amount              REAL    NOT NULL,
  description         TEXT,
  date                TEXT    NOT NULL,
  type                TEXT    NOT NULL,
  created_at          TEXT    NOT NULL
);

-- Budget: recurring transactions
CREATE TABLE recurring_transactions (
  id            INTEGER PRIMARY KEY,
  user_id       INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  -- … mirrors transactions + recurrence fields
  created_at    TEXT    NOT NULL
);

-- Todos
CREATE TABLE todos (
  id          INTEGER PRIMARY KEY,
  user_id     INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title       TEXT    NOT NULL,
  completed   INTEGER NOT NULL DEFAULT 0,
  due_date    TEXT,
  created_at  TEXT    NOT NULL
);

-- Calendar events
CREATE TABLE calendar_events (
  id          INTEGER PRIMARY KEY,
  user_id     INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title       TEXT    NOT NULL,
  start_date  TEXT    NOT NULL,
  end_date    TEXT,
  created_at  TEXT    NOT NULL
);

-- Games
CREATE TABLE game_sessions (
  id          INTEGER PRIMARY KEY,
  user_id     INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  game        TEXT    NOT NULL,
  score       INTEGER,
  played_at   TEXT    NOT NULL
);
CREATE TABLE game_stats (
  id          INTEGER PRIMARY KEY,
  user_id     INTEGER NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
  -- aggregated stats per user
  updated_at  TEXT    NOT NULL
);
CREATE TABLE daily_gauntlets (
  id          INTEGER PRIMARY KEY,
  date        TEXT    NOT NULL UNIQUE,
  data        TEXT    NOT NULL   -- JSON blob; structured later
);
CREATE TABLE game_logs (
  id          INTEGER PRIMARY KEY,
  user_id     INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  message     TEXT    NOT NULL,
  created_at  TEXT    NOT NULL
);
CREATE TABLE leaderboard_entries (
  id          INTEGER PRIMARY KEY,
  user_id     INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  game        TEXT    NOT NULL,
  score       INTEGER NOT NULL,
  created_at  TEXT    NOT NULL
);

-- Items (generic list tool)
CREATE TABLE items (
  id          INTEGER PRIMARY KEY,
  user_id     INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  content     TEXT    NOT NULL,
  created_at  TEXT    NOT NULL
);

-- Tool settings
CREATE TABLE tool_settings (
  id          INTEGER PRIMARY KEY,
  user_id     INTEGER NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
  settings    TEXT    NOT NULL,  -- JSON; columns added incrementally
  updated_at  TEXT    NOT NULL
);

-- Dashboard layouts
CREATE TABLE dashboard_layouts (
  id          INTEGER PRIMARY KEY,
  user_id     INTEGER NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
  layout      TEXT    NOT NULL,  -- JSON
  updated_at  TEXT    NOT NULL
);

-- Movies
CREATE TABLE movies (
  id          INTEGER PRIMARY KEY,
  user_id     INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title       TEXT    NOT NULL,
  status      TEXT    NOT NULL,
  created_at  TEXT    NOT NULL
);

-- Audit logs (append-only; no FK so logs survive user deletion)
CREATE TABLE audit_logs (
  id          INTEGER PRIMARY KEY,
  user_id     INTEGER,
  action      TEXT    NOT NULL,
  detail      TEXT,
  created_at  TEXT    NOT NULL
);
```

**Indexes to add in the same migration:**

```sql
CREATE INDEX idx_transactions_user_date  ON transactions (user_id, date);
CREATE INDEX idx_audit_logs_user         ON audit_logs   (user_id);
CREATE INDEX idx_feature_perms_user      ON feature_permissions (user_id);
CREATE INDEX idx_categories_user         ON categories   (user_id);
CREATE INDEX idx_sub_categories_cat      ON sub_categories (category_id);
```

**SQLite pragmas (set at connection open):**

```sql
PRAGMA journal_mode = WAL;      -- concurrent reads don't block writes
PRAGMA synchronous   = NORMAL;  -- safe with WAL; faster than FULL
PRAGMA foreign_keys  = ON;
PRAGMA busy_timeout  = 5000;    -- 5 s wait instead of SQLITE_BUSY error
```

---

## 4. Migration Strategy (Phased, Zero-Downtime)

### Phase 0 — Dependencies

```
npm install drizzle-orm better-sqlite3
npm install -D drizzle-kit @types/better-sqlite3
```

Add `drizzle.config.ts` pointing at `server/db/schema.ts` and `drizzle/` migrations folder.

### Phase 1 — Schema + Drizzle Layer (no reads switched yet)

1. Write Drizzle table definitions in `server/db/schema.ts` mirroring the SQL above.
2. Run `npx drizzle-kit generate` to produce the initial SQL migration.
3. Add `server/db/client.ts` — opens `better-sqlite3`, applies pragmas, runs `drizzle-kit migrate` on startup.
4. **No existing code is touched.** JSON storage continues to be the source of truth.

### Phase 2 — One-time Data Import Script

Write `scripts/import-json-to-sqlite.ts`:

```
storage.json  →  read all arrays  →  INSERT INTO each table  →  verify row counts
```

- Maps `nextXxxId` counters to `sqlite_sequence` (or just let SQLite auto-assign and ignore the old counter keys).
- Run offline (stop server, import, restart) or during a maintenance window.
- Script is idempotent: truncate tables before insert, or guard with `INSERT OR IGNORE`.

### Phase 3 — Dual-Write

Modify `FileStorage.forceSave()` (and each domain store write path) to write to SQLite **in addition to** the JSON file. SQLite write is synchronous (`better-sqlite3`), so it wraps inside the existing mutex-guarded path without additional async complexity.

Reads still come from the in-memory JSON blob. This phase proves writes are correct without risking reads.

**Validation**: run the import script on a fresh SQLite DB and diff row counts between JSON and SQLite after 24 hours of dual-write.

### Phase 4 — Flip Reads

Replace `ctx.data.XxxArray` reads in domain store functions with Drizzle `.select()` queries. Remove the in-memory `Map` caches added in P3-4 (SQLite prepared statements + WAL are fast enough, or rebuild a lighter cache on top of the DB client).

Remove `ctx.data` from `StorageContext`; `StorageData` becomes an implementation detail of the import script only.

### Phase 5 — Remove JSON Writer

- Delete `forceSave()` and the write queue.
- Remove the `storage.json` write path, `createStorageBackup()`, and the backup interval.
- Keep `storage.json` read path for one release as a fallback, guarded by a `DATA_SOURCE=sqlite` env var.
- After one clean deploy, remove the JSON read path entirely.

### Phase 6 — Cleanup

- Delete `server/storage/file-storage.ts`.
- Delete `server/storage/types.ts` (`StorageData`, `StorageContext`).
- Rename `server/storage/` to `server/db/` or keep as-is with domain store files pointing at Drizzle.
- Remove `async-mutex` dependency (SQLite serialises writes natively in WAL mode for a single connection).

---

## 5. Risks and Mitigations

| Risk | Likelihood | Mitigation |
|---|---|---|
| `better-sqlite3` native binary breaks on Render's Linux image | Medium | Pin Node version in `.nvmrc`; use `@sqlite.org/sqlite-wasm` as fallback (pure WASM, no native) |
| Dual-write phase increases latency | Low | `better-sqlite3` sync writes are <1 ms for row inserts; no observable effect |
| Migration script produces wrong row counts | Medium | Diff counts after dry-run; wrap entire import in a transaction with explicit `ROLLBACK` on count mismatch |
| Foreign key violations on import | Medium | Disable FK constraints during import (`PRAGMA foreign_keys = OFF`), re-enable after, then run `PRAGMA integrity_check` |
| Render persistent disk not mounted in CI | Low | `DATA_DIR` env var routes SQLite file; CI uses `:memory:` via `DATABASE_URL=:memory:` |
| WAL file left open on crash | Low | `better-sqlite3` `.close()` in `process.on('SIGTERM')` handler; WAL is safe to recover |

---

## 6. Rollback Plan

- Phases 1–3 are fully reversible: JSON file is still the source of truth.
- Phase 4 (flip reads): roll back by reverting the domain store read functions; JSON file is still intact.
- Phase 5 (remove JSON writer): rollback requires restoring from the last `storage.bak` before the flip. Keep backups for 7 days post-migration.
- **Never delete `storage.json` until Phase 6 has been in production for at least one week.**

---

## 7. Effort Estimate

| Phase | Work |
|---|---|
| 0 — deps + config | 0.5 h |
| 1 — schema + Drizzle layer | 3–4 h |
| 2 — import script | 2–3 h |
| 3 — dual-write | 3–4 h |
| 4 — flip reads | 4–6 h (one domain at a time) |
| 5 — remove JSON writer | 1–2 h |
| 6 — cleanup | 1 h |
| **Total** | **~15–20 h across 2–3 sessions** |

Phases 1–3 can ship independently as a single PR. Phases 4–6 follow after 24–48 h of dual-write validation.
