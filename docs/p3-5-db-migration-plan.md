# P3-5: SQLite + Drizzle Migration Plan

## 1. Current State

All persistence lives in a single JSON file (`storage.json`) managed by `FileStorage`
in `server/storage/file-storage.ts`. The file is read once at boot into a
`StorageData` in-memory object and flushed to disk on every mutation via a
save-queue mutex (`forceSave`). A `.backup` copy is written before every flush
and periodically on a background interval.

### Collections and approximate sizes (from boot logs)

| Collection | Typical count | Notes |
|---|---|---|
| users | ~1–10 | Small; admin + regular users |
| items | varies | User inventory items |
| userPreferences | 1 per user | UI/locale settings |
| auditLogs | grows unboundedly | Action log; largest fast-grower |
| accounts | ~1–5/user | Budget accounts |
| categories | ~8/user (seeded) | Budget categories |
| sub_categories | ~4–8/category | Budget subcategories |
| transactions | grows unboundedly | Budget entries |
| recurringTransactions | small | Scheduled budget entries |
| todos | varies | |
| calendarEvents | varies | |
| gameSessions | grows unboundedly | One row per play |
| gameStats | 1 per (user, gameType) | Aggregate stats |
| dailyGauntlets | 1 per (user, date) | |
| gameLogs | grows unboundedly | Per-action game event log |
| leaderboardEntries | grows | |
| toolSettings | ~1–3/user | Per-tool config |
| dashboardLayouts | ~1–2/user | |
| movies | ~100–500 (seeded) | Wordle/movie game dictionary |
| featurePermissions | ~156 rows (seeded) | ~8 tool perms × N users |

**Pain points with current approach:**
- Every write serialises the entire blob (~1 MB+ as data grows). Concurrent
  writes queue; reads block until initialized.
- No query capability — all filtering is JS `.filter()` / `.find()` loops.
- `auditLogs`, `gameSessions`, and `gameLogs` grow without bound, bloating the
  JSON file and making every save slower over time.
- No referential integrity; orphaned records accumulate silently.
- Backup strategy is filesystem-level only — no point-in-time recovery.

---

## 2. Target: SQLite + Drizzle ORM

### Why SQLite (not Postgres / no change)

| Option | Pros | Cons |
|---|---|---|
| Stay with JSON | Zero deps, zero ops | Write amplification, no queries, unbounded growth |
| SQLite + Drizzle | Zero ops, single file, SQL queries, WAL mode, referential integrity | Slight schema complexity |
| Postgres | Full RDBMS, scalable | Requires external DB service; over-engineered for current user count |

SQLite in WAL mode gives atomic row-level writes, point-in-time backup via
`VACUUM INTO`, and real foreign-key constraints — with no additional
infrastructure. This matches the current Render deployment model (persistent
disk at `/data`).

### Why Drizzle (not Prisma)

- **Drizzle** is TypeScript-first, schema-as-code, generates raw SQL — type
  safety with zero runtime overhead. Migration files are plain SQL.
- **Prisma** requires a separate daemon (`prisma generate`), has a heavier
  runtime, and its migration workflow is less transparent for a monorepo.
- Drizzle's `drizzle-kit` CLI produces readable migration SQL that can be
  reviewed and rolled back trivially.

---

## 3. Schema Sketch

> Column types and constraints are illustrative. Final schema should be
> generated from Drizzle `sqliteTable` definitions and committed as migration SQL.

