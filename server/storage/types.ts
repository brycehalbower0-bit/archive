import {
  type User,
  type Item,
  type UserPreferences,
  type AuditLog,
  type Account,
  type Category,
  type SubCategory,
  type Transaction,
  type RecurringTransaction,
  type Todo,
  type CalendarEvent,
  type GameSession,
  type GameStats,
  type DailyGauntlet,
  type GameLog,
  type LeaderboardEntry,
  type ToolSettings,
  type DashboardLayout,
  type Movie,
  type FeaturePermission
} from "@shared/schema";
import { logger } from "../lib/logger";

export interface StorageData {
  version?: number;
  users: User[];
  items: Item[];
  userPreferences: UserPreferences[];
  auditLogs: AuditLog[];
  accounts: Account[];
  categories: Category[];
  subCategories: SubCategory[];
  transactions: Transaction[];
  recurringTransactions: RecurringTransaction[];
  todos: Todo[];
  calendarEvents: CalendarEvent[];
  gameSessions: GameSession[];
  gameStats: GameStats[];
  dailyGauntlets: DailyGauntlet[];
  gameLogs: GameLog[];
  leaderboardEntries: LeaderboardEntry[];
  toolSettings: ToolSettings[];
  dashboardLayouts: DashboardLayout[];
  movies: Movie[];
  featurePermissions: FeaturePermission[];
  nextUserId: number;
  nextItemId: number;
  nextAuditLogId: number;
  nextAccountId: number;
  nextCategoryId: number;
  nextSubCategoryId: number;
  nextTransactionId: number;
  nextRecurringTransactionId: number;
  nextTodoId: number;
  nextCalendarEventId: number;
  nextGameSessionId: number;
  nextGameStatsId: number;
  nextDailyGauntletId: number;
  nextGameLogId: number;
  nextLeaderboardEntryId: number;
  nextToolSettingsId: number;
  nextDashboardLayoutId: number;
  nextMovieId: number;
  nextFeaturePermissionId: number;
}

// Use /data for Render persistent disk, fallback to ./data for local dev
// Always ensure we use absolute paths in production
export const getDataDir = (): string => {
  const envDir = process.env.DATA_DIR;
  if (envDir) {
    // If env var is set, use it (but ensure it's absolute in production)
    if (process.env.NODE_ENV === "production" && !envDir.startsWith("/")) {
      logger.warn(`[STORAGE] WARNING: DATA_DIR should be absolute in production, got: ${envDir}. Using /data instead.`);
      return "/data";
    }
    return envDir;
  }
  // Default: /data for production, ./data for development
  return process.env.NODE_ENV === "production" ? "/data" : "./data";
};

export const DATA_DIR = getDataDir();
export const DATA_VERSION = 1; // Data schema version for migration support

/**
 * Minimal context passed to per-domain store functions.
 * FileStorage implements this interface directly.
 */
export interface StorageContext {
  readonly data: StorageData;
  /** Serialise to disk via the save-queue mutex. */
  forceSave(): Promise<void>;
  ensureInitialized(): Promise<void>;
  /** Used by budget.store getCategories to prevent TOCTOU races. */
  readonly initializingCategories: Set<number>;
}
