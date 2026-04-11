import type {
  Item,
  CreateItemRequest,
  UpdateItemRequest,
  User,
  UserPreferences,
  InsertUser,
  AuditLog,
  Account,
  Category,
  SubCategory,
  Transaction,
  CreateAccountRequest,
  UpdateAccountRequest,
  CreateCategoryRequest,
  CreateSubCategoryRequest,
  CreateTransactionRequest,
  UpdateTransactionRequest,
  RecurringTransaction,
  CreateRecurringTransactionRequest,
  UpdateRecurringTransactionRequest,
  Todo,
  CreateTodoRequest,
  UpdateTodoRequest,
  CalendarEvent,
  CreateCalendarEventRequest,
  UpdateCalendarEventRequest,
  GameSession,
  GameStats,
  DailyGauntlet,
  GameLog,
  LeaderboardEntry,
  LeaderboardPeriod,
  GameType,
  GameMode,
  Difficulty,
  CreateGameSessionRequest,
  UpdateGameSessionRequest,
  UpdateDailyGauntletRequest,
  ToolSettings,
  DashboardLayout,
  CreateToolSettingsRequest,
  UpdateToolSettingsRequest,
  CreateDashboardLayoutRequest,
  UpdateDashboardLayoutRequest,
  Movie,
  CreateMovieRequest,
  UpdateMovieRequest,
  FeaturePermission,
  FeaturePermissionType,
  UpdateUserPermissionsRequest,
} from "@shared/schema";
import { promises as fs } from "fs";
import { join } from "path";
import { getBcrypt } from "../bcrypt-wrapper";
import { inventoryItems, getMovieSeedData } from "./seed-data";
import type { IStorage } from "./interface";
import type { StorageData } from "./types";
import { DATA_DIR, DATA_VERSION } from "./types";
import { normalizeLoadedData } from "./migrations";
import {
  createStorageBackup,
  serializeStorageData,
  validateStorageData,
} from "./utils";
import { logger } from "../lib/logger";
import { BACKUP_INTERVAL_MS } from "../constants";

// Per-domain store functions
import * as auditStore from "./audit.store";
import * as itemsStore from "./items.store";
import * as moviesStore from "./movies.store";
import * as todosStore from "./todos.store";
import * as calendarStore from "./calendar.store";
import * as permissionsStore from "./permissions.store";
import * as settingsStore from "./settings.store";
import * as usersStore from "./users.store";
import * as budgetStore from "./budget.store";
import * as gamesStore from "./games.store";

export class FileStorage implements IStorage {
  private readonly dataDir: string;
  private readonly dataFile: string;
  // Non-private so FileStorage can be passed as StorageContext to domain store functions.
  // External callers only see IStorage which does not expose these fields.
  data: StorageData;
  readonly initializingCategories: Set<number> = new Set();

  private initPromise: Promise<void> | null = null;
  private savePromise: Promise<void> | null = null;
  private saveQueue: Array<{ resolve: () => void; reject: (err: any) => void }> = [];
  private backupInterval: NodeJS.Timeout | null = null;

  // P3-3: dirty flag — true if any write has happened since the last periodic backup.
  // Starts true so the first backup after boot always runs.
  private backupDirty: boolean = true;
  private lastBackupAt: Date | null = null;

