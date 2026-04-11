import type { StorageData } from "./types";

import { logger } from '../lib/logger';
export function normalizeLoadedData(parsed: any, dataVersion: number): { data: StorageData; needsMigration: boolean } {
  // Ensure all required fields exist with defaults
  parsed.version = parsed.version || dataVersion;
  parsed.users = parsed.users || [];
  parsed.items = parsed.items || [];
  parsed.userPreferences = parsed.userPreferences || [];
  parsed.auditLogs = parsed.auditLogs || [];
  parsed.nextUserId = parsed.nextUserId || 1;
  parsed.nextItemId = parsed.nextItemId || 1;
  parsed.nextAuditLogId = parsed.nextAuditLogId || 1;

  // Perform data migration if needed
  if (parsed.version < dataVersion) {
    logger.info(`[STORAGE] Migrating data from version ${parsed.version} to ${dataVersion}`);
    // Future migration logic can go here
    parsed.version = dataVersion;
  }

  // Convert date strings back to Date objects
  parsed.users = parsed.users.map((u: any) => ({
    ...u,
    createdAt: u.createdAt ? new Date(u.createdAt) : new Date(),
  }));
  parsed.auditLogs = parsed.auditLogs.map((log: any) => ({
    ...log,
    createdAt: log.createdAt ? new Date(log.createdAt) : new Date(),
  }));

  // Ensure ID counters are at least as high as existing IDs
  if (parsed.users.length > 0) {
    const maxUserId = Math.max(...parsed.users.map((u: any) => u.id || 0));
    parsed.nextUserId = Math.max(parsed.nextUserId, maxUserId + 1);
  }
  if (parsed.items.length > 0) {
    const maxItemId = Math.max(...parsed.items.map((i: any) => i.id || 0));
    parsed.nextItemId = Math.max(parsed.nextItemId, maxItemId + 1);
  }
  if (parsed.auditLogs.length > 0) {
    const maxLogId = Math.max(...parsed.auditLogs.map((l: any) => l.id || 0));
    parsed.nextAuditLogId = Math.max(parsed.nextAuditLogId, maxLogId + 1);
  }

  // Ensure finance fields are initialized if they don't exist (for backwards compatibility)
  let needsMigration = false;
  if (!parsed.accounts) {
    parsed.accounts = [];
    needsMigration = true;
  }
  if (!parsed.categories) {
    parsed.categories = [];
    needsMigration = true;
  }
  if (!parsed.subCategories) {
    parsed.subCategories = [];
    needsMigration = true;
  }
  if (!parsed.transactions) {
    parsed.transactions = [];
    needsMigration = true;
  }
  if (!parsed.nextAccountId) {
    parsed.nextAccountId = 1;
    needsMigration = true;
  }
  if (!parsed.nextCategoryId) {
    parsed.nextCategoryId = 1;
    needsMigration = true;
  }
  if (!parsed.nextSubCategoryId) {
    parsed.nextSubCategoryId = 1;
    needsMigration = true;
  }
  if (!parsed.nextTransactionId) {
    parsed.nextTransactionId = 1;
    needsMigration = true;
  }
  if (!parsed.recurringTransactions) {
    parsed.recurringTransactions = [];
    needsMigration = true;
  }
  if (!parsed.nextRecurringTransactionId) {
    parsed.nextRecurringTransactionId = 1;
    needsMigration = true;
  }
  if (!parsed.todos) {
    parsed.todos = [];
    needsMigration = true;
  }
  if (!parsed.calendarEvents) {
    parsed.calendarEvents = [];
    needsMigration = true;
  }
  if (!parsed.nextTodoId) {
    parsed.nextTodoId = 1;
    needsMigration = true;
  }
  if (!parsed.nextCalendarEventId) {
    parsed.nextCalendarEventId = 1;
    needsMigration = true;
  }
  if (!parsed.gameSessions) {
    parsed.gameSessions = [];
    needsMigration = true;
  }
  if (!parsed.gameStats) {
    parsed.gameStats = [];
    needsMigration = true;
  }
  if (!parsed.dailyGauntlets) {
    parsed.dailyGauntlets = [];
    needsMigration = true;
  }
  if (!parsed.gameLogs) {
    parsed.gameLogs = [];
    needsMigration = true;
  }
  if (!parsed.nextGameSessionId) {
    parsed.nextGameSessionId = 1;
    needsMigration = true;
  }
  if (!parsed.nextGameStatsId) {
    parsed.nextGameStatsId = 1;
    needsMigration = true;
  }
  if (!parsed.nextDailyGauntletId) {
    parsed.nextDailyGauntletId = 1;
    needsMigration = true;
  }
  if (!parsed.nextGameLogId) {
    parsed.nextGameLogId = 1;
    needsMigration = true;
  }
  if (!parsed.leaderboardEntries) {
    parsed.leaderboardEntries = [];
    needsMigration = true;
  }
  if (!parsed.nextLeaderboardEntryId) {
    parsed.nextLeaderboardEntryId = 1;
    needsMigration = true;
  }
  if (!parsed.toolSettings) {
    parsed.toolSettings = [];
    needsMigration = true;
  }
  if (!parsed.dashboardLayouts) {
    parsed.dashboardLayouts = [];
    needsMigration = true;
  }
  if (!parsed.nextToolSettingsId) {
    parsed.nextToolSettingsId = 1;
    needsMigration = true;
  }
  if (!parsed.nextDashboardLayoutId) {
    parsed.nextDashboardLayoutId = 1;
    needsMigration = true;
  }
  if (!parsed.movies) {
    parsed.movies = [];
    needsMigration = true;
  }
  if (!parsed.nextMovieId) {
    parsed.nextMovieId = 1;
    needsMigration = true;
  }
  if (!parsed.featurePermissions) {
    parsed.featurePermissions = [];
    needsMigration = true;
  }
  if (!parsed.nextFeaturePermissionId) {
    parsed.nextFeaturePermissionId = 1;
    needsMigration = true;
  }

  // Update ID counters for game-related data if they exist
  if (parsed.gameSessions && parsed.gameSessions.length > 0) {
    const maxSessionId = Math.max(...parsed.gameSessions.map((s: any) => s.id || 0));
    parsed.nextGameSessionId = Math.max(parsed.nextGameSessionId || 1, maxSessionId + 1);
  }
  if (parsed.gameStats && parsed.gameStats.length > 0) {
    const maxStatsId = Math.max(...parsed.gameStats.map((s: any) => s.id || 0));
    parsed.nextGameStatsId = Math.max(parsed.nextGameStatsId || 1, maxStatsId + 1);
  }
  if (parsed.dailyGauntlets && parsed.dailyGauntlets.length > 0) {
    const maxGauntletId = Math.max(...parsed.dailyGauntlets.map((g: any) => g.id || 0));
    parsed.nextDailyGauntletId = Math.max(parsed.nextDailyGauntletId || 1, maxGauntletId + 1);
  }
  if (parsed.gameLogs && parsed.gameLogs.length > 0) {
    const maxLogId = Math.max(...parsed.gameLogs.map((l: any) => l.id || 0));
    parsed.nextGameLogId = Math.max(parsed.nextGameLogId || 1, maxLogId + 1);
  }
  if (parsed.leaderboardEntries && parsed.leaderboardEntries.length > 0) {
    const maxEntryId = Math.max(...parsed.leaderboardEntries.map((e: any) => e.id || 0));
    parsed.nextLeaderboardEntryId = Math.max(parsed.nextLeaderboardEntryId || 1, maxEntryId + 1);
  }

  // Migrate GameStats to include timing fields
  if (parsed.gameStats && parsed.gameStats.length > 0) {
    parsed.gameStats = parsed.gameStats.map((stat: any) => {
      if (!Object.prototype.hasOwnProperty.call(stat, "averageTime")) {
        stat.averageTime = null;
      }
      if (!Object.prototype.hasOwnProperty.call(stat, "bestTime")) {
        stat.bestTime = null;
      }
      if (!Object.prototype.hasOwnProperty.call(stat, "totalTime")) {
        stat.totalTime = 0;
      }
      if (stat.difficultyStats) {
        Object.keys(stat.difficultyStats).forEach((diff: string) => {
          if (!Object.prototype.hasOwnProperty.call(stat.difficultyStats[diff], "averageTime")) {
            stat.difficultyStats[diff].averageTime = null;
          }
          if (!Object.prototype.hasOwnProperty.call(stat.difficultyStats[diff], "bestTime")) {
            stat.difficultyStats[diff].bestTime = null;
          }
        });
      }
      return stat;
    });
  }

  // Migrate GameSessions to include duration field
  if (parsed.gameSessions && parsed.gameSessions.length > 0) {
    parsed.gameSessions = parsed.gameSessions.map((session: any) => {
      if (!Object.prototype.hasOwnProperty.call(session, "duration")) {
        if (session.completedAt && session.startedAt) {
          const start = new Date(session.startedAt).getTime();
          const end = new Date(session.completedAt).getTime();
          session.duration = Math.floor((end - start) / 1000);
        } else {
          session.duration = null;
        }
      }
      return session;
    });
  }

  if (parsed.toolSettings && parsed.toolSettings.length > 0) {
    const maxSettingsId = Math.max(...parsed.toolSettings.map((ts: any) => ts.id || 0));
    parsed.nextToolSettingsId = Math.max(parsed.nextToolSettingsId || 1, maxSettingsId + 1);
    parsed.toolSettings = parsed.toolSettings.map((ts: any) => ({
      ...ts,
      updatedAt: ts.updatedAt ? new Date(ts.updatedAt) : new Date(),
    }));
  }
  if (parsed.dashboardLayouts && parsed.dashboardLayouts.length > 0) {
    const maxLayoutId = Math.max(...parsed.dashboardLayouts.map((l: any) => l.id || 0));
    parsed.nextDashboardLayoutId = Math.max(parsed.nextDashboardLayoutId || 1, maxLayoutId + 1);
    parsed.dashboardLayouts = parsed.dashboardLayouts.map((l: any) => ({
      ...l,
      createdAt: l.createdAt ? new Date(l.createdAt) : new Date(),
      updatedAt: l.updatedAt ? new Date(l.updatedAt) : new Date(),
    }));
  }
  if (parsed.movies && parsed.movies.length > 0) {
    const maxMovieId = Math.max(...parsed.movies.map((m: any) => m.id || 0));
    parsed.nextMovieId = Math.max(parsed.nextMovieId || 1, maxMovieId + 1);
    parsed.movies = parsed.movies.map((m: any) => ({
      ...m,
      createdAt: m.createdAt ? new Date(m.createdAt) : new Date(),
      updatedAt: m.updatedAt ? new Date(m.updatedAt) : new Date(),
    }));
  }
  if (parsed.featurePermissions && parsed.featurePermissions.length > 0) {
    const maxPermId = Math.max(...parsed.featurePermissions.map((p: any) => p.id || 0));
    parsed.nextFeaturePermissionId = Math.max(parsed.nextFeaturePermissionId || 1, maxPermId + 1);
  }

  // Migrate categories to include type field if missing
  if (parsed.categories && parsed.categories.length > 0) {
    let categoriesMigrated = false;
    parsed.categories = parsed.categories.map((cat: any) => {
      if (!Object.prototype.hasOwnProperty.call(cat, "type") || !cat.type) {
        categoriesMigrated = true;
        const nameLower = cat.name.toLowerCase();
        const categoryType: "income" | "expense" =
          nameLower.includes("income") ||
          nameLower.includes("einkommen") ||
          nameLower.includes("ingresos")
            ? "income"
            : "expense";
        return { ...cat, type: categoryType };
      }
      return cat;
    });
    if (categoriesMigrated) {
      needsMigration = true;
      logger.info(`[STORAGE] Migrated ${parsed.categories.length} categories to include type field`);
    }
  }

  return { data: parsed as StorageData, needsMigration };
}
