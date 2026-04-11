import type { Express } from "express";
import { api } from "@shared/routes";
import { z } from "zod";
import type { GameType, GameMode, Difficulty } from "@shared/schema";
import { storage } from "../storage";

// Runtime validation schema for GameType route params / query strings.
// Values must match the GameType union in shared/schema.ts exactly.
const GameTypeSchema = z.enum([
  'wordle',
  'crossword',
  'wordsearch',
  'sudoku',
  'mathpuzzle',
  'memorygame',
  'minesweeper',
]);

/** Parse and validate a gameType param/query value; throws ZodError → 400 via asyncHandler. */
function parseGameType(value: unknown): GameType {
  return GameTypeSchema.parse(value) as GameType;
}
import "../games"; // Import games module to register all games
import { gameEngine } from "../games";
import { GameLogger } from "../games/logger";
import { gameWebSocketManager } from "../websocket";
import { logBackend, requireAuth, createAuditLog, requireRole, validateIdParam, requireToolPermission, asyncHandler } from "./helpers";

// Per-game-type Zod schemas for validating client-sent game state.
// Using .passthrough() to allow legitimate unknown fields while locking down
// key typed fields so clients cannot inject arbitrary shapes into storage.json.
const wordleStateSchema = z.object({
  word: z.string().min(1).max(20),
  guesses: z.array(z.string().max(20)).max(20),
  feedback: z.array(z.array(z.enum(['correct', 'wrong-position', 'wrong'])).max(20)).max(20),
  maxAttempts: z.number().int().min(1).max(20),
  wordLength: z.number().int().min(1).max(20),
}).passthrough();

const crosswordStateSchema = z.object({
  grid: z.array(z.array(z.union([z.string().max(1), z.null()]))).max(50),
  gridSize: z.number().int().min(3).max(50),
}).passthrough();

const wordsearchStateSchema = z.object({
  grid: z.array(z.array(z.string().max(1))).max(30),
  words: z.array(z.string().max(30)).max(50),
  gridSize: z.number().int().min(3).max(30),
}).passthrough();

const sudokuStateSchema = z.object({
  grid: z.array(z.array(z.union([z.number().int().min(1).max(9), z.null()]))).length(9),
  userGrid: z.array(z.array(z.union([z.number().int().min(1).max(9), z.null()]))).length(9),
  initialGrid: z.array(z.array(z.union([z.number().int().min(1).max(9), z.null()]))).length(9),
  givenNumbers: z.number().int().min(0).max(81),
}).passthrough();

const mathPuzzleStateSchema = z.object({
  equations: z.array(z.object({
    left: z.string().max(100),
    right: z.string().max(100),
    answer: z.number(),
  }).passthrough()).max(100),
  userAnswers: z.array(z.union([z.number(), z.null()])).max(100),
  currentEquation: z.number().int().min(0),
}).passthrough();

const memoryGameStateSchema = z.object({
  sequence: z.array(z.number().int().min(0).max(100)).max(200),
  userInput: z.array(z.number().int().min(0).max(100)).max(200),
  currentPosition: z.number().int().min(0),
  displayTime: z.number().int().min(100).max(10000),
  completed: z.boolean(),
  colors: z.number().int().min(2).max(20),
}).passthrough();

const minesweeperStateSchema = z.object({
  rows: z.number().int().min(1).max(50),
  cols: z.number().int().min(1).max(50),
  totalMines: z.number().int().min(1).max(2500),
  flagsPlaced: z.number().int().min(0),
  cellsRevealed: z.number().int().min(0),
  gameStarted: z.boolean(),
  firstClick: z.boolean(),
}).passthrough();

const gameStateSchemas: Record<string, z.ZodTypeAny> = {
  wordle: wordleStateSchema,
  crossword: crosswordStateSchema,
  wordsearch: wordsearchStateSchema,
  sudoku: sudokuStateSchema,
  mathpuzzle: mathPuzzleStateSchema,
  memorygame: memoryGameStateSchema,
  minesweeper: minesweeperStateSchema,
};

