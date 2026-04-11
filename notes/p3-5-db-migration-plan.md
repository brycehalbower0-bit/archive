# P3-5: SQLite / Drizzle Migration Plan

> **Status:** Plan only — no code changes. Do not merge any storage changes until
> this plan is reviewed and a dedicated migration branch is created.

---

## 1. Current State

### Storage mechanism

All application data lives in a single JSON file: `$DATA_DIR/storage.json`.  
`FileStorage` (server/storage/file-storage.ts) loads the file at boot, holds
the entire dataset in-process as a `StorageData` object, and writes atomically
via a tmp-file rename on every `forceSave()` call.  A `.backup` copy is
maintained before each write; a periodic backup runs every `BACKUP_INTERVAL_MS`.

### Collections (top-level arrays in StorageData)

| Collection | Notes |
|---|---|
| users | Core identity, bcrypt passwords, Google OAuth link |
| items | Inventory items, user-scoped |
| userPreferences | One record per user, UI settings |
| auditLogs | Append-only, grows unboundedly |
| accounts | Budget accounts, user-scoped |
| categories | Budget categories, user-scoped |
| subCategories | Child of category |
| transactions | Budget transactions, user+account scoped |
| recurringTransactions | Template transactions |
| todos | Todo items, user-scoped |
| calendarEvents | Calendar events, user-scoped |
| gameSessions | Per-game play sessions |
| gameStats | Per-user per-gameType aggregates |
| dailyGauntlets | Daily challenge state |
| gameLogs | Append-only game event log |
| leaderboardEntries | Cross-user ranking entries |
| toolSettings | Per-user per-tool config blobs |
| dashboardLayouts | Saved dashboard layout configs |
| movies | Movie watchlist, user-scoped |
| featurePermissions | Explicit per-user feature grants (156 rows at boot) |

Plus 20 `nextXxxId` integer counters used as auto-increment surrogates.

### Known pain points

- **Write amplification:** every mutation serialises and rewrites the **entire**
  file. A single permission grant rewrites all 156 permission rows plus every
  other collection.
- **No concurrent reads:** all reads go through the in-process array (fine for a
  single server instance; breaks if a second process or worker ever runs).
- **Unbounded growth:** `auditLogs` and `gameLogs` are append-only and never
  pruned. The JSON file grows without bound.
- **No query capability:** filtering (e.g. `getTransactions` with date range) is
  O(n) array scan.

---

## 2. Recommended Target: SQLite + Drizzle ORM

### Why SQLite over Postgres/MySQL

- Zero additional infra: SQLite is a file, same deployment footprint as today.
- Render's persistent disk already hosts `$DATA_DIR`; a `.db` file there is a
  direct swap.
- WAL mode gives safe concurrent reads.
- Migrations can be tested locally with the exact production file.

### Why Drizzle over Prisma

| | Drizzle | Prisma |
|---|---|---|
| Runtime overhead | Zero — SQL is generated at compile time | Binary engine process, ~30 MB |
| TypeScript types | Schema-as-code, inferred types | Generated client, separate codegen step |
| Migration files | SQL files you own and review | Binary migration engine |
| bundle size | ~50 kB | ~300 kB client + engine |
| SQLite support | First-class (`drizzle-orm/better-sqlite3`) | Supported but historically lagged |

Drizzle fits the existing coding style (thin helpers, no magic), generates
smaller bundles, and requires no daemon process.

### Why not stay on file JSON

Already documented above (write amp, no concurrency, no query). The breaking
point will likely be when `auditLogs` + `gameLogs` push storage.json past ~50 MB
and the per-request latency spike becomes user-visible.

---

## 3. Schema Sketch (highest-traffic tables)

> Use `better-sqlite3` as the Drizzle driver for synchronous access (no async
> overhead on hot paths). All IDs are `INTEGER PRIMARY KEY` (SQLite ROWID alias).

