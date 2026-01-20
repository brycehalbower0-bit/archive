import {
  type Item,
  type User,
  type UserPreferences,
  type CreateItemRequest,
  type UpdateItemRequest,
  type InsertUser,
  type AuditLog,
  type Account,
  type Category,
  type SubCategory,
  type Transaction,
  type CreateAccountRequest,
  type UpdateAccountRequest,
  type CreateCategoryRequest,
  type CreateSubCategoryRequest,
  type CreateTransactionRequest,
  type UpdateTransactionRequest,
  type RecurringTransaction,
  type CreateRecurringTransactionRequest,
  type UpdateRecurringTransactionRequest,
  type Todo,
  type CreateTodoRequest,
  type UpdateTodoRequest,
  type CalendarEvent,
  type CreateCalendarEventRequest,
  type UpdateCalendarEventRequest,
  type GameSession,
  type GameStats,
  type DailyGauntlet,
  type GameLog,
  type LeaderboardEntry,
  type LeaderboardPeriod,
  type GameType,
  type GameMode,
  type Difficulty,
  type CreateGameSessionRequest,
  type UpdateGameSessionRequest,
  type UpdateDailyGauntletRequest,
  type ToolSettings,
  type DashboardLayout,
  type CreateToolSettingsRequest,
  type UpdateToolSettingsRequest,
  type CreateDashboardLayoutRequest,
  type UpdateDashboardLayoutRequest,
  type Movie,
  type CreateMovieRequest,
  type UpdateMovieRequest,
  type FeaturePermission,
  type FeaturePermissionType,
  featurePermissionTypes,
  type UpdateUserPermissionsRequest
} from "@shared/schema";
import { promises as fs } from "fs";
import { join } from "path";
import { getBcrypt } from "../bcrypt-wrapper";
import { inventoryItems, getMovieSeedData } from "./seed-data";
import type { IStorage } from "./interface";
import type { StorageData } from "./types";
import { DATA_DIR, DATA_VERSION } from "./types";

export class FileStorage implements IStorage {
  private readonly dataDir: string;
  private readonly dataFile: string;
  private data: StorageData;

  private initPromise: Promise<void> | null = null;
  private savePromise: Promise<void> | null = null; // Mutex for save operations
  private saveQueue: Array<{ resolve: () => void; reject: (err: any) => void }> = []; // Queue for serializing saves
  private initializingCategories: Set<number> = new Set(); // Track users currently initializing categories to prevent TOCTOU race conditions

  constructor() {
    this.dataDir = DATA_DIR;
    this.dataFile = join(this.dataDir, "storage.json");
    this.data = {
      version: DATA_VERSION,
      users: [],
      items: [],
      userPreferences: [],
      auditLogs: [],
      accounts: [],
      categories: [],
      subCategories: [],
      transactions: [],
      recurringTransactions: [],
      todos: [],
      calendarEvents: [],
      gameSessions: [],
      gameStats: [],
      dailyGauntlets: [],
      gameLogs: [],
      leaderboardEntries: [],
      toolSettings: [],
      dashboardLayouts: [],
      movies: [],
      featurePermissions: [],
      nextUserId: 1,
      nextItemId: 1,
      nextAuditLogId: 1,
      nextAccountId: 1,
      nextCategoryId: 1,
      nextSubCategoryId: 1,
      nextTransactionId: 1,
      nextRecurringTransactionId: 1,
      nextTodoId: 1,
      nextCalendarEventId: 1,
      nextGameSessionId: 1,
      nextGameStatsId: 1,
      nextDailyGauntletId: 1,
      nextGameLogId: 1,
      nextLeaderboardEntryId: 1,
      nextToolSettingsId: 1,
      nextDashboardLayoutId: 1,
      nextMovieId: 1,
      nextFeaturePermissionId: 1,
    };
    // Start initialization immediately
    this.initPromise = this.initialize();
  }

  /**
   * Ensures storage is initialized before use.
   * Should be called before any storage operations.
   */
  async ensureInitialized(): Promise<void> {
    if (this.initPromise) {
      await this.initPromise;
    }
  }