export function registerGamesRoutes(app: Express): void {
// ==================== Games Routes ====================

// List all available games
app.get(api.games.list.path, requireAuth, requireToolPermission("tool:wordle"), asyncHandler('GET_GAMES', async (req, res) => {
  const userId = req.session.userId!;
  logBackend('GET_GAMES', 'start', { userId });
  const games = gameEngine.getAllGames().map(game => ({
    gameType: game.gameType,
    name: game.name,
    description: game.description,
  }));
  logBackend('GET_GAMES', 'success', { count: games.length });
  res.json(games);
}));

// Get game info
app.get(api.games.info.path, requireAuth, requireToolPermission("tool:wordle"), asyncHandler('GET_GAME_INFO', async (req, res) => {
  const userId = req.session.userId!;
  const gameType = parseGameType(req.params.gameType);
  logBackend('GET_GAME_INFO', 'start', { userId, gameType });
  const game = gameEngine.getGame(gameType);
  if (!game) {
    return res.status(404).json({ message: 'Game not found' });
  }
  logBackend('GET_GAME_INFO', 'success', { gameType });
  res.json({
    gameType: game.gameType,
    name: game.name,
    description: game.description,
  });
}));

// Get practice config
app.get(api.games.practiceConfig.path, requireAuth, requireToolPermission("tool:wordle"), asyncHandler('GET_PRACTICE_CONFIG', async (req, res) => {
  const userId = req.session.userId!;
  const gameType = parseGameType(req.params.gameType);
  logBackend('GET_PRACTICE_CONFIG', 'start', { userId, gameType });
  const game = gameEngine.getGame(gameType);
  if (!game) {
    return res.status(404).json({ message: 'Game not found' });
  }
  // Return difficulty configs for all difficulty levels
  const configs = ['easy', 'medium', 'hard', 'expert'].map(diff => ({
    difficulty: diff,
    config: game.getDifficultyConfig(diff as Difficulty),
  }));
  logBackend('GET_PRACTICE_CONFIG', 'success', { gameType });
  res.json(configs);
}));

// Get word definition from Dictionary API
app.get(api.games.wordDefinition.path, requireAuth, requireToolPermission("tool:wordle"), asyncHandler('GET_WORD_DEFINITION', async (req, res) => {
  const userId = req.session.userId!;
  const word = req.params.word;
  logBackend('GET_WORD_DEFINITION', 'start', { userId, word });
  const { getWordDefinition } = await import('../games/word-api');
  const definition = await getWordDefinition(word);
  if (!definition) {
    return res.status(404).json({ message: 'Word definition not found' });
  }
  logBackend('GET_WORD_DEFINITION', 'success', { word });
  res.json(definition);
}));

// Start game session
app.post(api.games.sessions.start.path, requireAuth, requireToolPermission("tool:wordle"), asyncHandler('START_GAME_SESSION', async (req, res) => {
  const userId = req.session.userId!;
  const gameType = parseGameType(req.params.gameType);
  logBackend('START_GAME_SESSION', 'start', { userId, gameType, body: req.body });
  const input = api.games.sessions.start.input.parse(req.body);
  const session = await gameEngine.startGameSession(
    userId,
    gameType,
    input.mode,
    input.difficulty,
    input.puzzleDate,
    input.puzzleId,
    input.customSettings
  );
  await createAuditLog(userId, 'start', 'gameSession', session.id, { gameType, mode: input.mode }, req);
  logBackend('START_GAME_SESSION', 'success', { sessionId: session.id });
  res.status(201).json(session);
}));

// Get game session
app.get(api.games.sessions.get.path, requireAuth, requireToolPermission("tool:wordle"), asyncHandler('GET_GAME_SESSION', async (req, res) => {
  const userId = req.session.userId!;
  const sessionId = validateIdParam(req, res, 'sessionId');
  if (sessionId === null) return; // Error response already sent
  logBackend('GET_GAME_SESSION', 'start', { userId, sessionId });
  const session = await storage.getGameSession(sessionId);
  if (!session) {
    return res.status(404).json({ message: 'Game session not found' });
  }
  if (session.userId !== userId) {
    return res.status(403).json({ message: 'Access denied' });
  }
  logBackend('GET_GAME_SESSION', 'success', { sessionId });
  res.json(session);
}));

// Update game session (make a move)
// New flow: Client processes moves and sends updated state
// Old flow: Server processes moves (for backward compatibility)
app.put(api.games.sessions.update.path, requireAuth, requireToolPermission("tool:wordle"), asyncHandler('UPDATE_GAME_SESSION', async (req, res) => {
  const userId = req.session.userId!;
  const sessionId = validateIdParam(req, res, 'sessionId');
  if (sessionId === null) return; // Error response already sent
  logBackend('UPDATE_GAME_SESSION', 'start', { userId, sessionId, body: req.body });
  const session = await storage.getGameSession(sessionId);
  if (!session) {
    return res.status(404).json({ message: 'Game session not found' });
  }
  if (session.userId !== userId) {
    return res.status(403).json({ message: 'Access denied' });
  }
  if (session.completed) {
    return res.status(400).json({ message: 'Game session is already completed' });
  }

  // Check if client sent state directly (new flow) or move (old flow)
  const body = req.body as { move?: unknown; state?: Record<string, unknown>; guesses?: unknown[]; attempts?: number; completed?: boolean; won?: boolean; completedAt?: string | null };

  let updatedSession;
  let won = false;
  let lost = false;
  let feedback: unknown = undefined;

  if (body.state !== undefined) {
    // New flow: Client processed the move and sent updated state

    // Validate game state against per-game schema before persisting
    const stateSchema = gameStateSchemas[session.gameType];
    if (!stateSchema) {
      return res.status(400).json({ message: 'Unknown game type' });
    }
    const validatedState = stateSchema.parse(body.state);

    const updateData: {
      state: Record<string, unknown>;
      guesses?: unknown[];
      attempts?: number;
      completed?: boolean;
      won?: boolean;
      completedAt?: string | null;
    } = {
      state: validatedState,
    };

    if (body.guesses !== undefined) updateData.guesses = body.guesses;
    if (body.attempts !== undefined) updateData.attempts = body.attempts;
    if (body.completed !== undefined) updateData.completed = body.completed;
    if (body.won !== undefined) {
      updateData.won = body.won;
      won = body.won;
    }
    if (body.completedAt !== undefined) updateData.completedAt = body.completedAt;

    // Determine lost state
    lost = body.completed === true && body.won === false;

    updatedSession = await storage.updateGameSession(sessionId, updateData);
  } else if (body.move !== undefined) {
    // Old flow: Server processes the move (backward compatibility)
    const input = api.games.sessions.update.input.parse(req.body);
    try {
      const result = await gameEngine.makeMove(userId, sessionId, input.move);
      updatedSession = result.session;
      won = result.won;
      lost = result.lost;
      feedback = result.feedback;
    } catch (moveErr) {
      if (moveErr instanceof Error && moveErr.message.includes('not found')) {
        return res.status(404).json({ message: moveErr.message });
      }
      if (moveErr instanceof Error && moveErr.message.includes('Invalid move')) {
        return res.status(400).json({ message: moveErr.message });
      }
      throw moveErr; // Let asyncHandler handle unexpected errors
    }
  } else {
    return res.status(400).json({ message: 'Must provide either move or state' });
  }

  await createAuditLog(userId, 'move', 'gameSession', sessionId, { gameType: updatedSession.gameType }, req);

  // Broadcast game state update via WebSocket
  gameWebSocketManager.broadcastGameStateUpdate(sessionId, {
    session: updatedSession,
    feedback,
    won,
    lost,
  });

  // Broadcast completion if game is over
  if (won || lost) {
    const finalSession = await storage.getGameSession(sessionId);
    gameWebSocketManager.broadcastGameCompleted(sessionId, {
      won,
      attempts: updatedSession.attempts,
      duration: finalSession?.duration || null,
    });

    // Update statistics (only for daily mode)
    if (updatedSession.mode === 'daily') {
      await gameEngine.updateGameStatistics(
        userId,
        updatedSession.gameType,
        updatedSession.difficulty,
        won,
        updatedSession.attempts,
        updatedSession.mode,
        finalSession?.duration || null
      );
    }
  }

  logBackend('UPDATE_GAME_SESSION', 'success', { sessionId, won, lost });
  res.json({
    session: updatedSession,
    feedback,
    won,
    lost,
  });
}));

// List game sessions
app.get(api.games.sessions.list.path, requireAuth, requireToolPermission("tool:wordle"), asyncHandler('LIST_GAME_SESSIONS', async (req, res) => {
  const userId = req.session.userId!;
  logBackend('LIST_GAME_SESSIONS', 'start', { userId, query: req.query });
  const filters: { gameType?: GameType; mode?: GameMode; puzzleDate?: string } = {};
  if (req.query.gameType) filters.gameType = parseGameType(req.query.gameType);
  if (req.query.mode) filters.mode = req.query.mode as GameMode;
  if (req.query.puzzleDate) filters.puzzleDate = req.query.puzzleDate as string;

  const sessions = await storage.getUserGameSessions(userId, filters);
  logBackend('LIST_GAME_SESSIONS', 'success', { count: sessions.length });
  res.json(sessions);
}));

// Get hint
app.post(api.games.sessions.hint.path, requireAuth, requireToolPermission("tool:wordle"), asyncHandler('GET_GAME_HINT', async (req, res) => {
  const userId = req.session.userId!;
  const sessionId = validateIdParam(req, res, 'sessionId');
  if (sessionId === null) return; // Error response already sent
  logBackend('GET_GAME_HINT', 'start', { userId, sessionId });
  try {
    const hint = await gameEngine.getHint(userId, sessionId);
    await createAuditLog(userId, 'hint', 'gameSession', sessionId, {}, req);

    // Send hint via WebSocket to the requesting user
    gameWebSocketManager.sendHint(userId, sessionId, hint);

    logBackend('GET_GAME_HINT', 'success', { sessionId });
    res.json({ hint });
  } catch (err) {
    if (err instanceof Error && err.message.includes('not found')) {
      return res.status(404).json({ message: err.message });
    }
    throw err; // Let asyncHandler handle unexpected errors
  }
}));

// Get game statistics
app.get(api.games.stats.list.path, requireAuth, asyncHandler('GET_GAME_STATS', async (req, res) => {
  const userId = req.session.userId!;
  logBackend('GET_GAME_STATS', 'start', { userId });
  const stats = await storage.getUserGameStats(userId);
  logBackend('GET_GAME_STATS', 'success', { count: stats.length });
  res.json(stats);
}));

// Get game statistics for specific game
app.get(api.games.stats.get.path, requireAuth, asyncHandler('GET_GAME_STATS_TYPE', async (req, res) => {
  const userId = req.session.userId!;
  const gameType = parseGameType(req.params.gameType);
  logBackend('GET_GAME_STATS_TYPE', 'start', { userId, gameType });
  const stats = await storage.getGameStats(userId, gameType);
  if (!stats) {
    return res.status(404).json({ message: 'Game statistics not found' });
  }
  logBackend('GET_GAME_STATS_TYPE', 'success', { gameType });
  res.json(stats);
}));

// Get current daily gauntlet (must be before /:date route)
app.get(api.games.gauntlet.current.path, requireAuth, asyncHandler('GET_CURRENT_GAUNTLET', async (req, res) => {
  const userId = req.session.userId!;
  const today = new Date().toISOString().split('T')[0];
  logBackend('GET_CURRENT_GAUNTLET', 'start', { userId, today });
  // Ensure gauntlet exists (creates if needed)
  await storage.getOrCreateDailyGauntlet(userId, today);

  // Generate games if needed (handles race condition internally)
  await gameEngine.generateDailyGauntlet(userId, today);

  // Fetch the final gauntlet state
  const gauntlet = await storage.getOrCreateDailyGauntlet(userId, today);
  if (!gauntlet) {
    throw new Error('Failed to retrieve gauntlet');
  }

  logBackend('GET_CURRENT_GAUNTLET', 'success', { gauntletId: gauntlet.id });
  res.json(gauntlet);
}));

// Get or create daily gauntlet by date
app.get(api.games.gauntlet.get.path, requireAuth, asyncHandler('GET_DAILY_GAUNTLET', async (req, res) => {
  const userId = req.session.userId!;
  const date = req.params.date;
  logBackend('GET_DAILY_GAUNTLET', 'start', { userId, date });
  // Ensure gauntlet exists (creates if needed)
  await storage.getOrCreateDailyGauntlet(userId, date);

  // Generate games if needed (handles race condition internally)
  await gameEngine.generateDailyGauntlet(userId, date);

  // Fetch the final gauntlet state
  const gauntlet = await storage.getOrCreateDailyGauntlet(userId, date);
  if (!gauntlet) {
    throw new Error('Failed to retrieve gauntlet');
  }

  logBackend('GET_DAILY_GAUNTLET', 'success', { gauntletId: gauntlet.id });
  res.json(gauntlet);
}));

// Update daily gauntlet
app.put(api.games.gauntlet.update.path, requireAuth, asyncHandler('UPDATE_DAILY_GAUNTLET', async (req, res) => {
  const userId = req.session.userId!;
  const gauntletId = validateIdParam(req, res, 'id');
  if (gauntletId === null) return; // Error response already sent
  logBackend('UPDATE_DAILY_GAUNTLET', 'start', { userId, gauntletId, body: req.body });
  // Verify gauntlet exists and belongs to user
  const existingGauntlet = await storage.getDailyGauntlet(gauntletId);
  if (!existingGauntlet) {
    return res.status(404).json({ message: 'Daily gauntlet not found' });
  }
  if (existingGauntlet.userId !== userId) {
    return res.status(403).json({ message: 'Access denied' });
  }

  const input = api.games.gauntlet.update.input.parse(req.body);
  const gauntlet = await storage.updateDailyGauntlet(gauntletId, input);
  await createAuditLog(userId, 'update', 'dailyGauntlet', gauntletId, {}, req);
  logBackend('UPDATE_DAILY_GAUNTLET', 'success', { gauntletId });
  res.json(gauntlet);
}));

// Complete a game in daily gauntlet
app.post(api.games.gauntlet.completeGame.path, requireAuth, asyncHandler('COMPLETE_GAUNTLET_GAME', async (req, res) => {
  const userId = req.session.userId!;
  const gauntletId = validateIdParam(req, res, 'id');
  if (gauntletId === null) return; // Error response already sent
  logBackend('COMPLETE_GAUNTLET_GAME', 'start', { userId, gauntletId, body: req.body });
  // Verify gauntlet exists and belongs to user (additional check at route level)
  const existingGauntlet = await storage.getDailyGauntlet(gauntletId);
  if (!existingGauntlet) {
    return res.status(404).json({ message: 'Daily gauntlet not found' });
  }
  if (existingGauntlet.userId !== userId) {
    return res.status(403).json({ message: 'Access denied' });
  }

  const input = api.games.gauntlet.completeGame.input.parse(req.body);
  try {
    await gameEngine.completeGauntletGame(userId, gauntletId, input.gameOrder, input.won, input.attempts);
  } catch (err) {
    if (err instanceof Error && err.message.includes('not found')) {
      return res.status(404).json({ message: err.message });
    }
    if (err instanceof Error && err.message.includes('does not belong to user')) {
      return res.status(403).json({ message: err.message });
    }
    throw err; // Let asyncHandler handle unexpected errors
  }
  const gauntlet = await storage.getDailyGauntlet(gauntletId);
  if (!gauntlet) {
    return res.status(404).json({ message: 'Daily gauntlet not found' });
  }
  await createAuditLog(userId, 'complete', 'dailyGauntletGame', gauntletId, { gameOrder: input.gameOrder, won: input.won }, req);
  logBackend('COMPLETE_GAUNTLET_GAME', 'success', { gauntletId, gameOrder: input.gameOrder });
  res.json(gauntlet);
}));

// Get game logs for a session
app.get(api.games.logs.getSession.path, requireAuth, asyncHandler('GET_GAME_LOGS', async (req, res) => {
  const userId = req.session.userId!;
  const sessionId = validateIdParam(req, res, 'sessionId');
  if (sessionId === null) return; // Error response already sent
  logBackend('GET_GAME_LOGS', 'start', { userId, sessionId });
  const session = await storage.getGameSession(sessionId);
  if (!session || session.userId !== userId) {
    return res.status(404).json({ message: 'Game session not found' });
  }
  const logs = await GameLogger.getSessionLogs(sessionId);
  logBackend('GET_GAME_LOGS', 'success', { sessionId, count: logs.length });
  res.json(logs);
}));

// List game logs (admin only)
app.get(api.games.logs.list.path, requireAuth, requireRole(['admin']), asyncHandler('LIST_GAME_LOGS', async (req, res) => {
  const userId = req.session.userId!;
  logBackend('LIST_GAME_LOGS', 'start', { userId, query: req.query });
  const filters: { sessionId?: number; gameType?: GameType; limit?: number } = {};
  if (req.query.sessionId) filters.sessionId = Number(req.query.sessionId);
  if (req.query.gameType) filters.gameType = parseGameType(req.query.gameType);
  if (req.query.limit) filters.limit = Number(req.query.limit);

  const logs = await storage.getGameLogs(filters);
  logBackend('LIST_GAME_LOGS', 'success', { count: logs.length });
  res.json(logs);
}));

}