```sql
-- users
CREATE TABLE users (
  id          INTEGER PRIMARY KEY,
  username    TEXT NOT NULL UNIQUE,
  password    TEXT NOT NULL,
  google_id   TEXT UNIQUE,
  email       TEXT,
  role        TEXT NOT NULL DEFAULT 'user' CHECK(role IN ('admin','user','tester')),
  created_at  INTEGER NOT NULL   -- Unix ms
);

-- user_preferences (one-to-one with users)
CREATE TABLE user_preferences (
  user_id       INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  theme_mode    TEXT NOT NULL DEFAULT 'system',
  ui_scale      TEXT NOT NULL DEFAULT 'medium',
  language      TEXT NOT NULL DEFAULT 'en',
  custom_colors TEXT,            -- JSON blob (small, infrequently written)
  ui_style      TEXT NOT NULL DEFAULT 'default',
  updated_at    INTEGER NOT NULL
);

-- items
CREATE TABLE items (
  id               INTEGER PRIMARY KEY,
  user_id          INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  user_assigned_id TEXT NOT NULL,
  name             TEXT NOT NULL,
  description      TEXT,
  tags             TEXT,          -- JSON array
  quantity         INTEGER NOT NULL DEFAULT 1,
  condition        TEXT,
  location         TEXT,
  image_url        TEXT,
  created_at       INTEGER NOT NULL,
  updated_at       INTEGER NOT NULL
);

-- audit_logs  (append-only; no FK cascade to preserve history after user delete)
CREATE TABLE audit_logs (
  id          INTEGER PRIMARY KEY,
  user_id     INTEGER NOT NULL,
  action      TEXT NOT NULL,
  resource    TEXT NOT NULL,
  resource_id INTEGER,
  details     TEXT,              -- JSON blob
  ip_address  TEXT,
  user_agent  TEXT,
  created_at  INTEGER NOT NULL
);
CREATE INDEX idx_audit_logs_user_id ON audit_logs(user_id);
CREATE INDEX idx_audit_logs_created_at ON audit_logs(created_at);

-- categories / sub_categories
CREATE TABLE categories (
  id         INTEGER PRIMARY KEY,
  user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name       TEXT NOT NULL,
  type       TEXT NOT NULL CHECK(type IN ('income','expense')),
  created_at INTEGER NOT NULL
);

CREATE TABLE sub_categories (
  id          INTEGER PRIMARY KEY,
  user_id     INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  category_id INTEGER NOT NULL REFERENCES categories(id) ON DELETE CASCADE,
  name        TEXT NOT NULL,
  created_at  INTEGER NOT NULL
);

-- transactions
CREATE TABLE transactions (
  id              INTEGER PRIMARY KEY,
  user_id         INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  account_id      INTEGER NOT NULL REFERENCES accounts(id) ON DELETE RESTRICT,
  amount          REAL NOT NULL,
  description     TEXT NOT NULL,
  category_id     INTEGER REFERENCES categories(id) ON DELETE SET NULL,
  sub_category_id INTEGER REFERENCES sub_categories(id) ON DELETE SET NULL,
  tags            TEXT,           -- JSON array
  date            TEXT NOT NULL,  -- ISO date YYYY-MM-DD
  created_at      INTEGER NOT NULL,
  updated_at      INTEGER NOT NULL
);
CREATE INDEX idx_transactions_user_date ON transactions(user_id, date);

-- feature_permissions
CREATE TABLE feature_permissions (
  id          INTEGER PRIMARY KEY,
  user_id     INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  feature     TEXT NOT NULL,
  granted     INTEGER NOT NULL DEFAULT 1 CHECK(granted IN (0,1)),
  granted_by  INTEGER NOT NULL,
  granted_at  TEXT NOT NULL,
  created_at  TEXT NOT NULL,
  updated_at  TEXT NOT NULL,
  UNIQUE(user_id, feature)
);
CREATE INDEX idx_feature_permissions_user ON feature_permissions(user_id);

-- game_sessions
CREATE TABLE game_sessions (
  id           INTEGER PRIMARY KEY,
  user_id      INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  game_type    TEXT NOT NULL,
  mode         TEXT NOT NULL,
  difficulty   TEXT NOT NULL,
  puzzle_date  TEXT,
  puzzle_id    TEXT NOT NULL,
  state        TEXT NOT NULL,    -- JSON blob
  guesses      TEXT NOT NULL,    -- JSON array
  completed    INTEGER NOT NULL DEFAULT 0,
  won          INTEGER NOT NULL DEFAULT 0,
  attempts     INTEGER NOT NULL DEFAULT 0,
  max_attempts INTEGER NOT NULL,
  started_at   TEXT NOT NULL,
  completed_at TEXT,
  duration     INTEGER,
  created_at   TEXT NOT NULL,
  updated_at   TEXT NOT NULL
);
CREATE INDEX idx_game_sessions_user_type ON game_sessions(user_id, game_type);
CREATE INDEX idx_game_sessions_puzzle ON game_sessions(puzzle_id);

-- game_logs
CREATE TABLE game_logs (
  id          INTEGER PRIMARY KEY,
  user_id     INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  session_id  INTEGER NOT NULL REFERENCES game_sessions(id) ON DELETE CASCADE,
  game_type   TEXT NOT NULL,
  action      TEXT NOT NULL,
  data        TEXT,              -- JSON blob
  created_at  TEXT NOT NULL
);
CREATE INDEX idx_game_logs_session ON game_logs(session_id);
```