  // P3-4: in-memory caches, invalidated on every mutation.
  private permissionsCache: Map<number, FeaturePermission[]> = new Map();
  private preferencesCache: Map<number, UserPreferences | undefined> = new Map();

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
    this.initPromise = this.initialize();
  }

  async ensureInitialized(): Promise<void> {
    if (this.initPromise) {
      await this.initPromise;
    }
  }

  private async initialize(): Promise<void> {
    try {
      logger.info(`[STORAGE] Initializing storage in ${this.dataDir} (DATA_DIR=${process.env.DATA_DIR || 'not set'}, NODE_ENV=${process.env.NODE_ENV || 'not set'})...`);

      await fs.mkdir(this.dataDir, { recursive: true });

      try {
        const testFile = join(this.dataDir, ".test-write");
        await fs.writeFile(testFile, "test", "utf-8");
        await fs.unlink(testFile);
        logger.info(`[STORAGE] ✓ Data directory is writable: ${this.dataDir}`);
      } catch (err) {
        logger.error(`[STORAGE] WARNING: Data directory is not writable: ${this.dataDir}`, err);
        throw new Error(`Data directory ${this.dataDir} is not writable`);
      }

      try {
        let fileContent: string;
        let parsed: any;

        try {
          fileContent = await fs.readFile(this.dataFile, "utf-8");
          parsed = JSON.parse(fileContent);
        } catch (err: any) {
          if (err.code !== "ENOENT") {
            logger.warn(`[STORAGE] Main file corrupted, trying backup...`);
            try {
              const backupFile = `${this.dataFile}.backup`;
              fileContent = await fs.readFile(backupFile, "utf-8");
              parsed = JSON.parse(fileContent);
              logger.info(`[STORAGE] Loaded data from backup file`);
            } catch (backupErr: any) {
              if (backupErr.code !== "ENOENT") {
                logger.error(`[STORAGE] Backup file also corrupted:`, backupErr);
              }
              throw err;
            }
          } else {
            throw err;
          }
        }

        if (!validateStorageData(parsed)) {
          throw new Error("Invalid data structure");
        }

        const migrationResult = normalizeLoadedData(parsed, DATA_VERSION);
        parsed = migrationResult.data;
        const needsMigration = migrationResult.needsMigration;

        Object.assign(this.data, parsed);
        logger.info(`[STORAGE] ✓ Loaded data from ${this.dataFile}`);
        logger.info(`[STORAGE]   - Users: ${parsed.users.length}`);
        logger.info(`[STORAGE]   - Items: ${parsed.items.length}`);
        logger.info(`[STORAGE]   - Preferences: ${parsed.userPreferences.length}`);
        logger.info(`[STORAGE]   - Audit Logs: ${parsed.auditLogs.length}`);
        logger.info(`[STORAGE]   - Accounts: ${parsed.accounts?.length || 0}`);
        logger.info(`[STORAGE]   - Categories: ${parsed.categories?.length || 0}`);
        logger.info(`[STORAGE]   - SubCategories: ${parsed.subCategories?.length || 0}`);
        logger.info(`[STORAGE]   - Transactions: ${parsed.transactions?.length || 0}`);
        logger.info(`[STORAGE]   - RecurringTransactions: ${parsed.recurringTransactions?.length || 0}`);
        logger.info(`[STORAGE]   - Todos: ${parsed.todos?.length || 0}`);
        logger.info(`[STORAGE]   - CalendarEvents: ${parsed.calendarEvents?.length || 0}`);
        logger.info(`[STORAGE]   - GameSessions: ${parsed.gameSessions?.length || 0}`);
        logger.info(`[STORAGE]   - ToolSettings: ${parsed.toolSettings?.length || 0}`);
        logger.info(`[STORAGE]   - DashboardLayouts: ${parsed.dashboardLayouts?.length || 0}`);
        logger.info(`[STORAGE]   - GameStats: ${parsed.gameStats?.length || 0}`);
        logger.info(`[STORAGE]   - DailyGauntlets: ${parsed.dailyGauntlets?.length || 0}`);
        logger.info(`[STORAGE]   - GameLogs: ${parsed.gameLogs?.length || 0}`);
        logger.info(`[STORAGE]   - Movies: ${parsed.movies?.length || 0}`);
        logger.info(`[STORAGE]   - FeaturePermissions: ${parsed.featurePermissions?.length || 0}`);

        if (needsMigration) {
          await this.save();
          logger.info(`[STORAGE] ✓ Migrated data structure to include new fields`);
        }
      } catch (err: any) {
        if (err.code !== "ENOENT") {
          logger.error(`[STORAGE] Error loading data:`, err);
        }
        logger.info(`[STORAGE] No existing data found, starting fresh in ${this.dataDir}`);
      }

      if (this.data.users.length === 0) {
        logger.info(`[STORAGE] No users found, seeding initial data...`);
        await this.seedData();
        await this.save();
        logger.info(`[STORAGE] ✓ Seed data initialization complete`);
      } else {
        await this.performIntegrityCheck();
        logger.info(`[STORAGE] ✓ Integrity check completed`);
        await this.seedMoviesForDevAccount();
        await permissionsStore.seedDefaultToolPermissionsForAllUsers(this);
        if (this.data.movies.length > 0 || this.data.featurePermissions.length > 0) {
          await this.save();
        }
      }

      logger.info(`[STORAGE] ✓ Storage initialization complete`);

      // Clear caches after seeding so they start warm-on-demand, not stale.
      this.permissionsCache.clear();
      this.preferencesCache.clear();

      this.backupInterval = setInterval(async () => {
        if (!this.backupDirty) {
          const since = this.lastBackupAt
            ? this.lastBackupAt.toTimeString().slice(0, 8)
            : "boot";
          logger.info(`[STORAGE] Skipping backup — no writes since ${since}`);
          return;
        }
        try {
          await createStorageBackup(this.dataFile);
          this.backupDirty = false;
          this.lastBackupAt = new Date();
          logger.info(`[STORAGE] Periodic backup created`);
        } catch (err) {
          logger.error(`[STORAGE] Periodic backup failed:`, err);
        }
      }, BACKUP_INTERVAL_MS);
      this.backupInterval.unref();
    } catch (err) {
      logger.error(`[STORAGE] Initialization error:`, err);
      throw err;
    }
  }

  shutdown(): void {
    if (this.backupInterval) {
      clearInterval(this.backupInterval);
      this.backupInterval = null;
    }
  }

  private async save(): Promise<void> {
    let tempFile: string | null = null;

    try {
      await createStorageBackup(this.dataFile);

      const serializedData = serializeStorageData(this.data, DATA_VERSION);
      const jsonData = JSON.stringify(serializedData, null, 2);

      tempFile = `${this.dataFile}.tmp.${Date.now()}.${Math.random().toString(36).substring(7)}`;
      await fs.writeFile(tempFile, jsonData, "utf-8");
      await fs.chmod(tempFile, 0o600);
      await fs.rename(tempFile, this.dataFile);
      await fs.chmod(this.dataFile, 0o600);
      this.backupDirty = true; // a write landed — next periodic backup should run

      const backupFile = `${this.dataFile}.backup`;
      try {
        await fs.chmod(backupFile, 0o600);
      } catch {
        // backup may not exist yet
      }
    } catch (err) {
      if (tempFile) {
        try { await fs.unlink(tempFile); } catch { /* ignore */ }
      }
      logger.error(`[STORAGE] Error saving data:`, err);
      throw err;
    }
  }

  async forceSave(): Promise<void> {
    if (this.savePromise) {
      return new Promise<void>((resolve, reject) => {
        this.saveQueue.push({ resolve, reject });
      });
    }

    let currentSave: Promise<void> | null = null;

    currentSave = (async () => {
      let lastQueuedSave: Promise<void> | null = null;

      try {
        await this.save();

        while (this.saveQueue.length > 0) {
          const next = this.saveQueue.shift();
          if (next) {
            const nextSave = (async () => {
              try {
                await this.save();
              } catch (err) {
                logger.error(`[STORAGE] Critical: Failed to save data`, err);
                throw err;
              }
            })();

            this.savePromise = nextSave;
            lastQueuedSave = nextSave;

            try {
              await nextSave;
              next.resolve();
            } catch (err) {
              next.reject(err);
              throw err;
            }
          }
        }
      } catch (err) {
        logger.error(`[STORAGE] Critical: Failed to save data`, err);

        while (this.saveQueue.length > 0) {
          const next = this.saveQueue.shift();
          if (next) {
            next.reject(err);
          }
        }

        throw err;
      } finally {
        if (
          this.savePromise === currentSave ||
          (lastQueuedSave !== null && this.savePromise === lastQueuedSave)
        ) {
          this.savePromise = null;
        }
      }
    })();

    this.savePromise = currentSave;
    await currentSave;
  }

  async performIntegrityCheck(): Promise<void> {
    try {
      const userIds = new Set(this.data.users.map(u => u.id));

      const initialCounts = {
        items: this.data.items.length,
        accounts: this.data.accounts.length,
        categories: this.data.categories.length,
        subCategories: this.data.subCategories.length,
        transactions: this.data.transactions.length,
        preferences: this.data.userPreferences.length,
        auditLogs: this.data.auditLogs.length,
      };

      this.data.items = this.data.items.filter(item => userIds.has(item.userId));
      this.data.accounts = this.data.accounts.filter(account => userIds.has(account.userId));
      this.data.categories = this.data.categories.filter(category => userIds.has(category.userId));

      const categoryIds = new Set(this.data.categories.map(c => c.id));
      const accountIds = new Set(this.data.accounts.map(a => a.id));

      const subCategoryCountBefore = this.data.subCategories.length;
      this.data.subCategories = this.data.subCategories.filter(
        sub => userIds.has(sub.userId) && categoryIds.has(sub.categoryId)
      );

      const transactionCountBefore = this.data.transactions.length;
      this.data.transactions = this.data.transactions.filter(
        trans => userIds.has(trans.userId) && accountIds.has(trans.accountId)
      );

      this.data.userPreferences = this.data.userPreferences.filter(pref => userIds.has(pref.userId));
      this.data.auditLogs = this.data.auditLogs.filter(log => log.userId === 0 || userIds.has(log.userId));

      const removedItems = initialCounts.items - this.data.items.length;
      const removedAccounts = initialCounts.accounts - this.data.accounts.length;
      const removedCategories = initialCounts.categories - this.data.categories.length;
      const removedSubCategories = initialCounts.subCategories - this.data.subCategories.length;
      const removedTransactions = initialCounts.transactions - this.data.transactions.length;
      const removedInvalidSubCategories = subCategoryCountBefore - this.data.subCategories.length;
      const removedInvalidTransactions = transactionCountBefore - this.data.transactions.length;
      const removedPrefs = initialCounts.preferences - this.data.userPreferences.length;
      const removedLogs = initialCounts.auditLogs - this.data.auditLogs.length;

      if (
        removedItems > 0 || removedPrefs > 0 || removedLogs > 0 ||
        removedAccounts > 0 || removedCategories > 0 || removedSubCategories > 0 ||
        removedTransactions > 0 || removedInvalidSubCategories > 0 || removedInvalidTransactions > 0
      ) {
        logger.info(
          `[STORAGE] Integrity check: Removed ${removedItems} orphaned items, ${removedPrefs} orphaned preferences, ` +
          `${removedLogs} orphaned logs, ${removedAccounts} orphaned accounts, ${removedCategories} orphaned categories, ` +
          `${removedSubCategories} orphaned sub-categories, ${removedTransactions} orphaned transactions, ` +
          `${removedInvalidSubCategories} invalid sub-categories, ${removedInvalidTransactions} invalid transactions`
        );
        await this.forceSave();
      }
    } catch (err) {
      logger.error(`[STORAGE] Error during integrity check:`, err);
    }
  }

  private async seedData(): Promise<void> {
    try {
      const { randomBytes } = await import("crypto");
      const plainPassword = randomBytes(18).toString("base64url");
      const bcrypt = await getBcrypt();
      const hashedPassword = await bcrypt.hash(plainPassword, 10);
      const devUser = await usersStore.createUser(this, {
        username: "dev",
        password: hashedPassword,
        role: "admin",
      });
      logger.info("");
      logger.info("╔══════════════════════════════════════════════════════════╗");
      logger.info("║          INITIAL ADMIN CREDENTIALS — SAVE NOW           ║");
      logger.info("║  Username : dev                                          ║");
      logger.info(`║  Password : ${plainPassword.padEnd(44)}║`);
      logger.info("║  This password will NOT be shown again.                 ║");
      logger.info("╚══════════════════════════════════════════════════════════╝");
      logger.info("");
      logger.info(`[STORAGE] Created admin account with id ${devUser.id}`);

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
        logger.info(`[STORAGE] Seeded ${inventoryItems.length} inventory items for dev account`);
      }

      await this.seedMoviesForDevAccount();
      await permissionsStore.seedDefaultToolPermissions(this, devUser.id);
    } catch (error) {
      logger.error(`[STORAGE] Error seeding data:`, error);
    }
  }

  private async seedMoviesForDevAccount(): Promise<void> {
    try {
      const devUser = this.data.users.find(u => u.username === "dev");
      if (!devUser) return;

      const existingMovies = this.data.movies.filter(m => m.userId === devUser.id);
      if (existingMovies.length > 0) return;

      const movieData = await getMovieSeedData();
      if (movieData.length === 0) {
        logger.info(`[STORAGE] No movie data found to seed`);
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
      logger.info(`[STORAGE] ✓ Seeded ${movieData.length} movies for dev account`);
    } catch (error) {
      logger.error(`[STORAGE] Error seeding movies for dev account:`, error);
    }
  }

  // ==================== Permission helpers ====================

  async getUserPermissions(userId: number): Promise<FeaturePermission[]> {
    if (this.permissionsCache.has(userId)) {
      return this.permissionsCache.get(userId)!;
    }
    const perms = await permissionsStore.getUserPermissions(this, userId);
    this.permissionsCache.set(userId, perms);
    return perms;
  }

  async hasPermission(userId: number, feature: FeaturePermissionType): Promise<boolean> {
    // Derive from cached permissions list to avoid a second store call.
    const perms = await this.getUserPermissions(userId);
    const perm = perms.find(p => p.feature === feature);
    if (feature.startsWith("tool:")) {
      if (!perm) return true;
      return perm.granted;
    }
    return !!perm && perm.granted;
  }

  async grantPermission(userId: number, feature: FeaturePermissionType, grantedBy: number): Promise<FeaturePermission> {
    const result = await permissionsStore.grantPermission(this, userId, feature, grantedBy);
    this.permissionsCache.delete(userId);
    return result;
  }

  async revokePermission(userId: number, feature: FeaturePermissionType): Promise<void> {
    await permissionsStore.revokePermission(this, userId, feature);
    this.permissionsCache.delete(userId);
  }

  async updateUserPermissions(
    userId: number,
    updates: UpdateUserPermissionsRequest,
    grantedBy: number
  ): Promise<FeaturePermission[]> {
    const result = await permissionsStore.updateUserPermissions(this, userId, updates, grantedBy);
    this.permissionsCache.delete(userId);
    return result;
  }

  // ==================== User Operations ====================

  async getUserByUsername(username: string): Promise<User | undefined> {
    return usersStore.getUserByUsername(this, username);
  }

  async getUserById(id: number): Promise<User | undefined> {
    return usersStore.getUserById(this, id);
  }

  async getUserByGoogleId(googleId: string): Promise<User | undefined> {
    return usersStore.getUserByGoogleId(this, googleId);
  }

  async getAllUsers(): Promise<User[]> {
    return usersStore.getAllUsers(this);
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    return usersStore.createUser(this, insertUser);
  }

  async createGoogleUser(googleId: string, email: string, name: string): Promise<User> {
    return usersStore.createGoogleUser(this, googleId, email, name);
  }

  async updateGoogleUserInfo(userId: number, email: string, name: string): Promise<User> {
    return usersStore.updateGoogleUserInfo(this, userId, email, name);
  }

  async updateUserRole(userId: number, role: "admin" | "user" | "tester"): Promise<User> {
    return usersStore.updateUserRole(this, userId, role);
  }

  async updateUserPassword(userId: number, hashedPassword: string): Promise<User> {
    return usersStore.updateUserPassword(this, userId, hashedPassword);
  }

  // ==================== User Preferences ====================

  async getUserPreferences(userId: number): Promise<UserPreferences | undefined> {
    if (this.preferencesCache.has(userId)) {
      return this.preferencesCache.get(userId);
    }
    const prefs = await usersStore.getUserPreferences(this, userId);
    this.preferencesCache.set(userId, prefs);
    return prefs;
  }

  async saveUserPreferences(prefs: UserPreferences): Promise<UserPreferences> {
    const result = await usersStore.saveUserPreferences(this, prefs);
    this.preferencesCache.delete(prefs.userId);
    return result;
  }

  // ==================== Tool Settings ====================

  async getToolSettings(userId: number, toolId: string): Promise<ToolSettings | undefined> {
    return settingsStore.getToolSettings(this, userId, toolId);
  }

  async getAllToolSettings(userId: number): Promise<ToolSettings[]> {
    return settingsStore.getAllToolSettings(this, userId);
  }

  async createToolSettings(userId: number, settings: CreateToolSettingsRequest): Promise<ToolSettings> {
    return settingsStore.createToolSettings(this, userId, settings);
  }

  async updateToolSettings(userId: number, toolId: string, updates: UpdateToolSettingsRequest): Promise<ToolSettings> {
    return settingsStore.updateToolSettings(this, userId, toolId, updates);
  }

  // ==================== Dashboard Layouts ====================

  async getDashboardLayout(id: number): Promise<DashboardLayout | undefined> {
    return settingsStore.getDashboardLayout(this, id);
  }

  async getUserDashboardLayouts(userId: number): Promise<DashboardLayout[]> {
    return settingsStore.getUserDashboardLayouts(this, userId);
  }

  async getDefaultDashboardLayout(userId: number): Promise<DashboardLayout | undefined> {
    return settingsStore.getDefaultDashboardLayout(this, userId);
  }

  async createDashboardLayout(userId: number, layout: CreateDashboardLayoutRequest): Promise<DashboardLayout> {
    return settingsStore.createDashboardLayout(this, userId, layout);
  }

  async updateDashboardLayout(id: number, layout: UpdateDashboardLayoutRequest): Promise<DashboardLayout> {
    return settingsStore.updateDashboardLayout(this, id, layout);
  }

  async deleteDashboardLayout(id: number): Promise<void> {
    return settingsStore.deleteDashboardLayout(this, id);
  }

  async setDefaultDashboardLayout(userId: number, layoutId: number): Promise<void> {
    return settingsStore.setDefaultDashboardLayout(this, userId, layoutId);
  }

  // ==================== Item Operations ====================

  async getItems(userId: number, search?: string): Promise<Item[]> {
    return itemsStore.getItems(this, userId, search);
  }

  async getItem(id: number): Promise<Item | undefined> {
    return itemsStore.getItem(this, id);
  }

  async createItem(userId: number, insertItem: CreateItemRequest): Promise<Item> {
    return itemsStore.createItem(this, userId, insertItem);
  }

  async updateItem(id: number, updates: UpdateItemRequest): Promise<Item> {
    return itemsStore.updateItem(this, id, updates);
  }

  async deleteItem(id: number): Promise<void> {
    return itemsStore.deleteItem(this, id);
  }

  // ==================== Audit Log Operations ====================

  async createAuditLog(log: Omit<AuditLog, "id" | "createdAt">): Promise<AuditLog> {
    return auditStore.createAuditLog(this, log);
  }

  async getAuditLogs(filters?: { userId?: number; action?: string; limit?: number }): Promise<AuditLog[]> {
    return auditStore.getAuditLogs(this, filters);
  }

  // ==================== Finance Operations ====================

  async getAccounts(userId: number): Promise<Account[]> {
    return budgetStore.getAccounts(this, userId);
  }

  async getAccount(id: number): Promise<Account | undefined> {
    return budgetStore.getAccount(this, id);
  }

  async createAccount(userId: number, account: CreateAccountRequest): Promise<Account> {
    return budgetStore.createAccount(this, userId, account);
  }

  async updateAccount(id: number, updates: UpdateAccountRequest): Promise<Account> {
    return budgetStore.updateAccount(this, id, updates);
  }

  async deleteAccount(id: number): Promise<void> {
    return budgetStore.deleteAccount(this, id);
  }

  async getCategory(id: number): Promise<Category | undefined> {
    return budgetStore.getCategory(this, id);
  }

  async getCategories(userId: number): Promise<Category[]> {
    return budgetStore.getCategories(this, userId);
  }

  async createCategory(userId: number, category: CreateCategoryRequest): Promise<Category> {
    return budgetStore.createCategory(this, userId, category);
  }

  async deleteCategory(id: number): Promise<void> {
    return budgetStore.deleteCategory(this, id);
  }

  async getSubCategories(userId: number, categoryId?: number): Promise<SubCategory[]> {
    return budgetStore.getSubCategories(this, userId, categoryId);
  }

  async createSubCategory(userId: number, subCategory: CreateSubCategoryRequest): Promise<SubCategory> {
    return budgetStore.createSubCategory(this, userId, subCategory);
  }

  async deleteSubCategory(id: number): Promise<void> {
    return budgetStore.deleteSubCategory(this, id);
  }

  async getTransactions(
    userId: number,
    filters?: { accountId?: number; categoryId?: number; startDate?: string; endDate?: string }
  ): Promise<Transaction[]> {
    return budgetStore.getTransactions(this, userId, filters);
  }

  async getTransaction(id: number): Promise<Transaction | undefined> {
    return budgetStore.getTransaction(this, id);
  }

  async createTransaction(userId: number, transaction: CreateTransactionRequest): Promise<Transaction> {
    return budgetStore.createTransaction(this, userId, transaction);
  }

  async updateTransaction(id: number, updates: UpdateTransactionRequest): Promise<Transaction> {
    return budgetStore.updateTransaction(this, id, updates);
  }

  async deleteTransaction(id: number): Promise<void> {
    return budgetStore.deleteTransaction(this, id);
  }

  async getRecurringTransactions(userId: number): Promise<RecurringTransaction[]> {
    return budgetStore.getRecurringTransactions(this, userId);
  }

  async getRecurringTransaction(id: number): Promise<RecurringTransaction | undefined> {
    return budgetStore.getRecurringTransaction(this, id);
  }

  async createRecurringTransaction(
    userId: number,
    recurringTransaction: CreateRecurringTransactionRequest
  ): Promise<RecurringTransaction> {
    return budgetStore.createRecurringTransaction(this, userId, recurringTransaction);
  }

  async updateRecurringTransaction(
    id: number,
    updates: UpdateRecurringTransactionRequest
  ): Promise<RecurringTransaction> {
    return budgetStore.updateRecurringTransaction(this, id, updates);
  }

  async deleteRecurringTransaction(id: number): Promise<void> {
    return budgetStore.deleteRecurringTransaction(this, id);
  }

  async generateTransactionsFromRecurring(userId: number): Promise<Transaction[]> {
    return budgetStore.generateTransactionsFromRecurring(this, userId);
  }

  // ==================== Todo Operations ====================

  async getTodos(userId: number): Promise<Todo[]> {
    return todosStore.getTodos(this, userId);
  }

  async getTodo(id: number): Promise<Todo | undefined> {
    return todosStore.getTodo(this, id);
  }

  async createTodo(userId: number, todo: CreateTodoRequest): Promise<Todo> {
    return todosStore.createTodo(this, userId, todo);
  }

  async updateTodo(id: number, updates: UpdateTodoRequest): Promise<Todo> {
    return todosStore.updateTodo(this, id, updates);
  }

  async deleteTodo(id: number): Promise<void> {
    return todosStore.deleteTodo(this, id);
  }

  // ==================== Calendar Operations ====================

  async getCalendarEvents(
    userId: number,
    filters?: { startDate?: string; endDate?: string }
  ): Promise<CalendarEvent[]> {
    return calendarStore.getCalendarEvents(this, userId, filters);
  }

  async getCalendarEvent(id: number): Promise<CalendarEvent | undefined> {
    return calendarStore.getCalendarEvent(this, id);
  }

  async createCalendarEvent(userId: number, event: CreateCalendarEventRequest): Promise<CalendarEvent> {
    return calendarStore.createCalendarEvent(this, userId, event);
  }

  async updateCalendarEvent(id: number, updates: UpdateCalendarEventRequest): Promise<CalendarEvent> {
    return calendarStore.updateCalendarEvent(this, id, updates);
  }

  async deleteCalendarEvent(id: number): Promise<void> {
    return calendarStore.deleteCalendarEvent(this, id);
  }

  // ==================== Movie Operations ====================

  async getMovies(userId: number): Promise<Movie[]> {
    return moviesStore.getMovies(this, userId);
  }

  async getMovie(id: number): Promise<Movie | undefined> {
    return moviesStore.getMovie(this, id);
  }

  async createMovie(userId: number, movie: CreateMovieRequest): Promise<Movie> {
    return moviesStore.createMovie(this, userId, movie);
  }

  async updateMovie(id: number, updates: UpdateMovieRequest): Promise<Movie> {
    return moviesStore.updateMovie(this, id, updates);
  }

  async deleteMovie(id: number): Promise<void> {
    return moviesStore.deleteMovie(this, id);
  }

  // ==================== Game Operations ====================

  async getGameSession(id: number): Promise<GameSession | undefined> {
    return gamesStore.getGameSession(this, id);
  }

  async getUserGameSessions(
    userId: number,
    filters?: { gameType?: GameType; mode?: GameMode; puzzleDate?: string }
  ): Promise<GameSession[]> {
    return gamesStore.getUserGameSessions(this, userId, filters);
  }

  async createGameSession(userId: number, sessionData: CreateGameSessionRequest): Promise<GameSession> {
    return gamesStore.createGameSession(this, userId, sessionData);
  }

  async updateGameSession(id: number, updates: UpdateGameSessionRequest): Promise<GameSession> {
    return gamesStore.updateGameSession(this, id, updates);
  }

  async getUserGameStats(userId: number): Promise<GameStats[]> {
    return gamesStore.getUserGameStats(this, userId);
  }

  async getGameStats(userId: number, gameType: GameType): Promise<GameStats | undefined> {
    return gamesStore.getGameStats(this, userId, gameType);
  }

  async getOrCreateGameStats(userId: number, gameType: GameType): Promise<GameStats> {
    return gamesStore.getOrCreateGameStats(this, userId, gameType);
  }

  async updateGameStats(userId: number, gameType: GameType, updates: Partial<GameStats>): Promise<GameStats> {
    return gamesStore.updateGameStats(this, userId, gameType, updates);
  }

  async getDailyGauntlet(id: number): Promise<DailyGauntlet | undefined> {
    return gamesStore.getDailyGauntlet(this, id);
  }

  async getUserDailyGauntlets(userId: number, filters?: { date?: string }): Promise<DailyGauntlet[]> {
    return gamesStore.getUserDailyGauntlets(this, userId, filters);
  }

  async getOrCreateDailyGauntlet(userId: number, date: string): Promise<DailyGauntlet> {
    return gamesStore.getOrCreateDailyGauntlet(this, userId, date);
  }

  async updateDailyGauntlet(id: number, updates: UpdateDailyGauntletRequest): Promise<DailyGauntlet> {
    return gamesStore.updateDailyGauntlet(this, id, updates);
  }

  async createGameLog(logData: Omit<GameLog, "id" | "timestamp">): Promise<GameLog> {
    return gamesStore.createGameLog(this, logData);
  }

  async getGameLogs(
    filters?: { userId?: number; sessionId?: number; gameType?: GameType; limit?: number }
  ): Promise<GameLog[]> {
    return gamesStore.getGameLogs(this, filters);
  }

  async createLeaderboardEntry(
    entryData: Omit<LeaderboardEntry, "id" | "createdAt" | "rank" | "username">
  ): Promise<LeaderboardEntry> {
    return gamesStore.createLeaderboardEntry(this, entryData);
  }

  async getLeaderboardEntries(
    filters?: {
      gameType?: GameType;
      mode?: GameMode;
      difficulty?: Difficulty;
      period?: LeaderboardPeriod;
      puzzleDate?: string;
      limit?: number;
    }
  ): Promise<{ entries: LeaderboardEntry[]; totalEntries: number }> {
    return gamesStore.getLeaderboardEntries(this, filters);
  }

  async getUserLeaderboardRank(
    userId: number,
    filters?: {
      gameType?: GameType;
      mode?: GameMode;
      difficulty?: Difficulty;
      period?: LeaderboardPeriod;
    }
  ): Promise<{ rank: number | null; entry: LeaderboardEntry | null; totalEntries: number }> {
    return gamesStore.getUserLeaderboardRank(this, userId, filters);
  }

  async deleteLeaderboardEntry(id: number): Promise<void> {
    return gamesStore.deleteLeaderboardEntry(this, id);
  }

  async deleteLeaderboardEntries(
    filters?: { userId?: number; gameType?: GameType; period?: LeaderboardPeriod }
  ): Promise<void> {
    return gamesStore.deleteLeaderboardEntries(this, filters);
  }
}
