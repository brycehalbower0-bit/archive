import { z, type ZodType } from "zod";

export type UserRole = "admin" | "user" | "tester";

export interface User {
  id: number;
  username: string;
  password: string;
  googleId?: string;
  email?: string;
  role: UserRole;
  createdAt: Date;
}

export interface AuditLog {
  id: number;
  userId: number;
  action: string;
  resource: string;
  resourceId?: number;
  details?: Record<string, unknown>;
  ipAddress?: string;
  userAgent?: string;
  createdAt: Date;
}

export interface UserPreferences {
  userId: number;
  themeMode: "light" | "dark" | "system";
  uiScale: "small" | "medium" | "large";
  language: "en" | "de" | "es";
  customColors: {
    primary?: string;
    accent?: string;
    background?: string;
  } | null;
}

export interface ToolSettings {
  id: number;
  userId: number;
  toolId: string; // 'budget', 'inventory', 'calendar', 'todo', 'games'
  settings: Record<string, unknown>; // Tool-specific settings
  updatedAt: Date;
}

export interface DashboardLayout {
  id: number;
  userId: number;
  name: string; // Layout name/preset
  widgets: Array<{
    id: string;
    widgetId: string; // Reference to widget definition ID
    toolId: string;
    props: Record<string, unknown>;
    position: {
      row: number;
      col: number;
      width: number;
      height: number;
    };
  }>;
  columns: number; // Grid columns (responsive)
  isDefault: boolean;
  createdAt: Date;
  updatedAt: Date;
}

// Feature & tool permission schemas
export const featurePermissionTypes = [
  "uiStyle:notebook",
  "uiStyle:magic-amber",
  "feature:customColors",
  "feature:transitions",
  "feature:notebookPreferences",
  "feature:themeInspector",
  "tool:inventory",
  "tool:budget",
  "tool:calendar",
  "tool:todo",
  "tool:wordle",
  "tool:sudoku",
  "tool:crossword",
  "tool:wordsearch",
  "tool:mathpuzzle",
  "tool:memorygame",
  "tool:minesweeper",
  "tool:funnies",
] as const;

export type FeaturePermissionType = (typeof featurePermissionTypes)[number];

export interface FeaturePermission {
  id: number;
  userId: number;
  feature: FeaturePermissionType;
  granted: boolean;
  grantedBy: number;
  grantedAt: string;
  createdAt: string;
  updatedAt: string;
}