> **Blobs kept as JSON columns:** `custom_colors`, `details`, `state`, `guesses`,
> `tags`, `data` — these are opaque or rarely queried sub-structures. Normalising
> them would add complexity without query benefit at current scale.

---

## 4. Migration Strategy

### Phase 0 — Preparation (no user impact)

1. Install `better-sqlite3` + `drizzle-orm` + `drizzle-kit`. Add `@types/better-sqlite3`.
2. Define Drizzle schema in `server/db/schema.ts` matching §3.
3. Generate initial migration with `drizzle-kit generate`. Review SQL output.
4. Write `server/db/index.ts` — open SQLite in WAL mode, run migrations on boot.
5. Add feature flag `USE_SQLITE=false` in env so the switch is one env var flip.

### Phase 1 — Read-from-JSON, write-to-both

6. Wrap every `IStorage` mutation to write to SQLite *in addition* to the existing
   JSON path. Keep the JSON write as the source of truth (reads still come from
   `FileStorage`).
7. Run in production for ≥1 week. Verify row counts in SQLite match JSON counts
   via a nightly reconcile script (`server/db/reconcile.ts`).

### Phase 2 — Flip reads

8. Implement `SqliteStorage` class implementing `IStorage` backed by Drizzle queries.
9. Set `USE_SQLITE=true` in staging. Run integration test suite against it.
10. Deploy to production with `USE_SQLITE=true`. JSON writes continue as hot backup.
11. Monitor for ≥48 hours. If anomalies: flip `USE_SQLITE=false` — JSON data is
    current and the server reverts instantly.

### Phase 3 — Remove JSON writer

12. After ≥2 weeks stable, remove the dual-write path.
13. Keep one final JSON export as a cold archive and remove `FileStorage`.
14. Remove `USE_SQLITE` flag and `file-storage.ts`.

---

## 5. Risks, Rollback, and Effort

### Risks

| Risk | Likelihood | Mitigation |
|---|---|---|
| SQLite lock contention on Render (single instance) | Low | WAL mode + `PRAGMA busy_timeout=5000` |
| JSON ↔ SQLite type drift (Dates as strings vs integers) | Medium | Explicit serialisers in Drizzle schema; reconcile script catches mismatches |
| `state`/`guesses` JSON column exceeds SQLite TEXT limit | Very low | SQLite has no practical TEXT size limit |
| Migration runs twice on multi-process boot | Low | `drizzle-kit` migrations are idempotent; wrap in `IF NOT EXISTS` |
| Data loss if dual-write phase crashes mid-write | Low | JSON write happens first in Phase 1; SQLite write failure is logged but non-fatal |
| `better-sqlite3` native module fails to build on Render | Medium | Pin known-good version; add to `optionalDependencies` with fallback |

### Rollback

- Phase 1/2: Set `USE_SQLITE=false`. JSON is always current. Zero-downtime rollback.
- Phase 3 onwards: Restore cold JSON archive and re-enable `FileStorage`. Requires
  re-importing recent rows written only to SQLite — data loss window = time since
  archive was taken. Mitigation: keep rolling JSON export for 30 days.

### Effort Estimate

| Phase | Work |
|---|---|
| Phase 0 | ~4–6 hours: schema design, Drizzle setup, migration |
| Phase 1 | ~6–10 hours: dual-write adapters for all 20 collections |
| Phase 2 | ~4–6 hours: `SqliteStorage` implementation + test suite pass |
| Phase 3 | ~2 hours: cleanup |
| **Total** | **~16–22 hours** of focused engineering |

Not including: index tuning, query optimisation, audit log archival (out of scope
but the most valuable long-term win — `audit_logs` and `game_logs` can be pruned
once they live in a real table).