```ts
// drizzle schema excerpt — server/db/schema.ts

import { sqliteTable, integer, text, real } from "drizzle-orm/sqlite-core";

export const users = sqliteTable("users", {
  id:          integer("id").primaryKey({ autoIncrement: true }),
  username:    text("username").notNull().unique(),
  password:    text("password").notNull(),
  role:        text("role", { enum: ["admin","user","tester"] }).notNull().default("user"),
  googleId:    text("google_id").unique(),
  email:       text("email"),
  name:        text("name"),
  createdAt:   text("created_at").notNull(),
  updatedAt:   text("updated_at").notNull(),
});

export const items = sqliteTable("items", {
  id:                integer("id").primaryKey({ autoIncrement: true }),
  userId:            integer("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  userAssignedId:    text("user_assigned_id"),
  name:              text("name").notNull(),
  description:       text("description"),
  tags:              text("tags"),           // JSON array stored as text
  quantity:          integer("quantity").default(0),
  condition:         text("condition"),
  location:          text("location"),
  imageUrl:          text("image_url"),
  replenishmentLink: text("replenishment_link"),
  acquiredAt:        text("acquired_at"),
  disposedAt:        text("disposed_at"),
  createdAt:         text("created_at").notNull(),
  updatedAt:         text("updated_at").notNull(),
});

export const auditLogs = sqliteTable("audit_logs", {
  id:        integer("id").primaryKey({ autoIncrement: true }),
  userId:    integer("user_id").notNull(),
  action:    text("action").notNull(),
  entity:    text("entity"),
  entityId:  integer("entity_id"),
  details:   text("details"),              // JSON blob
  createdAt: text("created_at").notNull(),
});

export const gameSessions = sqliteTable("game_sessions", {
  id:          integer("id").primaryKey({ autoIncrement: true }),
  userId:      integer("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  gameType:    text("game_type").notNull(),
  mode:        text("mode").notNull(),
  difficulty:  text("difficulty"),
  score:       integer("score"),
  duration:    integer("duration"),
  puzzleDate:  text("puzzle_date"),
  completed:   integer("completed", { mode: "boolean" }).default(false),
  metadata:    text("metadata"),           // JSON blob
  createdAt:   text("created_at").notNull(),
  updatedAt:   text("updated_at").notNull(),
});

export const gameLogs = sqliteTable("game_logs", {
  id:        integer("id").primaryKey({ autoIncrement: true }),
  userId:    integer("user_id").notNull(),
  sessionId: integer("session_id"),
  gameType:  text("game_type").notNull(),
  event:     text("event").notNull(),
  data:      text("data"),                 // JSON blob
  timestamp: text("timestamp").notNull(),
});

export const categories = sqliteTable("categories", {
  id:        integer("id").primaryKey({ autoIncrement: true }),
  userId:    integer("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  name:      text("name").notNull(),
  type:      text("type").notNull(),
  color:     text("color"),
  createdAt: text("created_at").notNull(),
});

export const subCategories = sqliteTable("sub_categories", {
  id:         integer("id").primaryKey({ autoIncrement: true }),
  userId:     integer("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  categoryId: integer("category_id").notNull().references(() => categories.id, { onDelete: "cascade" }),
  name:       text("name").notNull(),
  createdAt:  text("created_at").notNull(),
});

export const transactions = sqliteTable("transactions", {
  id:           integer("id").primaryKey({ autoIncrement: true }),
  userId:       integer("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  accountId:    integer("account_id").notNull(),
  categoryId:   integer("category_id"),
  subCategoryId:integer("sub_category_id"),
  amount:       real("amount").notNull(),
  type:         text("type").notNull(),
  description:  text("description"),
  date:         text("date").notNull(),
  createdAt:    text("created_at").notNull(),
  updatedAt:    text("updated_at").notNull(),
});

export const featurePermissions = sqliteTable("feature_permissions", {
  id:        integer("id").primaryKey({ autoIncrement: true }),
  userId:    integer("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  feature:   text("feature").notNull(),
  granted:   integer("granted", { mode: "boolean" }).notNull().default(true),
  grantedBy: integer("granted_by").notNull(),
  grantedAt: text("granted_at").notNull(),
  createdAt: text("created_at").notNull(),
  updatedAt: text("updated_at").notNull(),
}, (t) => ({
  uniq: unique().on(t.userId, t.feature),
}));
```

Remaining tables (`accounts`, `userPreferences`, `recurringTransactions`,
`todos`, `calendarEvents`, `gameStats`, `dailyGauntlets`, `leaderboardEntries`,
`toolSettings`, `dashboardLayouts`, `movies`) follow the same pattern —
one table per collection, foreign key to `users`, JSON blobs for flexible fields.

---

## 4. Migration Strategy

The target is a **zero-downtime, rollback-safe dual-write window**.

### Phase 0 — Setup (no user impact)