export interface Item {
  id: number;
  userId: number;
  userAssignedId: string;
  name: string;
  description: string | null;
  tags: string[];
  quantity: number;
  condition: string | null;
  location: string | null;
  imageUrl: string | null;
  replenishmentLink: string | null;
  acquiredAt: string | null;
  disposedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export const insertUserSchema = z.object({
  username: z.string().min(1),
  password: z.string().min(1),
  role: z.enum(["admin", "user", "tester"]).default("user"),
});

export const loginSchema = z.object({
  username: z.string().min(1),
  password: z.string().min(1),
});

export const insertItemSchema = z.object({
  userAssignedId: z.string().min(1),
  name: z.string().min(1),
  description: z.string().nullable().optional(),
  tags: z.array(z.string()).default([]),
  quantity: z.number().int().min(0).default(0),
  condition: z.string().nullable().optional(),
  location: z.string().nullable().optional(),
  imageUrl: z.string().nullable().optional(),
  replenishmentLink: z.string().url().or(z.literal("")).nullable().optional(),
  acquiredAt: z.string().nullable().optional(),
  disposedAt: z.string().nullable().optional(),
});

export const updateItemSchema = z.object({
  userAssignedId: z.string().min(1).optional(),
  name: z.string().min(1).optional(),
  description: z.string().nullable().optional(),
  tags: z.array(z.string()).optional(),
  quantity: z.number().int().min(0).optional(),
  condition: z.string().nullable().optional(),
  location: z.string().nullable().optional(),
  imageUrl: z.string().nullable().optional(),
  replenishmentLink: z.string().url().or(z.literal("")).nullable().optional(),
  acquiredAt: z.string().nullable().optional(),
  disposedAt: z.string().nullable().optional(),
});

// Finance/Budgeting schemas
export interface Account {
  id: number;
  userId: number;
  name: string;
  balance: number;
  createdAt: string;
  updatedAt: string;
}

export interface Category {
  id: number;
  userId: number;
  name: string;
  type: 'income' | 'expense'; // Type of category
  createdAt: string;
}

export interface SubCategory {
  id: number;
  userId: number;
  categoryId: number;
  name: string;
  createdAt: string;
}

export interface Transaction {
  id: number;
  userId: number;
  accountId: number;
  amount: number; // Negative for expenses, positive for income
  description: string;
  categoryId: number | null;
  subCategoryId: number | null;
  tags: string[];
  date: string;
  createdAt: string;
  updatedAt: string;
}

export interface RecurringTransaction {
  id: number;
  userId: number;
  accountId: number;
  amount: number; // Negative for expenses, positive for income
  description: string;
  categoryId: number | null;
  subCategoryId: number | null;
  frequency: 'daily' | 'weekly' | 'monthly' | 'yearly';
  startDate: string;
  endDate: string | null; // null for indefinite
  nextDueDate: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export const insertAccountSchema = z.object({
  name: z.string().min(1),
  balance: z.number(),
});

export const updateAccountSchema = z.object({
  name: z.string().min(1).optional(),
  balance: z.number().optional(),
});

export const insertCategorySchema = z.object({
  name: z.string().min(1),
  type: z.enum(['income', 'expense']).default('expense'),
});

export const insertSubCategorySchema = z.object({
  categoryId: z.number().int().min(1),
  name: z.string().min(1),
});

export const insertTransactionSchema = z.object({
  accountId: z.number().int().min(1),
  amount: z.number(),
  description: z.string().min(1),
  categoryId: z.number().int().nullable().optional(),
  subCategoryId: z.number().int().nullable().optional(),
  tags: z.array(z.string()).default([]),
  date: z.string(),
});

export const updateTransactionSchema = z.object({
  accountId: z.number().int().min(1).optional(),
  amount: z.number().optional(),
  description: z.string().min(1).optional(),
  categoryId: z.number().int().nullable().optional(),
  subCategoryId: z.number().int().nullable().optional(),
  tags: z.array(z.string()).optional(),
  date: z.string().optional(),
});

export const insertRecurringTransactionSchema = z.object({
  accountId: z.number().int().min(1),
  amount: z.number(),
  description: z.string().min(1),
  categoryId: z.number().int().nullable().optional(),
  subCategoryId: z.number().int().nullable().optional(),
  frequency: z.enum(['daily', 'weekly', 'monthly', 'yearly']),
  startDate: z.string(),
  endDate: z.string().nullable().optional(),
  nextDueDate: z.string(),
  isActive: z.boolean().default(true),
});

export const updateRecurringTransactionSchema = z.object({
  accountId: z.number().int().min(1).optional(),
  amount: z.number().optional(),
  description: z.string().min(1).optional(),
  categoryId: z.number().int().nullable().optional(),
  subCategoryId: z.number().int().nullable().optional(),
  frequency: z.enum(['daily', 'weekly', 'monthly', 'yearly']).optional(),
  startDate: z.string().optional(),
  endDate: z.string().nullable().optional(),
  nextDueDate: z.string().optional(),
  isActive: z.boolean().optional(),
});

// Todo List schemas
export interface Todo {
  id: number;
  userId: number;
  title: string;
  description: string | null;
  completed: boolean;
  priority: 'low' | 'medium' | 'high';
  dueDate: string | null;
  createdAt: string;
  updatedAt: string;
}

export const insertTodoSchema = z.object({
  title: z.string().min(1),
  description: z.string().nullable().optional(),
  priority: z.enum(['low', 'medium', 'high']).default('medium'),
  dueDate: z.string().nullable().optional(),
  completed: z.boolean().default(false),
});

export const updateTodoSchema = z.object({
  title: z.string().min(1).optional(),
  description: z.string().nullable().optional(),
  priority: z.enum(['low', 'medium', 'high']).optional(),
  dueDate: z.string().nullable().optional(),
  completed: z.boolean().optional(),
});

// Calendar Event schemas
export interface CalendarEvent {
  id: number;
  userId: number;
  title: string;
  description: string | null;
  date: string; // ISO date string (YYYY-MM-DD)
  time: string | null; // Time string (HH:MM format)
  createdAt: string;
  updatedAt: string;
}

export const insertCalendarEventSchema = z.object({
  title: z.string().min(1),
  description: z.string().nullable().optional(),
  date: z.string(), // ISO date string
  time: z.string().nullable().optional(), // Time string
});

export const updateCalendarEventSchema = z.object({
  title: z.string().min(1).optional(),
  description: z.string().nullable().optional(),
  date: z.string().optional(),
  time: z.string().nullable().optional(),
});

// Games schemas
export type GameType = 'wordle' | 'crossword' | 'wordsearch' | 'sudoku' | 'mathpuzzle' | 'memorygame' | 'minesweeper';
export type GameMode = 'daily' | 'practice' | 'gauntlet';
export type Difficulty = 'easy' | 'medium' | 'hard' | 'expert';

export interface GameSession {
  id: number;
  userId: number;
  gameType: GameType;
  mode: GameMode;
  difficulty: Difficulty;
  puzzleDate: string; // YYYY-MM-DD for daily puzzles
  puzzleId: string; // Unique ID for this specific puzzle
  state: Record<string, unknown>; // Game-specific state (JSON)
  guesses: unknown[]; // Game-specific guess history
  completed: boolean;
  won: boolean;
  attempts: number;
  maxAttempts: number;
  startedAt: string;
  completedAt: string | null;
  duration: number | null; // Duration in seconds
  createdAt: string;
  updatedAt: string;
}

export interface GameStats {
  id: number;
  userId: number;
  gameType: GameType;
  totalGames: number;
  gamesWon: number;
  currentStreak: number;
  maxStreak: number;
  lastPlayedDate: string | null;
  lastWonDate: string | null;
  averageAttempts: number;
  averageTime: number | null; // Average completion time in seconds
  bestTime: number | null; // Best (fastest) completion time in seconds
  totalTime: number; // Total time spent playing in seconds
  difficultyStats: Record<Difficulty, {
    gamesPlayed: number;
    gamesWon: number;
    averageAttempts: number;
    averageTime: number | null;
    bestTime: number | null;
  }>;
  updatedAt: string;
}

export interface DailyGauntlet {
  id: number;
  userId: number;
  date: string; // YYYY-MM-DD
  games: Array<{
    gameType: GameType;
    puzzleId: string;
    difficulty: Difficulty;
    order: number; // 0-3
    completed: boolean;
    won: boolean;
    attempts: number;
    state: Record<string, unknown>;
  }>;
  completed: boolean;
  gamesCompleted: number; // 0-4
  startedAt: string;
  completedAt: string | null;
}

export interface GameLog {
  id: number;
  userId: number;
  sessionId: number;
  gameType: GameType;
  action: string; // 'start', 'guess', 'hint', 'complete', 'abandon'
  details: Record<string, unknown>;
  timestamp: string;
}

export interface LeaderboardEntry {
  id: number;
  userId: number;
  username: string;
  gameType: GameType;
  mode: GameMode;
  difficulty: Difficulty;
  puzzleDate?: string; // For daily/weekly/monthly leaderboards
  score: number; // Calculated score (attempts + time based)
  attempts: number;
  duration: number | null; // Duration in seconds
  won: boolean;
  rank?: number; // Calculated rank (1-based)
  submittedAt: string;
  createdAt: string;
}

export interface LeaderboardSubmission {
  sessionId: number;
  optIn: boolean; // User choice to submit to leaderboard
}

export type LeaderboardPeriod = 'daily' | 'weekly' | 'monthly' | 'all-time';

export const insertGameSessionSchema = z.object({
  gameType: z.enum(['wordle', 'crossword', 'wordsearch', 'sudoku', 'mathpuzzle', 'memorygame', 'minesweeper']),
  mode: z.enum(['daily', 'practice', 'gauntlet']),
  difficulty: z.enum(['easy', 'medium', 'hard', 'expert']),
  puzzleDate: z.string().optional(), // For daily mode
  puzzleId: z.string().optional(), // Auto-generated if not provided
  maxAttempts: z.number().int().min(1).optional(),
  // Custom game settings (game-specific, optional)
  customSettings: z.record(z.unknown()).optional(),
});

export const updateGameSessionSchema = z.object({
  state: z.record(z.unknown()).optional(),
  guesses: z.array(z.unknown()).optional(),
  completed: z.boolean().optional(),
  won: z.boolean().optional(),
  attempts: z.number().int().min(0).optional(),
  completedAt: z.string().nullable().optional(),
  duration: z.number().int().min(0).nullable().optional(),
});

export const createGameMoveSchema = z.object({
  move: z.unknown(), // Game-specific move data
});

export const updateDailyGauntletSchema = z.object({
  games: z.array(z.object({
    gameType: z.enum(['wordle', 'crossword', 'wordsearch', 'sudoku', 'mathpuzzle', 'memorygame', 'minesweeper']),
    puzzleId: z.string(),
    difficulty: z.enum(['easy', 'medium', 'hard', 'expert']),
    order: z.number().int().min(0).max(3),
    completed: z.boolean(),
    won: z.boolean(),
    attempts: z.number().int().min(0),
    state: z.record(z.unknown()),
  })).optional(),
  completed: z.boolean().optional(),
  gamesCompleted: z.number().int().min(0).max(4).optional(),
  completedAt: z.string().nullable().optional(),
});

export const insertToolSettingsSchema = z.object({
  toolId: z.string().min(1),
  settings: z.record(z.unknown()),
});

export const updateToolSettingsSchema = z.object({
  settings: z.record(z.unknown()),
});

export const insertDashboardLayoutSchema = z.object({
  name: z.string().min(1),
  widgets: z.array(z.object({
    id: z.string(),
    widgetId: z.string(),
    toolId: z.string(),
    props: z.record(z.unknown()),
    position: z.object({
      row: z.number().int().min(0),
      col: z.number().int().min(0),
      width: z.number().int().min(1).max(12),
      height: z.number().int().min(1),
    }),
  })),
  columns: z.number().int().min(1).max(12).default(12),
  isDefault: z.boolean().default(false),
});

export const updateDashboardLayoutSchema = z.object({
  name: z.string().min(1).optional(),
  widgets: z.array(z.object({
    id: z.string(),
    widgetId: z.string(),
    toolId: z.string(),
    props: z.record(z.unknown()),
    position: z.object({
      row: z.number().int().min(0),
      col: z.number().int().min(0),
      width: z.number().int().min(1).max(12),
      height: z.number().int().min(1),
    }),
  })).optional(),
  columns: z.number().int().min(1).max(12).optional(),
  isDefault: z.boolean().optional(),
});

export type InsertUser = z.infer<typeof insertUserSchema>;
export type LoginRequest = z.infer<typeof loginSchema>;
export type InsertItem = z.infer<typeof insertItemSchema>;
export type CreateItemRequest = InsertItem;
export type UpdateItemRequest = z.infer<typeof updateItemSchema>;
export type CreateAccountRequest = z.infer<typeof insertAccountSchema>;
export type UpdateAccountRequest = z.infer<typeof updateAccountSchema>;
export type CreateCategoryRequest = z.infer<typeof insertCategorySchema>;
export type CreateSubCategoryRequest = z.infer<typeof insertSubCategorySchema>;
export type CreateTransactionRequest = z.infer<typeof insertTransactionSchema>;
export type UpdateTransactionRequest = z.infer<typeof updateTransactionSchema>;
export type CreateRecurringTransactionRequest = z.infer<typeof insertRecurringTransactionSchema>;
export type UpdateRecurringTransactionRequest = z.infer<typeof updateRecurringTransactionSchema>;
export type CreateTodoRequest = z.infer<typeof insertTodoSchema>;
export type UpdateTodoRequest = z.infer<typeof updateTodoSchema>;
export type CreateCalendarEventRequest = z.infer<typeof insertCalendarEventSchema>;
export type UpdateCalendarEventRequest = z.infer<typeof updateCalendarEventSchema>;
export type CreateGameSessionRequest = z.infer<typeof insertGameSessionSchema>;
export type UpdateGameSessionRequest = z.infer<typeof updateGameSessionSchema>;
export type CreateGameMoveRequest = z.infer<typeof createGameMoveSchema>;
export type UpdateDailyGauntletRequest = z.infer<typeof updateDailyGauntletSchema>;
export type CreateToolSettingsRequest = z.infer<typeof insertToolSettingsSchema>;
export type UpdateToolSettingsRequest = z.infer<typeof updateToolSettingsSchema>;
export type CreateDashboardLayoutRequest = z.infer<typeof insertDashboardLayoutSchema>;
export type UpdateDashboardLayoutRequest = z.infer<typeof updateDashboardLayoutSchema>;

export interface Movie {
  id: number;
  userId: number;
  name: string;
  type: string; // "M" or "TV"
  ranking: string | null;
  date: string | null;
  genre: string | null;
  comment: string | null;
  createdAt: string;
  updatedAt: string;
}

export const insertMovieSchema = z.object({
  name: z.string().min(1),
  type: z.string().min(1),
  ranking: z.string().nullable().optional(),
  date: z.string().nullable().optional(),
  genre: z.string().nullable().optional(),
  comment: z.string().nullable().optional(),
});

export const updateMovieSchema = z.object({
  name: z.string().min(1).optional(),
  type: z.string().min(1).optional(),
  ranking: z.string().nullable().optional(),
  date: z.string().nullable().optional(),
  genre: z.string().nullable().optional(),
  comment: z.string().nullable().optional(),
});

export type CreateMovieRequest = z.infer<typeof insertMovieSchema>;
export type UpdateMovieRequest = z.infer<typeof updateMovieSchema>;

export type CreateToolSettingsRequest = z.infer<typeof insertToolSettingsSchema>;
export type UpdateToolSettingsRequest = z.infer<typeof updateToolSettingsSchema>;
export type CreateDashboardLayoutRequest = z.infer<typeof insertDashboardLayoutSchema>;
export type UpdateDashboardLayoutRequest = z.infer<typeof updateDashboardLayoutSchema>;

// Permissions update schema
export interface UpdateUserPermissionsRequest {
  permissions: Record<FeaturePermissionType, boolean>;
}

export const updateUserPermissionsSchema: ZodType<UpdateUserPermissionsRequest> = z.object({
  permissions: z.record(z.boolean()),
});