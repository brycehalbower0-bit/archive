/**
 * Drizzle ORM schema for SQLite.
 * Mirrors every type in shared/schema.ts.
 *
 * Phase 1 — schema + client layer only.
 * JSON storage remains the source of truth; this file enables the SQLite
 * layer to exist alongside it without switching any reads or writes yet.
 *
 * Complex structured fields (tags, state, guesses, widgets, etc.) are stored
 * as TEXT JSON blobs and cast to the correct TypeScript types via .$type<T>().
 */

import {
  sqliteTable,
  text,
  integer,
  real,
  uniqueIndex,
  index,
} from "drizzle-orm/sqlite-core";

import type {
  UserRole,
  FeaturePermissionType,
  GameType,
  GameMode,
  Difficulty,
} from "@shared/schema";

// ---------------------------------------------------------------------------
// Users
// ---------------------------------------------------------------------------

export const users = sqliteTable("users", {
  id:        integer("id").primaryKey({ autoIncrement: true }),
  username:  text("username").notNull().unique(),
  password:  text("password").notNull().default(""),
  googleId:  text("google_id").unique(),
  email:     text("email"),
  role:      text("role").$type<UserRole>().notNull().default("user"),
  createdAt: text("created_at").notNull(),
});

// ---------------------------------------------------------------------------
// User preferences (1-to-1 with users, userId IS the primary key)
// ---------------------------------------------------------------------------

export const userPreferences = sqliteTable("user_preferences", {
  userId:       integer("user_id").primaryKey().references(() => users.id, { onDelete: "cascade" }),
  themeMode:    text("theme_mode").notNull().default("system"),
  uiScale:      text("ui_scale").notNull().default("medium"),
  language:     text("language").notNull().default("en"),
  customColors: text("custom_colors", { mode: "json" }).$type<{
    primary?: string;
    accent?: string;
    background?: string;
  } | null>(),
});

// ---------------------------------------------------------------------------
// Feature permissions
// ---------------------------------------------------------------------------

