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
  type UpdateUserPermissionsRequest
} from "@shared/schema";

export interface IStorage {
  // User operations
  getUserByUsername(username: string): Promise<User | undefined>;
  getUserById(id: number): Promise<User | undefined>;
  getUserByGoogleId(googleId: string): Promise<User | undefined>;
  getAllUsers(): Promise<User[]>;
  createUser(user: InsertUser): Promise<User>;
  createGoogleUser(googleId: string, email: string, name: string): Promise<User>;
  updateGoogleUserInfo(userId: number, email: string, name: string): Promise<User>;
  updateUserRole(userId: number, role: "admin" | "user" | "tester"): Promise<User>;
  updateUserPassword(userId: number, hashedPassword: string): Promise<User>;
  
  // User preferences
  getUserPreferences(userId: number): Promise<UserPreferences | undefined>;
  saveUserPreferences(prefs: UserPreferences): Promise<UserPreferences>;
  
  // Tool settings
  getToolSettings(userId: number, toolId: string): Promise<ToolSettings | undefined>;
  getAllToolSettings(userId: number): Promise<ToolSettings[]>;
  createToolSettings(userId: number, settings: CreateToolSettingsRequest): Promise<ToolSettings>;
  updateToolSettings(userId: number, toolId: string, settings: UpdateToolSettingsRequest): Promise<ToolSettings>;
  
  // Dashboard layouts
  getDashboardLayout(id: number): Promise<DashboardLayout | undefined>;
  getUserDashboardLayouts(userId: number): Promise<DashboardLayout[]>;
  getDefaultDashboardLayout(userId: number): Promise<DashboardLayout | undefined>;
  createDashboardLayout(userId: number, layout: CreateDashboardLayoutRequest): Promise<DashboardLayout>;
  updateDashboardLayout(id: number, layout: UpdateDashboardLayoutRequest): Promise<DashboardLayout>;
  deleteDashboardLayout(id: number): Promise<void>;
  setDefaultDashboardLayout(userId: number, layoutId: number): Promise<void>;
  
  // Item operations (now per-user)
  getItems(userId: number, search?: string): Promise<Item[]>;
  getItem(id: number): Promise<Item | undefined>;
  createItem(userId: number, item: CreateItemRequest): Promise<Item>;
  updateItem(id: number, updates: UpdateItemRequest): Promise<Item>;
  deleteItem(id: number): Promise<void>;
  
  // Audit log operations
  createAuditLog(log: Omit<AuditLog, "id" | "createdAt">): Promise<AuditLog>;
  getAuditLogs(filters?: { userId?: number; action?: string; limit?: number }): Promise<AuditLog[]>;
  
  // Finance operations
  // Accounts
  getAccounts(userId: number): Promise<Account[]>;
  getAccount(id: number): Promise<Account | undefined>;
  createAccount(userId: number, account: CreateAccountRequest): Promise<Account>;
  updateAccount(id: number, updates: UpdateAccountRequest): Promise<Account>;
  deleteAccount(id: number): Promise<void>;
  
  // Categories
  getCategory(id: number): Promise<Category | undefined>;
  getCategories(userId: number): Promise<Category[]>;
  createCategory(userId: number, category: CreateCategoryRequest): Promise<Category>;
  deleteCategory(id: number): Promise<void>;
  
  // SubCategories
  getSubCategories(userId: number, categoryId?: number): Promise<SubCategory[]>;
  createSubCategory(userId: number, subCategory: CreateSubCategoryRequest): Promise<SubCategory>;
  deleteSubCategory(id: number): Promise<void>;
  
  // Transactions
  getTransactions(userId: number, filters?: { accountId?: number; categoryId?: number; startDate?: string; endDate?: string }): Promise<Transaction[]>;
  getTransaction(id: number): Promise<Transaction | undefined>;
  createTransaction(userId: number, transaction: CreateTransactionRequest): Promise<Transaction>;
  updateTransaction(id: number, updates: UpdateTransactionRequest): Promise<Transaction>;
  deleteTransaction(id: number): Promise<void>;
  
  // Recurring Transactions
  getRecurringTransactions(userId: number): Promise<RecurringTransaction[]>;
  getRecurringTransaction(id: number): Promise<RecurringTransaction | undefined>;
  createRecurringTransaction(userId: number, recurringTransaction: CreateRecurringTransactionRequest): Promise<RecurringTransaction>;
  updateRecurringTransaction(id: number, updates: UpdateRecurringTransactionRequest): Promise<RecurringTransaction>;
  deleteRecurringTransaction(id: number): Promise<void>;
  generateTransactionsFromRecurring(userId: number): Promise<Transaction[]>;
  bulkImportBudgetData(userId: number, opts: { accounts: any[]; categories: any[]; subCategories: any[]; transactions: any[]; recurringTransactions: any[]; merge: boolean }): Promise<{ accounts: number; categories: number; subCategories: number; transactions: number; recurringTransactions: number }>;
  