  private async initialize(): Promise<void> {
    try {
      // Log actual resolved path and env vars for debugging
      console.log(`[STORAGE] Initializing storage in ${this.dataDir} (DATA_DIR=${process.env.DATA_DIR || 'not set'}, NODE_ENV=${process.env.NODE_ENV || 'not set'})...`);
      
      // Ensure data directory exists
      await fs.mkdir(this.dataDir, { recursive: true });
      
      // Verify directory is writable by attempting to write a test file
      try {
        const testFile = join(this.dataDir, ".test-write");
        await fs.writeFile(testFile, "test", "utf-8");
        await fs.unlink(testFile);
        console.log(`[STORAGE] ✓ Data directory is writable: ${this.dataDir}`);
      } catch (err) {
        console.error(`[STORAGE] WARNING: Data directory is not writable: ${this.dataDir}`, err);
        throw new Error(`Data directory ${this.dataDir} is not writable`);
      }
      
      // Try to load existing data
      try {
        let fileContent: string;
        let parsed: any;

        // Try to load main file
        try {
          fileContent = await fs.readFile(this.dataFile, "utf-8");
          parsed = JSON.parse(fileContent);
        } catch (err: any) {
          // If main file is corrupted, try backup
          if (err.code !== "ENOENT") {
            console.warn(`[STORAGE] Main file corrupted, trying backup...`);
            try {
              const backupFile = `${this.dataFile}.backup`;
              fileContent = await fs.readFile(backupFile, "utf-8");
              parsed = JSON.parse(fileContent);
              console.log(`[STORAGE] Loaded data from backup file`);
            } catch (backupErr: any) {
              if (backupErr.code !== "ENOENT") {
                console.error(`[STORAGE] Backup file also corrupted:`, backupErr);
              }
              throw err; // Re-throw original error
            }
          } else {
            throw err;
          }
        }

        // Validate data structure
        if (!this.validateData(parsed)) {
          throw new Error("Invalid data structure");
        }

        // Ensure all required fields exist with defaults
        parsed.version = parsed.version || DATA_VERSION;
        parsed.users = parsed.users || [];
        parsed.items = parsed.items || [];
        parsed.userPreferences = parsed.userPreferences || [];
        parsed.auditLogs = parsed.auditLogs || [];
        parsed.nextUserId = parsed.nextUserId || 1;
        parsed.nextItemId = parsed.nextItemId || 1;
        parsed.nextAuditLogId = parsed.nextAuditLogId || 1;

        // Perform data migration if needed
        if (parsed.version < DATA_VERSION) {
          console.log(`[STORAGE] Migrating data from version ${parsed.version} to ${DATA_VERSION}`);
          // Future migration logic can go here
          parsed.version = DATA_VERSION;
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
            if (!stat.hasOwnProperty('averageTime')) {
              stat.averageTime = null;
            }
            if (!stat.hasOwnProperty('bestTime')) {
              stat.bestTime = null;
            }
            if (!stat.hasOwnProperty('totalTime')) {
              stat.totalTime = 0;
            }
            // Migrate difficulty stats
            if (stat.difficultyStats) {
              Object.keys(stat.difficultyStats).forEach((diff: string) => {
                if (!stat.difficultyStats[diff].hasOwnProperty('averageTime')) {
                  stat.difficultyStats[diff].averageTime = null;
                }
                if (!stat.difficultyStats[diff].hasOwnProperty('bestTime')) {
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
            if (!session.hasOwnProperty('duration')) {
              // Calculate duration if completed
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
          // Convert date strings to Date objects
          parsed.toolSettings = parsed.toolSettings.map((ts: any) => ({
            ...ts,
            updatedAt: ts.updatedAt ? new Date(ts.updatedAt) : new Date(),
          }));
        }
        if (parsed.dashboardLayouts && parsed.dashboardLayouts.length > 0) {
          const maxLayoutId = Math.max(...parsed.dashboardLayouts.map((l: any) => l.id || 0));
          parsed.nextDashboardLayoutId = Math.max(parsed.nextDashboardLayoutId || 1, maxLayoutId + 1);
          // Convert date strings to Date objects
          parsed.dashboardLayouts = parsed.dashboardLayouts.map((l: any) => ({
            ...l,
            createdAt: l.createdAt ? new Date(l.createdAt) : new Date(),
            updatedAt: l.updatedAt ? new Date(l.updatedAt) : new Date(),
          }));
        }
        if (parsed.movies && parsed.movies.length > 0) {
          const maxMovieId = Math.max(...parsed.movies.map((m: any) => m.id || 0));
          parsed.nextMovieId = Math.max(parsed.nextMovieId || 1, maxMovieId + 1);
          // Convert date strings to Date objects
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
            if (!cat.hasOwnProperty('type') || !cat.type) {
              categoriesMigrated = true;
              // Determine type based on name (backwards compatible migration)
              const nameLower = cat.name.toLowerCase();
              const categoryType: 'income' | 'expense' = 
                nameLower.includes('income') || 
                nameLower.includes('einkommen') ||
                nameLower.includes('ingresos')
                  ? 'income' 
                  : 'expense';
              return { ...cat, type: categoryType };
            }
            return cat;
          });
          if (categoriesMigrated) {
            needsMigration = true;
            console.log(`[STORAGE] Migrated ${parsed.categories.length} categories to include type field`);
          }
        }

        this.data = parsed;
        console.log(`[STORAGE] ✓ Loaded data from ${this.dataFile}`);
        console.log(`[STORAGE]   - Users: ${parsed.users.length}`);
        console.log(`[STORAGE]   - Items: ${parsed.items.length}`);
        console.log(`[STORAGE]   - Preferences: ${parsed.userPreferences.length}`);
        console.log(`[STORAGE]   - Audit Logs: ${parsed.auditLogs.length}`);
        console.log(`[STORAGE]   - Accounts: ${parsed.accounts?.length || 0}`);
        console.log(`[STORAGE]   - Categories: ${parsed.categories?.length || 0}`);
        console.log(`[STORAGE]   - SubCategories: ${parsed.subCategories?.length || 0}`);
        console.log(`[STORAGE]   - Transactions: ${parsed.transactions?.length || 0}`);
        console.log(`[STORAGE]   - RecurringTransactions: ${parsed.recurringTransactions?.length || 0}`);
        console.log(`[STORAGE]   - Todos: ${parsed.todos?.length || 0}`);
        console.log(`[STORAGE]   - CalendarEvents: ${parsed.calendarEvents?.length || 0}`);
        console.log(`[STORAGE]   - GameSessions: ${parsed.gameSessions?.length || 0}`);
        console.log(`[STORAGE]   - ToolSettings: ${parsed.toolSettings?.length || 0}`);
        console.log(`[STORAGE]   - DashboardLayouts: ${parsed.dashboardLayouts?.length || 0}`);
        console.log(`[STORAGE]   - GameStats: ${parsed.gameStats?.length || 0}`);
        console.log(`[STORAGE]   - DailyGauntlets: ${parsed.dailyGauntlets?.length || 0}`);
        console.log(`[STORAGE]   - GameLogs: ${parsed.gameLogs?.length || 0}`);
        console.log(`[STORAGE]   - Movies: ${parsed.movies?.length || 0}`);
        console.log(`[STORAGE]   - FeaturePermissions: ${parsed.featurePermissions?.length || 0}`);
        
        // If we migrated, save the updated structure
        if (needsMigration) {
          await this.save();
          console.log(`[STORAGE] ✓ Migrated data structure to include new fields`);
        }
      } catch (err: any) {
        if (err.code !== "ENOENT") {
          console.error(`[STORAGE] Error loading data:`, err);
        }
        // File doesn't exist or is corrupted, start with empty data
        console.log(`[STORAGE] No existing data found, starting fresh in ${this.dataDir}`);
      }

      // Seed data if no users exist
      if (this.data.users.length === 0) {
        console.log(`[STORAGE] No users found, seeding initial data...`);
        await this.seedData();
        await this.save();
        console.log(`[STORAGE] ✓ Seed data initialization complete`);
      } else {
        // Perform integrity check on existing data
        await this.performIntegrityCheck();
        console.log(`[STORAGE] ✓ Integrity check completed`);
        // Seed movies for dev account if it exists (after initialization)
        await this.seedMoviesForDevAccount();
        // Seed default tool permissions for all existing users (non-destructive)
        await this.seedDefaultToolPermissionsForAllUsers();
        if (this.data.movies.length > 0 || this.data.featurePermissions.length > 0) {
          await this.save();
        }
      }
      
      console.log(`[STORAGE] ✓ Storage initialization complete`);

      // Set up periodic backups (every 6 hours)
      setInterval(async () => {
        try {
          await this.createBackup();
          console.log(`[STORAGE] Periodic backup created`);
        } catch (err) {
          console.error(`[STORAGE] Periodic backup failed:`, err);
        }
      }, 6 * 60 * 60 * 1000); // 6 hours
    } catch (err) {
      console.error(`[STORAGE] Initialization error:`, err);
      throw err;
    }
  }

  /**
   * Validates the data structure to ensure integrity.
   */
  private validateData(data: any): data is StorageData {
    if (!data || typeof data !== 'object') return false;
    if (!Array.isArray(data.users)) return false;
    if (!Array.isArray(data.items)) return false;
    if (!Array.isArray(data.userPreferences)) return false;
    if (!Array.isArray(data.auditLogs)) return false;
    if (typeof data.nextUserId !== 'number') return false;
    if (typeof data.nextItemId !== 'number') return false;
    if (typeof data.nextAuditLogId !== 'number') return false;
    return true;
  }

  /**
   * Creates a backup of the current data file.
   */
  private async createBackup(): Promise<void> {
    try {
      const backupFile = `${this.dataFile}.backup`;
      try {
        await fs.access(this.dataFile);
        await fs.copyFile(this.dataFile, backupFile);
      } catch (err: any) {
        // File doesn't exist yet, no backup needed
        if (err.code !== 'ENOENT') throw err;
      }
    } catch (err) {
      console.error(`[STORAGE] Error creating backup:`, err);
      // Don't throw - backup failure shouldn't prevent saves
    }
  }

  /**
   * Saves all data to disk with proper date serialization using atomic writes.
   * Uses write-then-rename pattern to prevent data corruption.
   */
  private async save(): Promise<void> {
    // Declare tempFile in outer scope so it's accessible in catch block
    let tempFile: string | null = null;
    
    try {
      // Create backup before saving
      await this.createBackup();

      // Serialize data with proper date handling
      const serializedData = {
        version: DATA_VERSION,
        ...this.data,
        users: this.data.users.map(u => ({
          ...u,
          createdAt: u.createdAt instanceof Date ? u.createdAt.toISOString() : u.createdAt,
        })),
        auditLogs: this.data.auditLogs.map(log => ({
          ...log,
          createdAt: log.createdAt instanceof Date ? log.createdAt.toISOString() : log.createdAt,
        })),
      };

      // Atomic write: write to temp file first, then rename
      // Use a unique temp file name to avoid conflicts with concurrent saves
      tempFile = `${this.dataFile}.tmp.${Date.now()}.${Math.random().toString(36).substring(7)}`;
      const jsonData = JSON.stringify(serializedData, null, 2);
      await fs.writeFile(tempFile, jsonData, "utf-8");
      
      // Rename is atomic on most filesystems
      // On Windows, retry if file is locked (EPERM or EBUSY)
      let retries = 3;
      let renameSuccess = false;
      while (retries > 0 && !renameSuccess) {
        try {
          if (tempFile) {
            await fs.rename(tempFile, this.dataFile);
            tempFile = null; // Successfully renamed, no cleanup needed
            renameSuccess = true;
            break; // Success
          }
        } catch (err: any) {
          if ((err.code === 'EPERM' || err.code === 'EBUSY') && retries > 1) {
            retries--;
            // Wait a bit before retrying (exponential backoff)
            await new Promise(resolve => setTimeout(resolve, 10 * (4 - retries)));
            continue;
          }
          // Clean up temp file on final failure or non-retryable error
          if (tempFile) {
            try {
              // Verify file exists before trying to unlink (handles Windows edge cases)
              await fs.access(tempFile);
              await fs.unlink(tempFile);
            } catch (cleanupErr: any) {
              // Ignore cleanup errors (file might not exist or be locked)
              // Log in development for debugging
              if (process.env.NODE_ENV !== 'production') {
                console.warn(`[STORAGE] Could not cleanup temp file ${tempFile}:`, cleanupErr.code);
              }
            }
            tempFile = null; // Mark as cleaned up (or attempted)
          }
          throw err; // Re-throw the rename error
        }
      }
      
      // If we exhausted retries without success, throw error
      if (!renameSuccess && tempFile) {
        throw new Error('Failed to rename temp file after retries');
      }
    } catch (err) {
      console.error(`[STORAGE] Error saving data:`, err);
      // Try to clean up temp file if it exists (using the actual temp file path)
      if (tempFile) {
        try {
          // Verify file exists before trying to unlink (handles Windows edge cases)
          await fs.access(tempFile);
          await fs.unlink(tempFile);
        } catch (cleanupErr: any) {
          // Ignore cleanup errors (file might not exist, be locked, or already deleted)
          // Log in development for debugging
          if (process.env.NODE_ENV !== 'production') {
            console.warn(`[STORAGE] Could not cleanup temp file ${tempFile}:`, cleanupErr.code);
          }
        }
      }
      throw err;
    }
  }

  /**
   * Force immediate save. All storage operations use this to ensure
   * data durability before returning to the caller.
   * Uses a queue-based mutex to prevent concurrent save operations.
   * 
   * This implementation uses a queue to serialize save operations,
   * ensuring only one save runs at a time and preventing race conditions.
   */
  private async forceSave(): Promise<void> {
    // Atomically check and assign to prevent TOCTOU race conditions
    // The check and assignment must happen synchronously without any await in between
    // If a save is already in progress, queue this request immediately
    if (this.savePromise) {
      return new Promise<void>((resolve, reject) => {
        this.saveQueue.push({ resolve, reject });
      });
    }
    
    // No save in progress - create promise and assign immediately in one atomic operation
    // We create the promise first (synchronously), then immediately assign it
    // This ensures no other call can slip between the check and assignment
    const currentSave = (async () => {
      let lastQueuedSave: Promise<void> | null = null;
      
      try {
        await this.save();
        
        // Process queued save requests one at a time
        // We process them directly by executing saves without recursion to avoid deadlock
        while (this.saveQueue.length > 0) {
          const next = this.saveQueue.shift();
          if (next) {
            // Execute the next save directly (without going through forceSave queue check)
            // We create the promise first, then atomically set it to prevent race conditions
            const nextSave = (async () => {
              try {
                await this.save();
              } catch (err) {
                console.error(`[STORAGE] Critical: Failed to save data`, err);
                throw err;
              }
            })();
            
            // Atomically set the new promise (overwrites currentSave or previous nextSave)
            // This prevents new forceSave() calls from queuing while we process the queue
            this.savePromise = nextSave;
            lastQueuedSave = nextSave;
            
            // Wait for the next save to complete, then resolve the queued request
            try {
              await nextSave;
              next.resolve();
            } catch (err) {
              next.reject(err);
              throw err; // Propagate error to stop processing queue
            }
          }
        }
      } catch (err) {
        console.error(`[STORAGE] Critical: Failed to save data`, err);
        
        // Reject all queued requests
        while (this.saveQueue.length > 0) {
          const next = this.saveQueue.shift();
          if (next) {
            next.reject(err);
          }
        }
        
        throw err; // Re-throw to ensure operations know save failed
      } finally {
        // Clear the promise when done
        // Always clear if savePromise matches currentSave (our save) or lastQueuedSave (if we processed queue)
        // This ensures the mutex is released even in error cases
        // Note: currentSave is defined in the outer scope and assigned synchronously before await
        if (this.savePromise === currentSave || (lastQueuedSave !== null && this.savePromise === lastQueuedSave)) {
          this.savePromise = null;
        }
        // If neither matches, it means a new forceSave() call has already started
        // This is safe - the new call will handle the queue
      }
    })();
    
    // CRITICAL: Assign immediately after creation, before any await
    // This must happen synchronously in the same tick as the check above
    // Since promise creation is synchronous (just creates the promise object),
    // and assignment is synchronous, this entire block is atomic
    this.savePromise = currentSave;
    
    // Now we can safely await - the mutex is already set
    await currentSave;
  }

  /**
   * Performs data integrity checks and cleanup.
   * Removes orphaned items, ensures referential integrity.
   */
  /**
   * Performs an integrity check on the storage data, removing orphaned records.
   * Removes items, accounts, categories, subcategories, transactions, preferences,
   * and audit logs that reference non-existent users or parent entities.
   * 
   * This is optimized to perform filtering in a single pass per data type,
   * building lookup sets first for efficient O(1) membership checks.
   * 
   * @throws Error if the integrity check fails or save operation fails
   */
  async performIntegrityCheck(): Promise<void> {
    try {
      // Build lookup sets once for efficient checks
      const userIds = new Set(this.data.users.map(u => u.id));
      
      // Track initial counts for reporting
      const initialCounts = {
        items: this.data.items.length,
        accounts: this.data.accounts.length,
        categories: this.data.categories.length,
        subCategories: this.data.subCategories.length,
        transactions: this.data.transactions.length,
        preferences: this.data.userPreferences.length,
        auditLogs: this.data.auditLogs.length,
      };

      // Remove items that reference non-existent users
      this.data.items = this.data.items.filter(item => userIds.has(item.userId));

      // Remove finance data that references non-existent users
      this.data.accounts = this.data.accounts.filter(account => userIds.has(account.userId));
      this.data.categories = this.data.categories.filter(category => userIds.has(category.userId));

      // Build category and account ID sets AFTER filtering by userId (more efficient)
      const categoryIds = new Set(this.data.categories.map(c => c.id));
      const accountIds = new Set(this.data.accounts.map(a => a.id));

      // Remove sub-categories that reference non-existent users OR non-existent categories (single pass)
      const subCategoryCountBefore = this.data.subCategories.length;
      this.data.subCategories = this.data.subCategories.filter(sub => 
        userIds.has(sub.userId) && categoryIds.has(sub.categoryId)
      );

      // Remove transactions that reference non-existent users OR non-existent accounts (single pass)
      const transactionCountBefore = this.data.transactions.length;
      this.data.transactions = this.data.transactions.filter(trans => 
        userIds.has(trans.userId) && accountIds.has(trans.accountId)
      );

      // Remove preferences that reference non-existent users
      this.data.userPreferences = this.data.userPreferences.filter(pref => userIds.has(pref.userId));

      // Remove audit logs that reference non-existent users (except system logs with userId 0)
      this.data.auditLogs = this.data.auditLogs.filter(log => log.userId === 0 || userIds.has(log.userId));

      // Calculate removed counts
      const removedItems = initialCounts.items - this.data.items.length;
      const removedAccounts = initialCounts.accounts - this.data.accounts.length;
      const removedCategories = initialCounts.categories - this.data.categories.length;
      const removedSubCategories = initialCounts.subCategories - this.data.subCategories.length;
      const removedTransactions = initialCounts.transactions - this.data.transactions.length;
      const removedInvalidSubCategories = subCategoryCountBefore - this.data.subCategories.length;
      const removedInvalidTransactions = transactionCountBefore - this.data.transactions.length;
      const removedPrefs = initialCounts.preferences - this.data.userPreferences.length;
      const removedLogs = initialCounts.auditLogs - this.data.auditLogs.length;

      // Only save if changes were made
      if (removedItems > 0 || removedPrefs > 0 || removedLogs > 0 || removedAccounts > 0 || removedCategories > 0 || removedSubCategories > 0 || removedTransactions > 0 || removedInvalidSubCategories > 0 || removedInvalidTransactions > 0) {
        console.log(`[STORAGE] Integrity check: Removed ${removedItems} orphaned items, ${removedPrefs} orphaned preferences, ${removedLogs} orphaned logs, ${removedAccounts} orphaned accounts, ${removedCategories} orphaned categories, ${removedSubCategories} orphaned sub-categories, ${removedTransactions} orphaned transactions, ${removedInvalidSubCategories} invalid sub-categories, ${removedInvalidTransactions} invalid transactions`);
        await this.forceSave();
      }
    } catch (err) {
      console.error(`[STORAGE] Error during integrity check:`, err);
    }
  }

  /**
   * Seeds initial data with sample inventory items.
   * Only runs if no users exist in the database.
   * Creates dev account and seeds inventory items.
   */
  private async seedData(): Promise<void> {
    try {
      // Create dev account
      const bcrypt = await getBcrypt();
      const hashedPassword = await bcrypt.hash("dev", 10);
      const devUser = await this.createUser({
        username: "dev",
        password: hashedPassword,
        role: "admin",
      });
      console.log(`[STORAGE] Created dev account with id ${devUser.id}`);

      // Seed inventory items for dev account
      if (inventoryItems.length > 0) {
        const now = new Date().toISOString();
        for (const item of inventoryItems) {
          const newItem: Item = {
            id: this.data.nextItemId++,
            userId: devUser.id,
            userAssignedId: item.userAssignedId,
            name: item.name,
            description: item.description ?? null,
            tags: item.tags || [],
            quantity: item.quantity || 0,
            condition: item.condition ?? null,
            location: item.location ?? null,
            imageUrl: item.imageUrl ?? null,
            replenishmentLink: item.replenishmentLink ?? null,
            acquiredAt: item.acquiredAt ?? null,
            disposedAt: item.disposedAt ?? null,
            createdAt: now,
            updatedAt: now,
          };
          this.data.items.push(newItem);
        }
        console.log(`[STORAGE] Seeded ${inventoryItems.length} inventory items for dev account`);
      }

      // Seed movies for dev account
      await this.seedMoviesForDevAccount();

      // Seed default tool permissions for dev account (all tools allowed)
      await this.seedDefaultToolPermissions(devUser.id);
    } catch (error) {
      console.error(`[STORAGE] Error seeding data:`, error);
    }
  }

  /**
   * Seeds movie data for the dev account if it exists.
   */
  private async seedMoviesForDevAccount(): Promise<void> {
    try {
      const devUser = this.data.users.find(u => u.username === "dev");
      if (!devUser) {
        return; // Dev account doesn't exist
      }

      // Check if movies already exist for dev account
      const existingMovies = this.data.movies.filter(m => m.userId === devUser.id);
      if (existingMovies.length > 0) {
        return; // Movies already seeded
      }

      // Load and seed movie data
      const movieData = await getMovieSeedData();
      if (movieData.length === 0) {
        console.log(`[STORAGE] No movie data found to seed`);
        return;
      }

      const now = new Date().toISOString();
      for (const movie of movieData) {
        const newMovie: Movie = {
          id: this.data.nextMovieId++,
          userId: devUser.id,
          name: movie.name,
          type: movie.type,
          ranking: movie.ranking ?? null,
          date: movie.date ?? null,
          genre: movie.genre ?? null,
          comment: movie.comment ?? null,
          createdAt: now,
          updatedAt: now,
        };
        this.data.movies.push(newMovie);
      }

      await this.forceSave();
      console.log(`[STORAGE] ✓ Seeded ${movieData.length} movies for dev account`);
    } catch (error) {
      console.error(`[STORAGE] Error seeding movies for dev account:`, error);
    }
  }

  // ==================== Permission helpers ====================

  async getUserPermissions(userId: number): Promise<FeaturePermission[]> {
    await this.ensureInitialized();
    return this.data.featurePermissions.filter(p => p.userId === userId);
  }

  async hasPermission(userId: number, feature: FeaturePermissionType): Promise<boolean> {
    await this.ensureInitialized();
    const perm = this.data.featurePermissions.find(p => p.userId === userId && p.feature === feature);

    // Tools are default-allowed if no explicit permission exists.
    if (feature.startsWith("tool:")) {
      if (!perm) return true;
      return perm.granted;
    }

    // UI styles / features require explicit grant.
    return !!perm && perm.granted;
  }

  async grantPermission(userId: number, feature: FeaturePermissionType, grantedBy: number): Promise<FeaturePermission> {
    await this.ensureInitialized();
    const now = new Date().toISOString();
    const existingIndex = this.data.featurePermissions.findIndex(
      p => p.userId === userId && p.feature === feature
    );

    if (existingIndex !== -1) {
      const existing = this.data.featurePermissions[existingIndex];
      const updated: FeaturePermission = {
        ...existing,
        granted: true,
        grantedBy,
        grantedAt: now,
        updatedAt: now,
      };
      this.data.featurePermissions[existingIndex] = updated;
      await this.forceSave();
      return updated;
    }

    const perm: FeaturePermission = {
      id: this.data.nextFeaturePermissionId++,
      userId,
      feature,
      granted: true,
      grantedBy,
      grantedAt: now,
      createdAt: now,
      updatedAt: now,
    };
    this.data.featurePermissions.push(perm);
    await this.forceSave();
    return perm;
  }

  async revokePermission(userId: number, feature: FeaturePermissionType): Promise<void> {
    await this.ensureInitialized();
    const idx = this.data.featurePermissions.findIndex(
      p => p.userId === userId && p.feature === feature
    );
    if (idx === -1) return;

    // For tools, we keep a record with granted=false so we know it was explicitly revoked.
    const perm = this.data.featurePermissions[idx];
    const now = new Date().toISOString();
    this.data.featurePermissions[idx] = {
      ...perm,
      granted: false,
      updatedAt: now,
    };
    await this.forceSave();
  }

  async updateUserPermissions(
    userId: number,
    updates: UpdateUserPermissionsRequest,
    grantedBy: number
  ): Promise<FeaturePermission[]> {
    await this.ensureInitialized();
    const now = new Date().toISOString();
    const current = this.data.featurePermissions.filter(p => p.userId === userId);
    const byFeature = new Map<FeaturePermissionType, FeaturePermission>();
    for (const perm of current) {
      byFeature.set(perm.feature, perm);
    }

    const result: FeaturePermission[] = [];

    (Object.entries(updates.permissions) as [FeaturePermissionType, boolean][]).forEach(
      ([feature, shouldGrant]) => {
        const existing = byFeature.get(feature);
        if (existing) {
          if (existing.granted === shouldGrant) {
            result.push(existing);
            return;
          }
          const updated: FeaturePermission = {
            ...existing,
            granted: shouldGrant,
            grantedBy: shouldGrant ? grantedBy : existing.grantedBy,
            grantedAt: shouldGrant ? now : existing.grantedAt,
            updatedAt: now,
          };
          const idx = this.data.featurePermissions.findIndex(p => p.id === existing.id);
          if (idx !== -1) {
            this.data.featurePermissions[idx] = updated;
          }
          result.push(updated);
        } else {
          // No existing permission
          const perm: FeaturePermission = {
            id: this.data.nextFeaturePermissionId++,
            userId,
            feature,
            granted: shouldGrant,
            grantedBy: grantedBy,
            grantedAt: now,
            createdAt: now,
            updatedAt: now,
          };
          this.data.featurePermissions.push(perm);
          result.push(perm);
        }
      }
    );

    await this.forceSave();
    return result;
  }

  /**
   * Seed default tool permissions (all tools) for a specific user.
   * This is safe to call multiple times; it will not create duplicates.
   */
  private async seedDefaultToolPermissions(userId: number): Promise<void> {
    const existing = this.data.featurePermissions.filter(p => p.userId === userId && p.feature.startsWith("tool:"));
    if (existing.length > 0) {
      return;
    }

    const now = new Date().toISOString();
    const toolFeatures = featurePermissionTypes.filter(f => f.startsWith("tool:"));
    for (const feature of toolFeatures) {
      const perm: FeaturePermission = {
        id: this.data.nextFeaturePermissionId++,
        userId,
        feature,
        granted: true,
        grantedBy: userId, // seeded by system; using userId as placeholder
        grantedAt: now,
        createdAt: now,
        updatedAt: now,
      };
      this.data.featurePermissions.push(perm);
    }
  }

  /**
   * Seed default tool permissions for all existing users (idempotent).
   */
  private async seedDefaultToolPermissionsForAllUsers(): Promise<void> {
    const users = this.data.users;
    if (!users || users.length === 0) return;

    for (const user of users) {
      await this.seedDefaultToolPermissions(user.id);
    }
  }

  // ==================== User Operations ====================

  async getUserByUsername(username: string): Promise<User | undefined> {
    return this.data.users.find(u => u.username === username);
  }

  async getUserById(id: number): Promise<User | undefined> {
    return this.data.users.find(u => u.id === id);
  }

  async getUserByGoogleId(googleId: string): Promise<User | undefined> {
    return this.data.users.find(u => u.googleId === googleId);
  }

  async getAllUsers(): Promise<User[]> {
    return [...this.data.users];
  }

  /**
   * Initializes default categories and subcategories for a new user.
   * This provides a starting set of common budget categories in the user's preferred language.
   */
  private initializeDefaultCategories(userId: number, language: "en" | "de" | "es" = "en"): void {
    const now = new Date().toISOString();
    
    // Define default categories with their subcategories for each language
    const defaultCategoriesByLang: Record<"en" | "de" | "es", Array<{ name: string; subCategories: string[] }>> = {
      en: [
        {
          name: "Food & Dining",
          subCategories: ["Groceries", "Restaurants", "Coffee & Snacks", "Fast Food"]
        },
        {
          name: "Transportation",
          subCategories: ["Gas/Fuel", "Public Transit", "Parking", "Car Maintenance"]
        },
        {
          name: "Housing",
          subCategories: ["Rent/Mortgage", "Utilities", "Home Maintenance", "Insurance"]
        },
        {
          name: "Entertainment",
          subCategories: ["Movies & TV", "Music", "Games", "Events"]
        },
        {
          name: "Shopping",
          subCategories: ["Clothing", "Electronics", "Home & Garden", "Other"]
        },
        {
          name: "Healthcare",
          subCategories: ["Doctor Visits", "Pharmacy", "Insurance", "Fitness"]
        },
        {
          name: "Income",
          subCategories: ["Salary", "Freelance", "Investments", "Other"]
        },
        {
          name: "Other",
          subCategories: []
        }
      ],
      de: [
        {
          name: "Essen & Gastronomie",
          subCategories: ["Lebensmittel", "Restaurants", "Kaffee & Snacks", "Fast Food"]
        },
        {
          name: "Transport",
          subCategories: ["Treibstoff", "Öffentliche Verkehrsmittel", "Parken", "Fahrzeugwartung"]
        },
        {
          name: "Wohnen",
          subCategories: ["Miete/Hypothek", "Nebenkosten", "Hauswartung", "Versicherung"]
        },
        {
          name: "Unterhaltung",
          subCategories: ["Filme & TV", "Musik", "Spiele", "Veranstaltungen"]
        },
        {
          name: "Einkaufen",
          subCategories: ["Kleidung", "Elektronik", "Haus & Garten", "Sonstiges"]
        },
        {
          name: "Gesundheit",
          subCategories: ["Arztbesuche", "Apotheke", "Versicherung", "Fitness"]
        },
        {
          name: "Einkommen",
          subCategories: ["Gehalt", "Freelance", "Investitionen", "Sonstiges"]
        },
        {
          name: "Sonstiges",
          subCategories: []
        }
      ],
      es: [
        {
          name: "Comida y Restaurantes",
          subCategories: ["Comestibles", "Restaurantes", "Café y Aperitivos", "Comida Rápida"]
        },
        {
          name: "Transporte",
          subCategories: ["Combustible", "Transporte Público", "Estacionamiento", "Mantenimiento del Coche"]
        },
        {
          name: "Vivienda",
          subCategories: ["Alquiler/Hipoteca", "Servicios", "Mantenimiento del Hogar", "Seguro"]
        },
        {
          name: "Entretenimiento",
          subCategories: ["Películas y TV", "Música", "Juegos", "Eventos"]
        },
        {
          name: "Compras",
          subCategories: ["Ropa", "Electrónicos", "Hogar y Jardín", "Otros"]
        },
        {
          name: "Salud",
          subCategories: ["Visitas al Médico", "Farmacia", "Seguro", "Fitness"]
        },
        {
          name: "Ingresos",
          subCategories: ["Salario", "Freelance", "Inversiones", "Otros"]
        },
        {
          name: "Otros",
          subCategories: []
        }
      ]
    };

    const defaultCategories = defaultCategoriesByLang[language] || defaultCategoriesByLang.en;

    // Create categories and their subcategories
    for (const categoryData of defaultCategories) {
      // Determine category type: 'Income' category should be type 'income', others are 'expense'
      const categoryType: 'income' | 'expense' = categoryData.name.toLowerCase().includes('income') || 
                                                   categoryData.name.toLowerCase().includes('einkommen') ||
                                                   categoryData.name.toLowerCase().includes('ingresos') 
                                                   ? 'income' : 'expense';
      
      const category: Category = {
        id: this.data.nextCategoryId++,
        userId,
        name: categoryData.name,
        type: categoryType,
        createdAt: now,
      };
      this.data.categories.push(category);

      // Create subcategories for this category
      for (const subCategoryName of categoryData.subCategories) {
        const subCategory: SubCategory = {
          id: this.data.nextSubCategoryId++,
          userId,
          categoryId: category.id,
          name: subCategoryName,
          createdAt: now,
        };
        this.data.subCategories.push(subCategory);
      }
    }
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    // Hash password before storing
    const bcrypt = await getBcrypt();
    const hashedPassword = await bcrypt.hash(insertUser.password, 10);
    
    const user: User = {
      id: this.data.nextUserId++,
      username: insertUser.username,
      password: hashedPassword,
      role: insertUser.role || "user",
      createdAt: new Date(),
    };
    this.data.users.push(user);
    
    // Get user's language preference or default to 'en'
    const prefs = await this.getUserPreferences(user.id);
    const language = (prefs?.language || "en") as "en" | "de" | "es";
    
    // Initialize default categories and subcategories for the new user in their preferred language
    this.initializeDefaultCategories(user.id, language);
    
    await this.forceSave();
    return user;
  }

  async createGoogleUser(googleId: string, email: string, name: string): Promise<User> {
    const user: User = {
      id: this.data.nextUserId++,
      username: name || email.split('@')[0],
      password: '',
      googleId,
      email,
      role: "user",
      createdAt: new Date(),
    };
    this.data.users.push(user);
    
    // Get user's language preference or default to 'en'
    const prefs = await this.getUserPreferences(user.id);
    const language = (prefs?.language || "en") as "en" | "de" | "es";
    
    // Initialize default categories and subcategories for the new user in their preferred language
    this.initializeDefaultCategories(user.id, language);
    
    await this.forceSave();
    return user;
  }

  async updateGoogleUserInfo(userId: number, email: string, name: string): Promise<User> {
    const user = this.data.users.find(u => u.id === userId);
    if (!user) {
      throw new Error("User not found");
    }
    // Update email and username if they've changed
    if (email && email !== user.email) {
      user.email = email;
    }
    const newUsername = name || email.split('@')[0];
    if (newUsername && newUsername !== user.username) {
      user.username = newUsername;
    }
    await this.forceSave();
    return user;
  }

  async updateUserRole(userId: number, role: "admin" | "user" | "tester"): Promise<User> {
    const user = this.data.users.find(u => u.id === userId);
    if (!user) {
      throw new Error("User not found");
    }
    user.role = role;
    await this.forceSave();
    return user;
  }

  async updateUserPassword(userId: number, hashedPassword: string): Promise<User> {
    const user = this.data.users.find(u => u.id === userId);
    if (!user) {
      throw new Error("User not found");
    }
    user.password = hashedPassword;
    await this.forceSave();
    return user;
  }

  // ==================== User Preferences ====================

  async getUserPreferences(userId: number): Promise<UserPreferences | undefined> {
    return this.data.userPreferences.find(p => p.userId === userId);
  }

  async saveUserPreferences(prefs: UserPreferences): Promise<UserPreferences> {
    const index = this.data.userPreferences.findIndex(p => p.userId === prefs.userId);
    if (index >= 0) {
      this.data.userPreferences[index] = prefs;
    } else {
      this.data.userPreferences.push(prefs);
    }
    await this.forceSave();
    return prefs;
  }

  // ==================== Tool Settings Operations ====================

  async getToolSettings(userId: number, toolId: string): Promise<ToolSettings | undefined> {
    return this.data.toolSettings.find(ts => ts.userId === userId && ts.toolId === toolId);
  }

  async getAllToolSettings(userId: number): Promise<ToolSettings[]> {
    return this.data.toolSettings.filter(ts => ts.userId === userId);
  }

  async createToolSettings(userId: number, settings: CreateToolSettingsRequest): Promise<ToolSettings> {
    const existing = await this.getToolSettings(userId, settings.toolId);
    if (existing) {
      throw new Error(`Tool settings for ${settings.toolId} already exist for user ${userId}`);
    }

    const now = new Date();
    const toolSettings: ToolSettings = {
      id: this.data.nextToolSettingsId++,
      userId,
      toolId: settings.toolId,
      settings: settings.settings,
      updatedAt: now,
    };

    this.data.toolSettings.push(toolSettings);
    await this.forceSave();
    return toolSettings;
  }

  async updateToolSettings(userId: number, toolId: string, updates: UpdateToolSettingsRequest): Promise<ToolSettings> {
    const index = this.data.toolSettings.findIndex(ts => ts.userId === userId && ts.toolId === toolId);
    if (index < 0) {
      // Create if doesn't exist
      return this.createToolSettings(userId, { toolId, settings: updates.settings || {} });
    }

    const existing = this.data.toolSettings[index];
    const updated: ToolSettings = {
      ...existing,
      settings: updates.settings || existing.settings,
      updatedAt: new Date(),
    };

    this.data.toolSettings[index] = updated;
    await this.forceSave();
    return updated;
  }

  // ==================== Dashboard Layout Operations ====================

  async getDashboardLayout(id: number): Promise<DashboardLayout | undefined> {
    return this.data.dashboardLayouts.find(layout => layout.id === id);
  }

  async getUserDashboardLayouts(userId: number): Promise<DashboardLayout[]> {
    return this.data.dashboardLayouts
      .filter(layout => layout.userId === userId)
      .sort((a, b) => {
        // Default layout first, then by updated date
        if (a.isDefault && !b.isDefault) return -1;
        if (!a.isDefault && b.isDefault) return 1;
        return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
      });
  }

  async getDefaultDashboardLayout(userId: number): Promise<DashboardLayout | undefined> {
    return this.data.dashboardLayouts.find(layout => layout.userId === userId && layout.isDefault);
  }

  async createDashboardLayout(userId: number, layout: CreateDashboardLayoutRequest): Promise<DashboardLayout> {
    // If this is set as default, unset other defaults for this user
    if (layout.isDefault) {
      this.data.dashboardLayouts.forEach(l => {
        if (l.userId === userId && l.isDefault) {
          l.isDefault = false;
        }
      });
    }

    const now = new Date();
    const dashboardLayout: DashboardLayout = {
      id: this.data.nextDashboardLayoutId++,
      userId,
      name: layout.name,
      widgets: layout.widgets,
      columns: layout.columns || 12,
      isDefault: layout.isDefault || false,
      createdAt: now,
      updatedAt: now,
    };

    this.data.dashboardLayouts.push(dashboardLayout);
    await this.forceSave();
    return dashboardLayout;
  }

  async updateDashboardLayout(id: number, layout: UpdateDashboardLayoutRequest): Promise<DashboardLayout> {
    const index = this.data.dashboardLayouts.findIndex(l => l.id === id);
    if (index < 0) {
      throw new Error(`Dashboard layout ${id} not found`);
    }

    const existing = this.data.dashboardLayouts[index];

    // If setting as default, unset other defaults for this user
    if (layout.isDefault && !existing.isDefault) {
      this.data.dashboardLayouts.forEach(l => {
        if (l.userId === existing.userId && l.id !== id && l.isDefault) {
          l.isDefault = false;
        }
      });
    }

    const updated: DashboardLayout = {
      ...existing,
      name: layout.name ?? existing.name,
      widgets: layout.widgets ?? existing.widgets,
      columns: layout.columns ?? existing.columns,
      isDefault: layout.isDefault ?? existing.isDefault,
      updatedAt: new Date(),
    };

    this.data.dashboardLayouts[index] = updated;
    await this.forceSave();
    return updated;
  }

  async deleteDashboardLayout(id: number): Promise<void> {
    const index = this.data.dashboardLayouts.findIndex(l => l.id === id);
    if (index < 0) {
      throw new Error(`Dashboard layout ${id} not found`);
    }

    this.data.dashboardLayouts.splice(index, 1);
    await this.forceSave();
  }

  async setDefaultDashboardLayout(userId: number, layoutId: number): Promise<void> {
    // Unset all defaults for this user
    this.data.dashboardLayouts.forEach(layout => {
      if (layout.userId === userId) {
        layout.isDefault = layout.id === layoutId;
      }
    });
    await this.forceSave();
  }

  // ==================== Item Operations ====================

  async getItems(userId: number, search?: string): Promise<Item[]> {
    let result = this.data.items.filter(item => item.userId === userId);
    
    if (search) {
      const searchLower = search.toLowerCase();
      result = result.filter(item => 
        item.name.toLowerCase().includes(searchLower) ||
        item.userAssignedId.toLowerCase().includes(searchLower) ||
        (item.description?.toLowerCase().includes(searchLower) ?? false) ||
        item.tags.some(tag => tag.toLowerCase().includes(searchLower))
      );
    }
    
    return result.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  async getItem(id: number): Promise<Item | undefined> {
    return this.data.items.find(item => item.id === id);
  }

  async createItem(userId: number, insertItem: CreateItemRequest): Promise<Item> {
    const now = new Date().toISOString();
    const item: Item = {
      id: this.data.nextItemId++,
      userId,
      userAssignedId: insertItem.userAssignedId,
      name: insertItem.name,
      description: insertItem.description ?? null,
      tags: insertItem.tags ?? [],
      quantity: insertItem.quantity ?? 0,
      condition: insertItem.condition ?? null,
      location: insertItem.location ?? null,
      imageUrl: insertItem.imageUrl ?? null,
      replenishmentLink: insertItem.replenishmentLink ?? null,
      acquiredAt: insertItem.acquiredAt ?? null,
      disposedAt: insertItem.disposedAt ?? null,
      createdAt: now,
      updatedAt: now,
    };
    this.data.items.push(item);
    await this.forceSave();
    return item;
  }

  async updateItem(id: number, updates: UpdateItemRequest): Promise<Item> {
    const index = this.data.items.findIndex(item => item.id === id);
    if (index === -1) {
      throw new Error(`Item with id ${id} not found`);
    }
    
    const existing = this.data.items[index];
    const updated: Item = {
      ...existing,
      ...updates,
      id,
      userId: existing.userId,
      createdAt: existing.createdAt,
      updatedAt: new Date().toISOString(),
    };
    this.data.items[index] = updated;
    await this.forceSave();
    return updated;
  }

  async deleteItem(id: number): Promise<void> {
    const index = this.data.items.findIndex(item => item.id === id);
    if (index === -1) {
      throw new Error(`Item with id ${id} not found`);
    }
    this.data.items.splice(index, 1);
    await this.forceSave();
  }

  // ==================== Audit Log Operations ====================

  async createAuditLog(log: Omit<AuditLog, "id" | "createdAt">): Promise<AuditLog> {
    const auditLog: AuditLog = {
      id: this.data.nextAuditLogId++,
      ...log,
      createdAt: new Date(),
    };
    this.data.auditLogs.push(auditLog);
    await this.forceSave();
    return auditLog;
  }

  async getAuditLogs(filters?: { userId?: number; action?: string; limit?: number }): Promise<AuditLog[]> {
    let logs = [...this.data.auditLogs];
    
    if (filters?.userId) {
      logs = logs.filter(log => log.userId === filters.userId);
    }
    
    if (filters?.action) {
      logs = logs.filter(log => log.action === filters.action);
    }
    
    // Sort by most recent first
    logs.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
    
    if (filters?.limit) {
      logs = logs.slice(0, filters.limit);
    }
    
    return logs;
  }

  // ==================== Finance Operations ====================

  async getAccounts(userId: number): Promise<Account[]> {
    return this.data.accounts.filter(account => account.userId === userId);
  }

  async getAccount(id: number): Promise<Account | undefined> {
    return this.data.accounts.find(account => account.id === id);
  }

  async createAccount(userId: number, account: CreateAccountRequest): Promise<Account> {
    const now = new Date().toISOString();
    const newAccount: Account = {
      id: this.data.nextAccountId++,
      userId,
      name: account.name,
      balance: account.balance,
      createdAt: now,
      updatedAt: now,
    };
    this.data.accounts.push(newAccount);
    await this.forceSave();
    return newAccount;
  }

  async updateAccount(id: number, updates: UpdateAccountRequest): Promise<Account> {
    const index = this.data.accounts.findIndex(account => account.id === id);
    if (index === -1) {
      throw new Error(`Account with id ${id} not found`);
    }
    
    const existing = this.data.accounts[index];
    const updated: Account = {
      ...existing,
      ...updates,
      id,
      userId: existing.userId,
      createdAt: existing.createdAt,
      updatedAt: new Date().toISOString(),
    };
    this.data.accounts[index] = updated;
    await this.forceSave();
    return updated;
  }

  async deleteAccount(id: number): Promise<void> {
    const index = this.data.accounts.findIndex(account => account.id === id);
    if (index === -1) {
      throw new Error(`Account with id ${id} not found`);
    }
    
    // Delete all transactions associated with this account
    this.data.transactions = this.data.transactions.filter(trans => trans.accountId !== id);
    this.data.accounts.splice(index, 1);
    await this.forceSave();
  }

  async getCategory(id: number): Promise<Category | undefined> {
    return this.data.categories.find(category => category.id === id);
  }

  /**
   * Gets categories for a user, initializing default categories if none exist.
   * Uses a lock mechanism to prevent race conditions where multiple concurrent
   * calls could all attempt to initialize default categories for the same user.
   * 
   * The method uses a double-check and triple-check pattern to ensure categories
   * are only initialized once, even under concurrent access:
   * 1. First check: return if categories already exist
   * 2. Second check: wait if another call is initializing, then re-check
   * 3. Third check: double-check before claiming the lock
   * 
   * @param userId - The user ID to get categories for
   * @returns Array of categories for the user (includes default categories if newly created)
   */
  async getCategories(userId: number): Promise<Category[]> {
    // First check: do categories already exist?
    let categories = this.data.categories.filter(category => category.userId === userId);
    if (categories.length > 0) {
      return categories;
    }
    
    // Second check: is another call already initializing for this user?
    // If yes, wait for it to complete and then return the categories
    if (this.initializingCategories.has(userId)) {
      // Another call is initializing - wait for it to complete
      while (this.initializingCategories.has(userId)) {
        await new Promise(resolve => setTimeout(resolve, 10)); // Wait 10ms
        categories = this.data.categories.filter(category => category.userId === userId);
        if (categories.length > 0) {
          // Categories were initialized by the other call
          return categories;
        }
      }
      // If we exit the loop but still have no categories, fall through to initialize
      categories = this.data.categories.filter(category => category.userId === userId);
      if (categories.length > 0) {
        return categories;
      }
    }
    
    // At this point: no categories exist, and we've waited for any concurrent initialization to complete
    // Now try to claim the initialization lock atomically
    // Since JavaScript is single-threaded, the check and add within this synchronous block are atomic
    if (!this.initializingCategories.has(userId)) {
      // Re-check categories one more time before claiming the lock (double-check pattern)
      // Another call might have just finished initializing while we waited
      categories = this.data.categories.filter(category => category.userId === userId);
      if (categories.length > 0) {
        return categories;
      }
      
      // Atomically claim the initialization lock BEFORE any async operations
      // This prevents TOCTOU race conditions where concurrent calls both see zero categories
      this.initializingCategories.add(userId);
      
      try {
        // Final triple-check after acquiring lock
        // Categories might have been created between the check above and lock acquisition
        categories = this.data.categories.filter(category => category.userId === userId);
        if (categories.length > 0) {
          // Categories were created by another call while we waited - return them
          return categories;
        }
        
        // Still no categories - initialize them
        // Get user's language preference or default to 'en'
        const prefs = await this.getUserPreferences(userId);
        const language = (prefs?.language || "en") as "en" | "de" | "es";
        
        this.initializeDefaultCategories(userId, language);
        await this.forceSave();
        
        // Return the newly created categories
        return this.data.categories.filter(category => category.userId === userId);
      } finally {
        // Always remove from the set, even if an error occurred
        this.initializingCategories.delete(userId);
      }
    } else {
      // Edge case: another call started initializing between our wait and this check
      // Wait for it to complete (should be very rare)
      while (this.initializingCategories.has(userId)) {
        await new Promise(resolve => setTimeout(resolve, 10));
        categories = this.data.categories.filter(category => category.userId === userId);
        if (categories.length > 0) {
          return categories;
        }
      }
    }
    
    // Final fallback: return categories (should exist by now after initialization)
    categories = this.data.categories.filter(category => category.userId === userId);
    return categories;
  }

  async createCategory(userId: number, category: CreateCategoryRequest): Promise<Category> {
    const now = new Date().toISOString();
    const newCategory: Category = {
      id: this.data.nextCategoryId++,
      userId,
      name: category.name,
      type: category.type || 'expense', // Default to 'expense' if not specified
      createdAt: now,
    };
    this.data.categories.push(newCategory);
    await this.forceSave();
    return newCategory;
  }

  async deleteCategory(id: number): Promise<void> {
    const index = this.data.categories.findIndex(category => category.id === id);
    if (index === -1) {
      throw new Error(`Category with id ${id} not found`);
    }
    
    // Delete all sub-categories associated with this category
    this.data.subCategories = this.data.subCategories.filter(sub => sub.categoryId !== id);
    // Remove category references from transactions
    this.data.transactions.forEach(trans => {
      if (trans.categoryId === id) {
        trans.categoryId = null;
        trans.subCategoryId = null;
      }
    });
    this.data.categories.splice(index, 1);
    await this.forceSave();
  }

  async getSubCategories(userId: number, categoryId?: number): Promise<SubCategory[]> {
    let subCategories = this.data.subCategories.filter(sub => sub.userId === userId);
    if (categoryId !== undefined) {
      subCategories = subCategories.filter(sub => sub.categoryId === categoryId);
    }
    return subCategories;
  }

  async createSubCategory(userId: number, subCategory: CreateSubCategoryRequest): Promise<SubCategory> {
    const now = new Date().toISOString();
    const newSubCategory: SubCategory = {
      id: this.data.nextSubCategoryId++,
      userId,
      categoryId: subCategory.categoryId,
      name: subCategory.name,
      createdAt: now,
    };
    this.data.subCategories.push(newSubCategory);
    await this.forceSave();
    return newSubCategory;
  }

  async deleteSubCategory(id: number): Promise<void> {
    const index = this.data.subCategories.findIndex(sub => sub.id === id);
    if (index === -1) {
      throw new Error(`SubCategory with id ${id} not found`);
    }
    
    // Remove sub-category references from transactions
    this.data.transactions.forEach(trans => {
      if (trans.subCategoryId === id) {
        trans.subCategoryId = null;
      }
    });
    this.data.subCategories.splice(index, 1);
    await this.forceSave();
  }

  async getTransactions(userId: number, filters?: { accountId?: number; categoryId?: number; startDate?: string; endDate?: string }): Promise<Transaction[]> {
    let transactions = this.data.transactions.filter(trans => trans.userId === userId);
    
    // Ensure backward compatibility: add tags field if missing
    transactions = transactions.map(trans => ({
      ...trans,
      tags: trans.tags || [],
    }));
    
    if (filters?.accountId) {
      transactions = transactions.filter(trans => trans.accountId === filters.accountId);
    }
    
    if (filters?.categoryId) {
      transactions = transactions.filter(trans => trans.categoryId === filters.categoryId);
    }
    
    if (filters?.startDate) {
      transactions = transactions.filter(trans => trans.date >= filters.startDate!);
    }
    
    if (filters?.endDate) {
      transactions = transactions.filter(trans => trans.date <= filters.endDate!);
    }
    
    // Sort by date descending (most recent first)
    transactions.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    
    return transactions;
  }

  async getTransaction(id: number): Promise<Transaction | undefined> {
    const transaction = this.data.transactions.find(trans => trans.id === id);
    // Ensure backward compatibility: add tags field if missing
    return transaction ? { ...transaction, tags: transaction.tags || [] } : undefined;
  }

  async createTransaction(userId: number, transaction: CreateTransactionRequest): Promise<Transaction> {
    const now = new Date().toISOString();
    
    // Validate account
    const account = await this.getAccount(transaction.accountId);
    if (!account) {
      throw new Error(`Account with id ${transaction.accountId} not found`);
    }
    
    if (account.userId !== userId) {
      throw new Error("Account does not belong to user");
    }
    
    // Validate category if provided
    if (transaction.categoryId !== null && transaction.categoryId !== undefined) {
      const categories = await this.getCategories(userId);
      const category = categories.find(c => c.id === transaction.categoryId);
      if (!category) {
        throw new Error("Category not found or does not belong to user");
      }
    }
    
    // Determine the final categoryId (may be auto-set from subcategory)
    let finalCategoryId = transaction.categoryId ?? null;
    
    // Validate subcategory if provided
    if (transaction.subCategoryId !== null && transaction.subCategoryId !== undefined) {
      const subCategories = await this.getSubCategories(userId);
      const subCategory = subCategories.find(s => s.id === transaction.subCategoryId);
      if (!subCategory) {
        throw new Error("Sub-category not found or does not belong to user");
      }
      
      // Ensure subcategory belongs to the specified category
      if (finalCategoryId !== null && finalCategoryId !== undefined) {
        if (subCategory.categoryId !== finalCategoryId) {
          throw new Error("Sub-category does not belong to the specified category");
        }
      } else {
        // If categoryId is not provided but subCategoryId is, use the subcategory's category
        finalCategoryId = subCategory.categoryId;
      }
    }
    
    const newTransaction: Transaction = {
      id: this.data.nextTransactionId++,
      userId,
      accountId: transaction.accountId,
      amount: transaction.amount,
      description: transaction.description,
      categoryId: finalCategoryId,
      subCategoryId: transaction.subCategoryId ?? null,
      tags: transaction.tags ?? [],
      date: transaction.date,
      createdAt: now,
      updatedAt: now,
    };
    
    this.data.transactions.push(newTransaction);
    
    // Update account balance
    account.balance += transaction.amount;
    account.updatedAt = now;
    
    await this.forceSave();
    return newTransaction;
  }

  async updateTransaction(id: number, updates: UpdateTransactionRequest): Promise<Transaction> {
    const index = this.data.transactions.findIndex(trans => trans.id === id);
    if (index === -1) {
      throw new Error(`Transaction with id ${id} not found`);
    }
    
    const existing = this.data.transactions[index];
    const oldAmount = existing.amount;
    const oldAccountId = existing.accountId;
    
    // If amount or account changed, update account balances
    if (updates.amount !== undefined || updates.accountId !== undefined) {
      const oldAccount = await this.getAccount(oldAccountId);
      if (oldAccount) {
        oldAccount.balance -= oldAmount;
        oldAccount.updatedAt = new Date().toISOString();
      }
      
      const newAccountId = updates.accountId ?? oldAccountId;
      const newAmount = updates.amount ?? oldAmount;
      const newAccount = await this.getAccount(newAccountId);
      if (!newAccount) {
        throw new Error(`Account with id ${newAccountId} not found`);
      }
      
      // Ensure the new account belongs to the same user as the transaction
      if (newAccount.userId !== existing.userId) {
        throw new Error("Account does not belong to user");
      }
      
      newAccount.balance += newAmount;
      newAccount.updatedAt = new Date().toISOString();
    }
    
    // Build computed updates without mutating the input parameter
    // This ensures audit logs reflect what the user actually sent, not computed values
    const computedUpdates: Partial<UpdateTransactionRequest> = {};
    
    // Validate category if being updated
    if (updates.categoryId !== undefined) {
      if (updates.categoryId !== null) {
        const categories = await this.getCategories(existing.userId);
        const category = categories.find(c => c.id === updates.categoryId);
        if (!category) {
          throw new Error("Category not found or does not belong to user");
        }
      }
      
      // If category is being set to null, clear subcategory too
      if (updates.categoryId === null) {
        computedUpdates.subCategoryId = null;
      } else {
        // If category is being changed and subCategoryId is not being updated,
        // validate that the existing subcategory (if any) still belongs to the new category
        if (updates.subCategoryId === undefined && existing.subCategoryId !== null) {
          const subCategories = await this.getSubCategories(existing.userId);
          const existingSubCategory = subCategories.find(s => s.id === existing.subCategoryId);
          if (existingSubCategory) {
            // If the existing subcategory doesn't belong to the new category, clear it
            if (existingSubCategory.categoryId !== updates.categoryId) {
              computedUpdates.subCategoryId = null;
            }
          }
        }
      }
    }
    
    // Validate subcategory if being updated
    if (updates.subCategoryId !== undefined && updates.subCategoryId !== null) {
      const subCategories = await this.getSubCategories(existing.userId);
      const subCategory = subCategories.find(s => s.id === updates.subCategoryId);
      if (!subCategory) {
        throw new Error("Sub-category not found or does not belong to user");
      }
      
      // Ensure subcategory belongs to the specified category
      const categoryId = updates.categoryId ?? existing.categoryId;
      if (categoryId !== null && categoryId !== undefined) {
        if (subCategory.categoryId !== categoryId) {
          throw new Error("Sub-category does not belong to the specified category");
        }
      } else {
        // If categoryId is not provided but subCategoryId is, use the subcategory's category
        computedUpdates.categoryId = subCategory.categoryId;
      }
    }
    
    const updated: Transaction = {
      ...existing,
      ...updates,
      ...computedUpdates,
      id,
      userId: existing.userId,
      createdAt: existing.createdAt,
      updatedAt: new Date().toISOString(),
    };
    
    this.data.transactions[index] = updated;
    await this.forceSave();
    return updated;
  }

  async deleteTransaction(id: number): Promise<void> {
    const index = this.data.transactions.findIndex(trans => trans.id === id);
    if (index === -1) {
      throw new Error(`Transaction with id ${id} not found`);
    }
    
    const transaction = this.data.transactions[index];
    
    // Update account balance
    const account = await this.getAccount(transaction.accountId);
    if (account) {
      account.balance -= transaction.amount;
      account.updatedAt = new Date().toISOString();
    }
    
    this.data.transactions.splice(index, 1);
    await this.forceSave();
  }

  // Recurring Transactions
  async getRecurringTransactions(userId: number): Promise<RecurringTransaction[]> {
    return this.data.recurringTransactions.filter(rt => rt.userId === userId);
  }

  async getRecurringTransaction(id: number): Promise<RecurringTransaction | undefined> {
    return this.data.recurringTransactions.find(rt => rt.id === id);
  }

  async createRecurringTransaction(userId: number, recurringTransaction: CreateRecurringTransactionRequest): Promise<RecurringTransaction> {
    const now = new Date().toISOString();
    
    // Validate account
    const account = await this.getAccount(recurringTransaction.accountId);
    if (!account) {
      throw new Error(`Account with id ${recurringTransaction.accountId} not found`);
    }
    
    if (account.userId !== userId) {
      throw new Error("Account does not belong to user");
    }
    
    // Validate category if provided
    if (recurringTransaction.categoryId !== null && recurringTransaction.categoryId !== undefined) {
      const categories = await this.getCategories(userId);
      const category = categories.find(c => c.id === recurringTransaction.categoryId);
      if (!category) {
        throw new Error("Category not found or does not belong to user");
      }
    }
    
    // Validate subcategory if provided
    let finalCategoryId = recurringTransaction.categoryId ?? null;
    if (recurringTransaction.subCategoryId !== null && recurringTransaction.subCategoryId !== undefined) {
      const subCategories = await this.getSubCategories(userId);
      const subCategory = subCategories.find(s => s.id === recurringTransaction.subCategoryId);
      if (!subCategory) {
        throw new Error("Sub-category not found or does not belong to user");
      }
      
      if (finalCategoryId !== null && finalCategoryId !== undefined) {
        if (subCategory.categoryId !== finalCategoryId) {
          throw new Error("Sub-category does not belong to the specified category");
        }
      } else {
        finalCategoryId = subCategory.categoryId;
      }
    }
    
    const newRecurringTransaction: RecurringTransaction = {
      id: this.data.nextRecurringTransactionId++,
      userId,
      accountId: recurringTransaction.accountId,
      amount: recurringTransaction.amount,
      description: recurringTransaction.description,
      categoryId: finalCategoryId,
      subCategoryId: recurringTransaction.subCategoryId ?? null,
      frequency: recurringTransaction.frequency,
      startDate: recurringTransaction.startDate,
      endDate: recurringTransaction.endDate ?? null,
      nextDueDate: recurringTransaction.nextDueDate,
      isActive: recurringTransaction.isActive !== undefined ? recurringTransaction.isActive : true,
      createdAt: now,
      updatedAt: now,
    };
    
    this.data.recurringTransactions.push(newRecurringTransaction);
    await this.forceSave();
    return newRecurringTransaction;
  }

  async updateRecurringTransaction(id: number, updates: UpdateRecurringTransactionRequest): Promise<RecurringTransaction> {
    const index = this.data.recurringTransactions.findIndex(rt => rt.id === id);
    if (index === -1) {
      throw new Error(`Recurring transaction with id ${id} not found`);
    }
    
    const existing = this.data.recurringTransactions[index];
    
    // Validate account if being updated
    if (updates.accountId !== undefined) {
      const account = await this.getAccount(updates.accountId);
      if (!account) {
        throw new Error(`Account with id ${updates.accountId} not found`);
      }
      if (account.userId !== existing.userId) {
        throw new Error("Account does not belong to user");
      }
    }
    
    // Validate category if being updated
    if (updates.categoryId !== undefined && updates.categoryId !== null) {
      const categories = await this.getCategories(existing.userId);
      const category = categories.find(c => c.id === updates.categoryId);
      if (!category) {
        throw new Error("Category not found or does not belong to user");
      }
    }
    
    // Validate subcategory if being updated
    let finalCategoryId = updates.categoryId ?? existing.categoryId;
    if (updates.subCategoryId !== undefined && updates.subCategoryId !== null) {
      const subCategories = await this.getSubCategories(existing.userId);
      const subCategory = subCategories.find(s => s.id === updates.subCategoryId);
      if (!subCategory) {
        throw new Error("Sub-category not found or does not belong to user");
      }
      
      if (finalCategoryId !== null && finalCategoryId !== undefined) {
        if (subCategory.categoryId !== finalCategoryId) {
          throw new Error("Sub-category does not belong to the specified category");
        }
      } else {
        finalCategoryId = subCategory.categoryId;
      }
    }
    
    const updated: RecurringTransaction = {
      ...existing,
      ...updates,
      categoryId: finalCategoryId,
      id,
      userId: existing.userId,
      createdAt: existing.createdAt,
      updatedAt: new Date().toISOString(),
    };
    
    this.data.recurringTransactions[index] = updated;
    await this.forceSave();
    return updated;
  }

  async deleteRecurringTransaction(id: number): Promise<void> {
    const index = this.data.recurringTransactions.findIndex(rt => rt.id === id);
    if (index === -1) {
      throw new Error(`Recurring transaction with id ${id} not found`);
    }
    
    this.data.recurringTransactions.splice(index, 1);
    await this.forceSave();
  }

  async generateTransactionsFromRecurring(userId: number): Promise<Transaction[]> {
    const now = new Date();
    now.setHours(0, 0, 0, 0); // Reset to midnight (hours, minutes, seconds, milliseconds)
    const today = now.toISOString().split('T')[0];
    
    const activeRecurring = this.data.recurringTransactions.filter(
      rt => rt.userId === userId && 
      rt.isActive && 
      rt.nextDueDate <= today &&
      (rt.endDate === null || rt.endDate >= today)
    );
    
    const generatedTransactions: Transaction[] = [];
    
    for (const recurring of activeRecurring) {
      const nextDue = new Date(recurring.nextDueDate);
      nextDue.setHours(0, 0, 0, 0); // Reset to midnight (hours, minutes, seconds, milliseconds)
      const nextDueStr = nextDue.toISOString().split('T')[0];
      
      // Only generate if due date is today or in the past
      if (nextDueStr <= today) {
        // Create transaction
        const transaction = await this.createTransaction(userId, {
          accountId: recurring.accountId,
          amount: recurring.amount,
          description: recurring.description,
          categoryId: recurring.categoryId,
          subCategoryId: recurring.subCategoryId,
          date: nextDueStr,
        });
        
        generatedTransactions.push(transaction);
        
        // Calculate next due date
        const nextDueDate = new Date(nextDue);
        let newNextDueDate: Date;
        
        switch (recurring.frequency) {
          case 'daily':
            newNextDueDate = new Date(nextDueDate);
            newNextDueDate.setDate(nextDueDate.getDate() + 1);
            break;
          case 'weekly':
            newNextDueDate = new Date(nextDueDate);
            newNextDueDate.setDate(nextDueDate.getDate() + 7);
            break;
          case 'monthly':
            newNextDueDate = new Date(nextDueDate);
            newNextDueDate.setMonth(nextDueDate.getMonth() + 1);
            break;
          case 'yearly':
            newNextDueDate = new Date(nextDueDate);
            newNextDueDate.setFullYear(nextDueDate.getFullYear() + 1);
            break;
        }
        
        // Update next due date if not past end date
        const endDate = recurring.endDate ? new Date(recurring.endDate) : null;
        if (!endDate || newNextDueDate <= endDate) {
          await this.updateRecurringTransaction(recurring.id, {
            nextDueDate: newNextDueDate.toISOString().split('T')[0],
          });
        } else {
          // Deactivate if past end date
          await this.updateRecurringTransaction(recurring.id, {
            isActive: false,
          });
        }
      }
    }
    
    return generatedTransactions;
  }

  // Todos
  async getTodos(userId: number): Promise<Todo[]> {
    return this.data.todos.filter(todo => todo.userId === userId);
  }

  async getTodo(id: number): Promise<Todo | undefined> {
    return this.data.todos.find(todo => todo.id === id);
  }

  async createTodo(userId: number, todo: CreateTodoRequest): Promise<Todo> {
    const now = new Date().toISOString();
    const newTodo: Todo = {
      id: this.data.nextTodoId++,
      userId,
      title: todo.title,
      description: todo.description ?? null,
      completed: todo.completed ?? false,
      priority: todo.priority ?? 'medium',
      dueDate: todo.dueDate ?? null,
      createdAt: now,
      updatedAt: now,
    };
    this.data.todos.push(newTodo);
    await this.forceSave();
    return newTodo;
  }

  async updateTodo(id: number, updates: UpdateTodoRequest): Promise<Todo> {
    const index = this.data.todos.findIndex(todo => todo.id === id);
    if (index === -1) {
      throw new Error(`Todo with id ${id} not found`);
    }
    const existing = this.data.todos[index];
    const updated: Todo = {
      ...existing,
      ...updates,
      id,
      userId: existing.userId,
      createdAt: existing.createdAt,
      updatedAt: new Date().toISOString(),
    };
    this.data.todos[index] = updated;
    await this.forceSave();
    return updated;
  }

  async deleteTodo(id: number): Promise<void> {
    const index = this.data.todos.findIndex(todo => todo.id === id);
    if (index === -1) {
      throw new Error(`Todo with id ${id} not found`);
    }
    this.data.todos.splice(index, 1);
    await this.forceSave();
  }

  // Calendar Events
  async getCalendarEvents(userId: number, filters?: { startDate?: string; endDate?: string }): Promise<CalendarEvent[]> {
    let events = this.data.calendarEvents.filter(event => event.userId === userId);
    
    if (filters?.startDate) {
      events = events.filter(event => event.date >= filters.startDate!);
    }
    
    if (filters?.endDate) {
      events = events.filter(event => event.date <= filters.endDate!);
    }
    
    // Sort by date ascending
    events.sort((a, b) => a.date.localeCompare(b.date));
    
    return events;
  }

  async getCalendarEvent(id: number): Promise<CalendarEvent | undefined> {
    return this.data.calendarEvents.find(event => event.id === id);
  }

  async createCalendarEvent(userId: number, event: CreateCalendarEventRequest): Promise<CalendarEvent> {
    const now = new Date().toISOString();
    const newEvent: CalendarEvent = {
      id: this.data.nextCalendarEventId++,
      userId,
      title: event.title,
      description: event.description ?? null,
      date: event.date,
      time: event.time ?? null,
      createdAt: now,
      updatedAt: now,
    };
    this.data.calendarEvents.push(newEvent);
    await this.forceSave();
    return newEvent;
  }

  async updateCalendarEvent(id: number, updates: UpdateCalendarEventRequest): Promise<CalendarEvent> {
    const index = this.data.calendarEvents.findIndex(event => event.id === id);
    if (index === -1) {
      throw new Error(`Calendar event with id ${id} not found`);
    }
    const existing = this.data.calendarEvents[index];
    const updated: CalendarEvent = {
      ...existing,
      ...updates,
      id,
      userId: existing.userId,
      createdAt: existing.createdAt,
      updatedAt: new Date().toISOString(),
    };
    this.data.calendarEvents[index] = updated;
    await this.forceSave();
    return updated;
  }

  async deleteCalendarEvent(id: number): Promise<void> {
    const index = this.data.calendarEvents.findIndex(event => event.id === id);
    if (index === -1) {
      throw new Error(`Calendar event with id ${id} not found`);
    }
    this.data.calendarEvents.splice(index, 1);
    await this.forceSave();
  }

  // Movies
  async getMovies(userId: number): Promise<Movie[]> {
    await this.ensureInitialized();
    return this.data.movies.filter(movie => movie.userId === userId);
  }

  async getMovie(id: number): Promise<Movie | undefined> {
    await this.ensureInitialized();
    return this.data.movies.find(movie => movie.id === id);
  }

  async createMovie(userId: number, movie: CreateMovieRequest): Promise<Movie> {
    await this.ensureInitialized();
    const now = new Date().toISOString();
    const newMovie: Movie = {
      id: this.data.nextMovieId++,
      userId,
      name: movie.name,
      type: movie.type,
      ranking: movie.ranking ?? null,
      date: movie.date ?? null,
      genre: movie.genre ?? null,
      comment: movie.comment ?? null,
      createdAt: now,
      updatedAt: now,
    };
    this.data.movies.push(newMovie);
    await this.forceSave();
    return newMovie;
  }

  async updateMovie(id: number, updates: UpdateMovieRequest): Promise<Movie> {
    await this.ensureInitialized();
    const index = this.data.movies.findIndex(movie => movie.id === id);
    if (index === -1) {
      throw new Error(`Movie with id ${id} not found`);
    }
    const existing = this.data.movies[index];
    const updated: Movie = {
      ...existing,
      ...updates,
      id,
      userId: existing.userId,
      createdAt: existing.createdAt,
      updatedAt: new Date().toISOString(),
    };
    this.data.movies[index] = updated;
    await this.forceSave();
    return updated;
  }

  async deleteMovie(id: number): Promise<void> {
    await this.ensureInitialized();
    const index = this.data.movies.findIndex(movie => movie.id === id);
    if (index === -1) {
      throw new Error(`Movie with id ${id} not found`);
    }
    this.data.movies.splice(index, 1);
    await this.forceSave();
  }

  // Game Sessions
  async getGameSession(id: number): Promise<GameSession | undefined> {
    await this.ensureInitialized();
    return this.data.gameSessions.find(session => session.id === id);
  }

  async getUserGameSessions(userId: number, filters?: { gameType?: GameType; mode?: GameMode; puzzleDate?: string }): Promise<GameSession[]> {
    await this.ensureInitialized();
    let sessions = this.data.gameSessions.filter(session => session.userId === userId);
    
    if (filters) {
      if (filters.gameType) {
        sessions = sessions.filter(s => s.gameType === filters.gameType);
      }
      if (filters.mode) {
        sessions = sessions.filter(s => s.mode === filters.mode);
      }
      if (filters.puzzleDate) {
        sessions = sessions.filter(s => s.puzzleDate === filters.puzzleDate);
      }
    }
    
    return sessions;
  }

  async createGameSession(userId: number, sessionData: CreateGameSessionRequest): Promise<GameSession> {
    await this.ensureInitialized();
    
    const now = new Date().toISOString();
    const puzzleId = sessionData.puzzleId || `${sessionData.gameType}-${sessionData.mode}-${sessionData.puzzleDate || now.split('T')[0]}-${Date.now()}`;
    const puzzleDate = sessionData.puzzleDate || now.split('T')[0];
    
    const session: GameSession = {
      id: this.data.nextGameSessionId++,
      userId,
      gameType: sessionData.gameType,
      mode: sessionData.mode,
      difficulty: sessionData.difficulty,
      puzzleDate,
      puzzleId,
      state: {},
      guesses: [],
      completed: false,
      won: false,
      attempts: 0,
      maxAttempts: sessionData.maxAttempts || 6,
      startedAt: now,
      completedAt: null,
      duration: null,
      createdAt: now,
      updatedAt: now,
    };
    
    this.data.gameSessions.push(session);
    await this.forceSave();
    return session;
  }

  async updateGameSession(id: number, updates: UpdateGameSessionRequest): Promise<GameSession> {
    await this.ensureInitialized();
    
    const session = this.data.gameSessions.find(s => s.id === id);
    if (!session) {
      throw new Error(`Game session with id ${id} not found`);
    }
    
    if (updates.state !== undefined) session.state = updates.state;
    if (updates.guesses !== undefined) session.guesses = updates.guesses;
    if (updates.completed !== undefined) session.completed = updates.completed;
    if (updates.won !== undefined) session.won = updates.won;
    if (updates.attempts !== undefined) session.attempts = updates.attempts;
    if (updates.completedAt !== undefined) {
      session.completedAt = updates.completedAt;
      if (updates.completedAt) {
        session.completed = true;
        // Calculate duration when game completes
        const startTime = new Date(session.startedAt).getTime();
        const endTime = new Date(updates.completedAt).getTime();
        session.duration = Math.floor((endTime - startTime) / 1000); // Duration in seconds
      }
    }
    if (updates.duration !== undefined) {
      session.duration = updates.duration;
    }
    
    session.updatedAt = new Date().toISOString();
    await this.forceSave();
    return session;
  }

  // Game Statistics
  async getUserGameStats(userId: number): Promise<GameStats[]> {
    await this.ensureInitialized();
    return this.data.gameStats.filter(stats => stats.userId === userId);
  }

  async getGameStats(userId: number, gameType: GameType): Promise<GameStats | undefined> {
    await this.ensureInitialized();
    return this.data.gameStats.find(stats => stats.userId === userId && stats.gameType === gameType);
  }

  async getOrCreateGameStats(userId: number, gameType: GameType): Promise<GameStats> {
    await this.ensureInitialized();
    
    let stats = this.data.gameStats.find(s => s.userId === userId && s.gameType === gameType);
    
    if (!stats) {
      const now = new Date().toISOString();
      const defaultDifficultyStats = {
        easy: { gamesPlayed: 0, gamesWon: 0, averageAttempts: 0, averageTime: null, bestTime: null },
        medium: { gamesPlayed: 0, gamesWon: 0, averageAttempts: 0, averageTime: null, bestTime: null },
        hard: { gamesPlayed: 0, gamesWon: 0, averageAttempts: 0, averageTime: null, bestTime: null },
        expert: { gamesPlayed: 0, gamesWon: 0, averageAttempts: 0, averageTime: null, bestTime: null },
      };
      
      stats = {
        id: this.data.nextGameStatsId++,
        userId,
        gameType,
        totalGames: 0,
        gamesWon: 0,
        currentStreak: 0,
        maxStreak: 0,
        lastPlayedDate: null,
        lastWonDate: null,
        averageAttempts: 0,
        averageTime: null,
        bestTime: null,
        totalTime: 0,
        difficultyStats: defaultDifficultyStats,
        updatedAt: now,
      };
      
      this.data.gameStats.push(stats);
      await this.forceSave();
    }
    
    return stats;
  }

  async updateGameStats(userId: number, gameType: GameType, updates: Partial<GameStats>): Promise<GameStats> {
    await this.ensureInitialized();
    
    const stats = await this.getOrCreateGameStats(userId, gameType);
    
    if (updates.totalGames !== undefined) stats.totalGames = updates.totalGames;
    if (updates.gamesWon !== undefined) stats.gamesWon = updates.gamesWon;
    if (updates.currentStreak !== undefined) stats.currentStreak = updates.currentStreak;
    if (updates.maxStreak !== undefined) stats.maxStreak = updates.maxStreak;
    if (updates.lastPlayedDate !== undefined) stats.lastPlayedDate = updates.lastPlayedDate;
    if (updates.lastWonDate !== undefined) stats.lastWonDate = updates.lastWonDate;
    if (updates.averageAttempts !== undefined) stats.averageAttempts = updates.averageAttempts;
    if (updates.averageTime !== undefined) stats.averageTime = updates.averageTime;
    if (updates.bestTime !== undefined) stats.bestTime = updates.bestTime;
    if (updates.totalTime !== undefined) stats.totalTime = updates.totalTime;
    if (updates.difficultyStats !== undefined) stats.difficultyStats = updates.difficultyStats;
    
    stats.updatedAt = new Date().toISOString();
    await this.forceSave();
    return stats;
  }

  // Daily Gauntlets
  async getDailyGauntlet(id: number): Promise<DailyGauntlet | undefined> {
    await this.ensureInitialized();
    return this.data.dailyGauntlets.find(gauntlet => gauntlet.id === id);
  }

  async getUserDailyGauntlets(userId: number, filters?: { date?: string }): Promise<DailyGauntlet[]> {
    await this.ensureInitialized();
    let gauntlets = this.data.dailyGauntlets.filter(g => g.userId === userId);
    
    if (filters?.date) {
      gauntlets = gauntlets.filter(g => g.date === filters.date);
    }
    
    return gauntlets;
  }

  async getOrCreateDailyGauntlet(userId: number, date: string): Promise<DailyGauntlet> {
    await this.ensureInitialized();
    
    let gauntlet = this.data.dailyGauntlets.find(g => g.userId === userId && g.date === date);
    
    if (!gauntlet) {
      const now = new Date().toISOString();
      gauntlet = {
        id: this.data.nextDailyGauntletId++,
        userId,
        date,
        games: [],
        completed: false,
        gamesCompleted: 0,
        startedAt: now,
        completedAt: null,
      };
      
      this.data.dailyGauntlets.push(gauntlet);
      await this.forceSave();
    }
    
    return gauntlet;
  }

  async updateDailyGauntlet(id: number, updates: UpdateDailyGauntletRequest): Promise<DailyGauntlet> {
    await this.ensureInitialized();
    
    const gauntlet = this.data.dailyGauntlets.find(g => g.id === id);
    if (!gauntlet) {
      throw new Error(`Daily gauntlet with id ${id} not found`);
    }
    
    if (updates.games !== undefined) gauntlet.games = updates.games;
    if (updates.completed !== undefined) gauntlet.completed = updates.completed;
    if (updates.gamesCompleted !== undefined) gauntlet.gamesCompleted = updates.gamesCompleted;
    if (updates.completedAt !== undefined) {
      gauntlet.completedAt = updates.completedAt;
      if (updates.completedAt) {
        gauntlet.completed = true;
      }
    }
    
    await this.forceSave();
    return gauntlet;
  }

  // Game Logs
  async createGameLog(logData: Omit<GameLog, "id" | "timestamp">): Promise<GameLog> {
    await this.ensureInitialized();
    
    const log: GameLog = {
      id: this.data.nextGameLogId++,
      ...logData,
      timestamp: new Date().toISOString(),
    };
    
    this.data.gameLogs.push(log);
    await this.forceSave();
    return log;
  }

  async getGameLogs(filters?: { userId?: number; sessionId?: number; gameType?: GameType; limit?: number }): Promise<GameLog[]> {
    await this.ensureInitialized();
    
    let logs = [...this.data.gameLogs];
    
    // Apply filters
    if (filters) {
      if (filters.userId !== undefined) {
        logs = logs.filter(log => log.userId === filters.userId);
      }
      if (filters.sessionId !== undefined) {
        logs = logs.filter(log => log.sessionId === filters.sessionId);
      }
      if (filters.gameType) {
        logs = logs.filter(log => log.gameType === filters.gameType);
      }
    }
    
    // Sort by timestamp descending (newest first) - always sort for consistent behavior
    logs.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
    
    // Apply limit after sorting
    if (filters?.limit !== undefined && filters.limit > 0) {
      logs = logs.slice(0, filters.limit);
    }
    
    return logs;
  }

  // Leaderboards
  async createLeaderboardEntry(entryData: Omit<LeaderboardEntry, "id" | "createdAt" | "rank" | "username">): Promise<LeaderboardEntry> {
    await this.ensureInitialized();
    
    // Get user for username
    const user = this.data.users.find(u => u.id === entryData.userId);
    if (!user) {
      throw new Error(`User ${entryData.userId} not found`);
    }
    
    // Create entry with username from user lookup (username not in entryData)
    const entry: LeaderboardEntry = {
      id: this.data.nextLeaderboardEntryId++,
      userId: entryData.userId,
      username: user.username, // Set from user lookup, not from input
      gameType: entryData.gameType,
      mode: entryData.mode,
      difficulty: entryData.difficulty,
      puzzleDate: entryData.puzzleDate,
      score: entryData.score,
      attempts: entryData.attempts,
      duration: entryData.duration,
      won: entryData.won,
      submittedAt: entryData.submittedAt,
      rank: 0, // Will be calculated when retrieved
      createdAt: new Date().toISOString(),
    };
    
    this.data.leaderboardEntries.push(entry);
    await this.forceSave();
    return entry;
  }

  async getLeaderboardEntries(filters?: { 
    gameType?: GameType; 
    mode?: GameMode; 
    difficulty?: Difficulty; 
    period?: LeaderboardPeriod;
    puzzleDate?: string;
    limit?: number;
  }): Promise<{ entries: LeaderboardEntry[]; totalEntries: number }> {
    await this.ensureInitialized();
    
    let entries = [...this.data.leaderboardEntries];
    
    // Filter by period
    if (filters?.period) {
      const now = new Date();
      let startDate: Date;
      
      switch (filters.period) {
        case 'daily':
          startDate = new Date(now.getFullYear(), now.getMonth(), now.getDate());
          break;
        case 'weekly':
          const dayOfWeek = now.getDay();
          startDate = new Date(now);
          startDate.setDate(now.getDate() - dayOfWeek);
          startDate.setHours(0, 0, 0, 0);
          break;
        case 'monthly':
          startDate = new Date(now.getFullYear(), now.getMonth(), 1);
          break;
        case 'all-time':
          startDate = new Date(0); // Beginning of time
          break;
        default:
          startDate = new Date(0);
      }
      
      entries = entries.filter(entry => {
        const entryDate = new Date(entry.submittedAt);
        return entryDate >= startDate;
      });
    }
    
    // Apply other filters
    if (filters?.gameType) {
      entries = entries.filter(e => e.gameType === filters.gameType);
    }
    if (filters?.mode) {
      entries = entries.filter(e => e.mode === filters.mode);
    }
    if (filters?.difficulty) {
      entries = entries.filter(e => e.difficulty === filters.difficulty);
    }
    if (filters?.puzzleDate) {
      entries = entries.filter(e => e.puzzleDate === filters.puzzleDate);
    }
    
    // Only include won games for leaderboard
    entries = entries.filter(e => e.won);
    
    // Sort by score (higher is better), then by duration (faster is better), then by attempts (fewer is better)
    entries.sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      if (a.duration !== null && b.duration !== null) {
        if (a.duration !== b.duration) return a.duration - b.duration;
      } else if (a.duration === null && b.duration !== null) return 1;
      else if (a.duration !== null && b.duration === null) return -1;
      if (a.attempts !== b.attempts) return a.attempts - b.attempts;
      return new Date(a.submittedAt).getTime() - new Date(b.submittedAt).getTime(); // Earlier submission wins ties
    });
    
    const totalEntries = entries.length;
    
    // Assign ranks (1-based)
    entries = entries.map((entry, index) => ({
      ...entry,
      rank: index + 1,
    }));
    
    // Apply limit
    if (filters?.limit !== undefined && filters.limit > 0) {
      entries = entries.slice(0, filters.limit);
    }
    
    return { entries, totalEntries };
  }

  async getUserLeaderboardRank(userId: number, filters?: {
    gameType?: GameType;
    mode?: GameMode;
    difficulty?: Difficulty;
    period?: LeaderboardPeriod;
  }): Promise<{ rank: number | null; entry: LeaderboardEntry | null; totalEntries: number }> {
    await this.ensureInitialized();
    
    const { entries, totalEntries } = await this.getLeaderboardEntries({ ...filters, limit: undefined });
    
    // Find user's best entry in the filtered list
    const userEntries = entries.filter(e => e.userId === userId);
    if (userEntries.length === 0) {
      return { rank: null, entry: null, totalEntries };
    }
    
    // Get the best entry (first one after sorting, which is highest rank)
    const bestEntry = userEntries[0];
    
    return {
      rank: bestEntry.rank || null,
      entry: bestEntry,
      totalEntries,
    };
  }

  async deleteLeaderboardEntry(id: number): Promise<void> {
    await this.ensureInitialized();
    
    const index = this.data.leaderboardEntries.findIndex(e => e.id === id);
    if (index === -1) {
      throw new Error(`Leaderboard entry ${id} not found`);
    }
    
    this.data.leaderboardEntries.splice(index, 1);
    await this.forceSave();
  }

  async deleteLeaderboardEntries(filters?: { userId?: number; gameType?: GameType; period?: LeaderboardPeriod }): Promise<void> {
    await this.ensureInitialized();
    
    let entries = [...this.data.leaderboardEntries];
    
    if (filters?.userId !== undefined) {
      entries = entries.filter(e => e.userId === filters.userId);
    }
    if (filters?.gameType) {
      entries = entries.filter(e => e.gameType === filters.gameType);
    }
    if (filters?.period) {
      const now = new Date();
      let startDate: Date;
      
      switch (filters.period) {
        case 'daily':
          startDate = new Date(now.getFullYear(), now.getMonth(), now.getDate());
          break;
        case 'weekly':
          const dayOfWeek = now.getDay();
          startDate = new Date(now);
          startDate.setDate(now.getDate() - dayOfWeek);
          startDate.setHours(0, 0, 0, 0);
          break;
        case 'monthly':
          startDate = new Date(now.getFullYear(), now.getMonth(), 1);
          break;
        case 'all-time':
          // Delete all entries
          this.data.leaderboardEntries = this.data.leaderboardEntries.filter(e => {
            if (filters.userId !== undefined && e.userId !== filters.userId) return true;
            if (filters.gameType && e.gameType !== filters.gameType) return true;
            return false;
          });
          await this.forceSave();
          return;
        default:
          await this.forceSave();
          return;
      }
      
      entries = entries.filter(entry => {
        const entryDate = new Date(entry.submittedAt);
        return entryDate >= startDate;
      });
    }
    
    // Remove filtered entries
    const entryIds = new Set(entries.map(e => e.id));
    this.data.leaderboardEntries = this.data.leaderboardEntries.filter(e => !entryIds.has(e.id));
    await this.forceSave();
  }
}