1. `npm install drizzle-orm better-sqlite3 drizzle-kit`
2. `npm install -D @types/better-sqlite3`
3. Create `server/db/schema.ts` with all table definitions.
4. `npx drizzle-kit generate` → produces `server/db/migrations/0001_init.sql`.
5. Create `server/db/index.ts` that opens `$DATA_DIR/app.db` in WAL mode.
6. Write a one-shot `server/db/seed-from-json.ts` script that:
   - Reads `storage.json`
   - Inserts every row into the SQLite tables (batched `INSERT OR IGNORE`)
   - Validates row counts match

### Phase 1 — Dual-write (one deploy, ~1 sprint)

- All mutation paths call both `FileStorage.forceSave()` **and** the new
  Drizzle write function.
- All read paths still use `FileStorage` (JSON in-memory).
- Run for ≥1 week with monitoring; compare row counts between JSON and SQLite
  on each boot.

### Phase 2 — Switch reads (one deploy)

- Flip read paths to use Drizzle queries one domain at a time, starting with
  the lowest-risk (`userPreferences`, `featurePermissions`).
- Keep JSON writes alive as a fallback shadow write.
- Canary: if the SQLite query returns `undefined` for a known-existing record,
  fall back to JSON and log a warning.

### Phase 3 — Remove JSON writer (one deploy)

- Remove `FileStorage.forceSave()` calls from all mutation paths.
- `FileStorage` becomes read-only → then remove it entirely.
- Delete `storage.json` writer code; keep `storage.json` as an archived backup
  for 30 days, then remove.

---

## 5. Risks + Rollback Plan

| Risk | Likelihood | Impact | Mitigation |
|---|---|---|---|
| Data loss during seed-from-json | Low | Critical | Dry-run with row-count validation before Phase 1; keep storage.json read-only alongside |
| SQLite WAL file corruption on Render disk | Low | High | Keep .backup copy; Phase 1 dual-write means JSON is a live fallback |
| `better-sqlite3` native binary fails to build on Render | Medium | High | Pin exact version; add `npm rebuild` in Procfile; test in Render Preview env before prod deploy |
| Schema drift — new fields added before migration completes | Medium | Medium | Freeze new top-level StorageData fields during the migration window; use migrations for any additions |
| Cache (P3-4) becomes stale across the dual-write period | Low | Low | The P3-4 cache only caches in-process reads; dual-write mutates the cache-invalidation paths, so correctness is preserved |
| Performance regression from synchronous better-sqlite3 blocking event loop | Low | Medium | better-sqlite3 is synchronous but very fast for small payloads; audilogs bulk reads should use LIMIT; gameLog queries need indexes |

### Rollback procedure

- **Phase 1 → 0:** Remove Drizzle writes; storage.json is unaffected. Zero data loss.
- **Phase 2 → 1:** Re-enable JSON as primary read source via env flag `USE_SQLITE_READS=false`. Storage.json has continued to be written during Phase 2.
- **Phase 3 → 2:** Requires restoring JSON writer from git. The last `storage.json` backup is still on disk; restore is a one-liner.

---

## 6. Rough Effort Estimate

| Phase | Engineering effort | Notes |
|---|---|---|
| Phase 0 (schema + seed script) | 1–2 days | Schema is mostly mechanical; seed script needs careful type mapping |
| Phase 1 (dual-write plumbing) | 2–3 days | Each domain module needs a parallel Drizzle write; ~10 domain files |
| Phase 2 (switch reads, domain by domain) | 3–5 days | Includes testing each domain's query coverage; date-range filters need indexes |
| Phase 3 (remove JSON writer) | 1 day | Mostly deletion + final test pass |
| Buffer / QA / Render env validation | 2–3 days | Native binary build, WAL config, disk sizing |
| **Total** | **~2 weeks** | Assuming one engineer, no blockers |

### Prerequisites before starting

- [ ] Pin `BACKUP_INTERVAL_MS` to a shorter window during migration to reduce
      exposure if storage.json diverges.
- [ ] Add Render disk size check to health endpoint (current usage vs limit).
- [ ] Decide retention policy for `auditLogs` and `gameLogs` (add a
      `LIMIT`+`DELETE` prune job, or use SQLite's `WITHOUT ROWID` trick).
- [ ] Confirm `better-sqlite3` prebuilt binary exists for Render's Node version.