  // Todos
  getTodos(userId: number): Promise<Todo[]>;
  getTodo(id: number): Promise<Todo | undefined>;
  createTodo(userId: number, todo: CreateTodoRequest): Promise<Todo>;
  updateTodo(id: number, updates: UpdateTodoRequest): Promise<Todo>;
  deleteTodo(id: number): Promise<void>;
  
  // Calendar Events
  getCalendarEvents(userId: number, filters?: { startDate?: string; endDate?: string }): Promise<CalendarEvent[]>;
  getCalendarEvent(id: number): Promise<CalendarEvent | undefined>;
  createCalendarEvent(userId: number, event: CreateCalendarEventRequest): Promise<CalendarEvent>;
  updateCalendarEvent(id: number, updates: UpdateCalendarEventRequest): Promise<CalendarEvent>;
  deleteCalendarEvent(id: number): Promise<void>;
  
  // Movies
  getMovies(userId: number): Promise<Movie[]>;
  getMovie(id: number): Promise<Movie | undefined>;
  createMovie(userId: number, movie: CreateMovieRequest): Promise<Movie>;
  updateMovie(id: number, updates: UpdateMovieRequest): Promise<Movie>;
  deleteMovie(id: number): Promise<void>;

  // Feature & tool permissions
  getUserPermissions(userId: number): Promise<FeaturePermission[]>;
  hasPermission(userId: number, feature: FeaturePermissionType): Promise<boolean>;
  grantPermission(userId: number, feature: FeaturePermissionType, grantedBy: number): Promise<FeaturePermission>;
  revokePermission(userId: number, feature: FeaturePermissionType): Promise<void>;
  updateUserPermissions(userId: number, updates: UpdateUserPermissionsRequest, grantedBy: number): Promise<FeaturePermission[]>;
  
  // Game Sessions
  getGameSession(id: number): Promise<GameSession | undefined>;
  getUserGameSessions(userId: number, filters?: { gameType?: GameType; mode?: GameMode; puzzleDate?: string }): Promise<GameSession[]>;
  createGameSession(userId: number, session: CreateGameSessionRequest): Promise<GameSession>;
  updateGameSession(id: number, updates: UpdateGameSessionRequest): Promise<GameSession>;
  
  // Game Statistics
  getUserGameStats(userId: number): Promise<GameStats[]>;
  getGameStats(userId: number, gameType: GameType): Promise<GameStats | undefined>;
  getOrCreateGameStats(userId: number, gameType: GameType): Promise<GameStats>;
  updateGameStats(userId: number, gameType: GameType, updates: Partial<GameStats>): Promise<GameStats>;
  
  // Daily Gauntlets
  getDailyGauntlet(id: number): Promise<DailyGauntlet | undefined>;
  getUserDailyGauntlets(userId: number, filters?: { date?: string }): Promise<DailyGauntlet[]>;
  getOrCreateDailyGauntlet(userId: number, date: string): Promise<DailyGauntlet>;
  updateDailyGauntlet(id: number, updates: UpdateDailyGauntletRequest): Promise<DailyGauntlet>;
  
  // Game Logs
  createGameLog(log: Omit<GameLog, "id" | "timestamp">): Promise<GameLog>;
  getGameLogs(filters?: { userId?: number; sessionId?: number; gameType?: GameType; limit?: number }): Promise<GameLog[]>;
  
  // Leaderboards
  createLeaderboardEntry(entry: Omit<LeaderboardEntry, "id" | "createdAt" | "rank" | "username">): Promise<LeaderboardEntry>;
  getLeaderboardEntries(filters?: { 
    gameType?: GameType; 
    mode?: GameMode; 
    difficulty?: Difficulty; 
    period?: LeaderboardPeriod;
    puzzleDate?: string;
    limit?: number;
  }): Promise<{ entries: LeaderboardEntry[]; totalEntries: number }>;
  getUserLeaderboardRank(userId: number, filters?: {
    gameType?: GameType;
    mode?: GameMode;
    difficulty?: Difficulty;
    period?: LeaderboardPeriod;
  }): Promise<{ rank: number | null; entry: LeaderboardEntry | null; totalEntries: number }>;
  deleteLeaderboardEntry(id: number): Promise<void>;
  deleteLeaderboardEntries(filters?: { userId?: number; gameType?: GameType; period?: LeaderboardPeriod }): Promise<void>;
  
  // Data integrity
  performIntegrityCheck(): Promise<void>;
}