export const featurePermissions = sqliteTable(
  "feature_permissions",
  {
    id:        integer("id").primaryKey({ autoIncrement: true }),
    userId:    integer("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    feature:   text("feature").$type<FeaturePermissionType>().notNull(),
    granted:   integer("granted", { mode: "boolean" }).notNull().default(true),
    grantedBy: integer("granted_by").references(() => users.id),
    grantedAt: text("granted_at"),
    createdAt: text("created_at").notNull(),
    updatedAt: text("updated_at").notNull(),
  },
  (t) => [
    uniqueIndex("uq_feature_perms_user_feature").on(t.userId, t.feature),
    index("idx_feature_perms_user").on(t.userId),
  ]
);

// ---------------------------------------------------------------------------
// Items (inventory)
// ---------------------------------------------------------------------------

export const items = sqliteTable("items", {
  id:                integer("id").primaryKey({ autoIncrement: true }),
  userId:            integer("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  userAssignedId:    text("user_assigned_id").notNull(),
  name:              text("name").notNull(),
  description:       text("description"),
  tags:              text("tags", { mode: "json" }).$type<string[]>().notNull().default([]),
  quantity:          integer("quantity").notNull().default(0),
  condition:         text("condition"),
  location:          text("location"),
  imageUrl:          text("image_url"),
  replenishmentLink: text("replenishment_link"),
  acquiredAt:        text("acquired_at"),
  disposedAt:        text("disposed_at"),
  createdAt:         text("created_at").notNull(),
  updatedAt:         text("updated_at").notNull(),
});

// ---------------------------------------------------------------------------
// Budget: accounts
// ---------------------------------------------------------------------------

export const accounts = sqliteTable("accounts", {
  id:        integer("id").primaryKey({ autoIncrement: true }),
  userId:    integer("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  name:      text("name").notNull(),
  balance:   real("balance").notNull().default(0),
  createdAt: text("created_at").notNull(),
  updatedAt: text("updated_at").notNull(),
});

// ---------------------------------------------------------------------------
// Budget: categories
// ---------------------------------------------------------------------------

export const categories = sqliteTable(
  "categories",
  {
    id:        integer("id").primaryKey({ autoIncrement: true }),
    userId:    integer("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    name:      text("name").notNull(),
    type:      text("type").$type<"income" | "expense">().notNull(),
    createdAt: text("created_at").notNull(),
  },
  (t) => [index("idx_categories_user").on(t.userId)]
);

// ---------------------------------------------------------------------------
// Budget: sub-categories
// ---------------------------------------------------------------------------

export const subCategories = sqliteTable(
  "sub_categories",
  {
    id:         integer("id").primaryKey({ autoIncrement: true }),
    userId:     integer("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    categoryId: integer("category_id").notNull().references(() => categories.id, { onDelete: "cascade" }),
    name:       text("name").notNull(),
    createdAt:  text("created_at").notNull(),
  },
  (t) => [index("idx_sub_categories_cat").on(t.categoryId)]
);

// ---------------------------------------------------------------------------
// Budget: transactions
// ---------------------------------------------------------------------------

export const transactions = sqliteTable(
  "transactions",
  {
    id:            integer("id").primaryKey({ autoIncrement: true }),
    userId:        integer("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    accountId:     integer("account_id").notNull().references(() => accounts.id),
    amount:        real("amount").notNull(),
    description:   text("description").notNull(),
    categoryId:    integer("category_id").references(() => categories.id),
    subCategoryId: integer("sub_category_id").references(() => subCategories.id),
    tags:          text("tags", { mode: "json" }).$type<string[]>().notNull().default([]),
    date:          text("date").notNull(),
    createdAt:     text("created_at").notNull(),
    updatedAt:     text("updated_at").notNull(),
  },
  (t) => [index("idx_transactions_user_date").on(t.userId, t.date)]
);

// ---------------------------------------------------------------------------
// Budget: recurring transactions
// ---------------------------------------------------------------------------

export const recurringTransactions = sqliteTable("recurring_transactions", {
  id:            integer("id").primaryKey({ autoIncrement: true }),
  userId:        integer("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  accountId:     integer("account_id").notNull().references(() => accounts.id),
  amount:        real("amount").notNull(),
  description:   text("description").notNull(),
  categoryId:    integer("category_id").references(() => categories.id),
  subCategoryId: integer("sub_category_id").references(() => subCategories.id),
  frequency:     text("frequency").$type<"daily" | "weekly" | "monthly" | "yearly">().notNull(),
  startDate:     text("start_date").notNull(),
  endDate:       text("end_date"),
  nextDueDate:   text("next_due_date").notNull(),
  isActive:      integer("is_active", { mode: "boolean" }).notNull().default(true),
  createdAt:     text("created_at").notNull(),
  updatedAt:     text("updated_at").notNull(),
});

// ---------------------------------------------------------------------------
// Todos
// ---------------------------------------------------------------------------

export const todos = sqliteTable("todos", {
  id:          integer("id").primaryKey({ autoIncrement: true }),
  userId:      integer("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  title:       text("title").notNull(),
  description: text("description"),
  completed:   integer("completed", { mode: "boolean" }).notNull().default(false),
  priority:    text("priority").$type<"low" | "medium" | "high">().notNull().default("medium"),
  dueDate:     text("due_date"),
  createdAt:   text("created_at").notNull(),
  updatedAt:   text("updated_at").notNull(),
});

// ---------------------------------------------------------------------------
// Calendar events
// ---------------------------------------------------------------------------

export const calendarEvents = sqliteTable("calendar_events", {
  id:          integer("id").primaryKey({ autoIncrement: true }),
  userId:      integer("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  title:       text("title").notNull(),
  description: text("description"),
  date:        text("date").notNull(),
  time:        text("time"),
  createdAt:   text("created_at").notNull(),
  updatedAt:   text("updated_at").notNull(),
});

// ---------------------------------------------------------------------------
// Games: sessions
// ---------------------------------------------------------------------------

export const gameSessions = sqliteTable("game_sessions", {
  id:          integer("id").primaryKey({ autoIncrement: true }),
  userId:      integer("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  gameType:    text("game_type").$type<GameType>().notNull(),
  mode:        text("mode").$type<GameMode>().notNull(),
  difficulty:  text("difficulty").$type<Difficulty>().notNull(),
  puzzleDate:  text("puzzle_date").notNull(),
  puzzleId:    text("puzzle_id").notNull(),
  state:       text("state", { mode: "json" }).$type<Record<string, unknown>>().notNull().default({}),
  guesses:     text("guesses", { mode: "json" }).$type<unknown[]>().notNull().default([]),
  completed:   integer("completed", { mode: "boolean" }).notNull().default(false),
  won:         integer("won", { mode: "boolean" }).notNull().default(false),
  attempts:    integer("attempts").notNull().default(0),
  maxAttempts: integer("max_attempts").notNull().default(6),
  startedAt:   text("started_at").notNull(),
  completedAt: text("completed_at"),
  duration:    integer("duration"),
  createdAt:   text("created_at").notNull(),
  updatedAt:   text("updated_at").notNull(),
});

// ---------------------------------------------------------------------------
// Games: stats (one row per user per game type)
// ---------------------------------------------------------------------------

export const gameStats = sqliteTable(
  "game_stats",
  {
    id:              integer("id").primaryKey({ autoIncrement: true }),
    userId:          integer("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    gameType:        text("game_type").$type<GameType>().notNull(),
    totalGames:      integer("total_games").notNull().default(0),
    gamesWon:        integer("games_won").notNull().default(0),
    currentStreak:   integer("current_streak").notNull().default(0),
    maxStreak:       integer("max_streak").notNull().default(0),
    lastPlayedDate:  text("last_played_date"),
    lastWonDate:     text("last_won_date"),
    averageAttempts: real("average_attempts").notNull().default(0),
    averageTime:     real("average_time"),
    bestTime:        integer("best_time"),
    totalTime:       integer("total_time").notNull().default(0),
    difficultyStats: text("difficulty_stats", { mode: "json" }).$type<Record<string, unknown>>().notNull().default({}),
    updatedAt:       text("updated_at").notNull(),
  },
  (t) => [uniqueIndex("uq_game_stats_user_type").on(t.userId, t.gameType)]
);

// ---------------------------------------------------------------------------
// Games: daily gauntlets (one row per user per date)
// ---------------------------------------------------------------------------

export const dailyGauntlets = sqliteTable(
  "daily_gauntlets",
  {
    id:             integer("id").primaryKey({ autoIncrement: true }),
    userId:         integer("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    date:           text("date").notNull(),
    games:          text("games", { mode: "json" }).$type<unknown[]>().notNull().default([]),
    completed:      integer("completed", { mode: "boolean" }).notNull().default(false),
    gamesCompleted: integer("games_completed").notNull().default(0),
    startedAt:      text("started_at").notNull(),
    completedAt:    text("completed_at"),
  },
  (t) => [uniqueIndex("uq_daily_gauntlets_user_date").on(t.userId, t.date)]
);

// ---------------------------------------------------------------------------
// Games: logs
// ---------------------------------------------------------------------------

export const gameLogs = sqliteTable("game_logs", {
  id:        integer("id").primaryKey({ autoIncrement: true }),
  userId:    integer("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  sessionId: integer("session_id").notNull().references(() => gameSessions.id, { onDelete: "cascade" }),
  gameType:  text("game_type").$type<GameType>().notNull(),
  action:    text("action").notNull(),
  details:   text("details", { mode: "json" }).$type<Record<string, unknown>>().notNull().default({}),
  timestamp: text("timestamp").notNull(),
});

// ---------------------------------------------------------------------------
// Games: leaderboard entries
// ---------------------------------------------------------------------------

export const leaderboardEntries = sqliteTable("leaderboard_entries", {
  id:          integer("id").primaryKey({ autoIncrement: true }),
  userId:      integer("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  username:    text("username").notNull(),
  gameType:    text("game_type").$type<GameType>().notNull(),
  mode:        text("mode").$type<GameMode>().notNull(),
  difficulty:  text("difficulty").$type<Difficulty>().notNull(),
  puzzleDate:  text("puzzle_date"),
  score:       integer("score").notNull(),
  attempts:    integer("attempts").notNull(),
  duration:    integer("duration"),
  won:         integer("won", { mode: "boolean" }).notNull().default(false),
  submittedAt: text("submitted_at").notNull(),
  createdAt:   text("created_at").notNull(),
});

// ---------------------------------------------------------------------------
// Tool settings
// ---------------------------------------------------------------------------

export const toolSettings = sqliteTable(
  "tool_settings",
  {
    id:        integer("id").primaryKey({ autoIncrement: true }),
    userId:    integer("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    toolId:    text("tool_id").notNull(),
    settings:  text("settings", { mode: "json" }).$type<Record<string, unknown>>().notNull().default({}),
    updatedAt: text("updated_at").notNull(),
  },
  (t) => [uniqueIndex("uq_tool_settings_user_tool").on(t.userId, t.toolId)]
);

// ---------------------------------------------------------------------------
// Dashboard layouts
// ---------------------------------------------------------------------------

export const dashboardLayouts = sqliteTable("dashboard_layouts", {
  id:        integer("id").primaryKey({ autoIncrement: true }),
  userId:    integer("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  name:      text("name").notNull(),
  widgets:   text("widgets", { mode: "json" }).$type<unknown[]>().notNull().default([]),
  columns:   integer("columns").notNull().default(12),
  isDefault: integer("is_default", { mode: "boolean" }).notNull().default(false),
  createdAt: text("created_at").notNull(),
  updatedAt: text("updated_at").notNull(),
});

// ---------------------------------------------------------------------------
// Movies
// ---------------------------------------------------------------------------

export const movies = sqliteTable("movies", {
  id:        integer("id").primaryKey({ autoIncrement: true }),
  userId:    integer("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  name:      text("name").notNull(),
  type:      text("type").notNull(),
  ranking:   text("ranking"),
  date:      text("date"),
  genre:     text("genre"),
  comment:   text("comment"),
  createdAt: text("created_at").notNull(),
  updatedAt: text("updated_at").notNull(),
});

// ---------------------------------------------------------------------------
// Audit logs (no FK — logs must survive user deletion)
// ---------------------------------------------------------------------------

export const auditLogs = sqliteTable(
  "audit_logs",
  {
    id:         integer("id").primaryKey({ autoIncrement: true }),
    userId:     integer("user_id"),
    action:     text("action").notNull(),
    resource:   text("resource").notNull(),
    resourceId: integer("resource_id"),
    details:    text("details", { mode: "json" }).$type<Record<string, unknown>>(),
    ipAddress:  text("ip_address"),
    userAgent:  text("user_agent"),
    createdAt:  text("created_at").notNull(),
  },
  (t) => [index("idx_audit_logs_user").on(t.userId)]
);
