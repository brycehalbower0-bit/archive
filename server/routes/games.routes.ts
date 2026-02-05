import type { Express } from "express";
import { api } from "@shared/routes";
import { z } from "zod";
import type { GameType, GameMode, Difficulty } from "@shared/schema";
import { storage } from "../storage";
import "../games"; // Import games module to register all games
import { gameEngine } from "../games";
import { GameLogger } from "../games/logger";
import { gameWebSocketManager } from "../websocket";
import { logBackend, requireAuth, createAuditLog, requireRole, validateIdParam, requireToolPermission } from "./helpers";

export function registerGamesRoutes(app: Express): void {
// ==================== Games Routes ====================

// List all available games
app.get(api.games.list.path, requireAuth, requireToolPermission("tool:wordle"), async (req, res) => {
  const userId = req.session.userId!;
  logBackend('GET_GAMES', 'start', { userId });
  try {
    const games = gameEngine.getAllGames().map(game => ({
      gameType: game.gameType,
      name: game.name,
      description: game.description,
    }));
    logBackend('GET_GAMES', 'success', { count: games.length });
    res.json(games);
  } catch (err) {
    logBackend('GET_GAMES', 'error', { error: String(err) });
    res.status(500).json({ message: 'Server error' });
  }
});

// Get game info
app.get(api.games.info.path, requireAuth, requireToolPermission("tool:wordle"), async (req, res) => {
  const userId = req.session.userId!;
  const gameType = req.params.gameType as GameType;
  logBackend('GET_GAME_INFO', 'start', { userId, gameType });
  try {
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
  } catch (err) {
    logBackend('GET_GAME_INFO', 'error', { error: String(err) });
    res.status(500).json({ message: 'Server error' });
  }
});

// Get practice config
app.get(api.games.practiceConfig.path, requireAuth, requireToolPermission("tool:wordle"), async (req, res) => {
  const userId = req.session.userId!;
  const gameType = req.params.gameType as GameType;
  logBackend('GET_PRACTICE_CONFIG', 'start', { userId, gameType });
  try {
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
  } catch (err) {
    logBackend('GET_PRACTICE_CONFIG', 'error', { error: String(err) });
    res.status(500).json({ message: 'Server error' });
  }
});

// Get word definition from Dictionary API
app.get(api.games.wordDefinition.path, requireAuth, requireToolPermission("tool:wordle"), async (req, res) => {
  const userId = req.session.userId!;
  const word = req.params.word;
  logBackend('GET_WORD_DEFINITION', 'start', { userId, word });
  try {
    const { getWordDefinition } = await import('../games/word-api');
    const definition = await getWordDefinition(word);
    if (!definition) {
      return res.status(404).json({ message: 'Word definition not found' });
    }
    logBackend('GET_WORD_DEFINITION', 'success', { word });
    res.json(definition);
  } catch (err) {
    logBackend('GET_WORD_DEFINITION', 'error', { error: String(err) });
    res.status(500).json({ message: 'Server error' });
  }
});

// Start game session
app.post(api.games.sessions.start.path, requireAuth, requireToolPermission("tool:wordle"), async (req, res) => {
  const userId = req.session.userId!;
  const gameType = req.params.gameType as GameType;
  logBackend('START_GAME_SESSION', 'start', { userId, gameType, body: req.body });
  try {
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
  } catch (err) {
    if (err instanceof z.ZodError) {
      logBackend('START_GAME_SESSION', 'error', { validation: err.errors[0].message });
      return res.status(400).json({ message: err.errors[0].message });
    }
    logBackend('START_GAME_SESSION', 'error', { error: String(err) });
    res.status(500).json({ message: 'Server error' });
  }
});

// Get game session
app.get(api.games.sessions.get.path, requireAuth, requireToolPermission("tool:wordle"), async (req, res) => {
  const userId = req.session.userId!;
  const sessionId = validateIdParam(req, res, 'sessionId');
  if (sessionId === null) return; // Error response already sent
  logBackend('GET_GAME_SESSION', 'start', { userId, sessionId });
  try {
    const session = await storage.getGameSession(sessionId);
    if (!session) {
      return res.status(404).json({ message: 'Game session not found' });
    }
    if (session.userId !== userId) {
      return res.status(403).json({ message: 'Access denied' });
    }
    logBackend('GET_GAME_SESSION', 'success', { sessionId });
    res.json(session);
  } catch (err) {
    logBackend('GET_GAME_SESSION', 'error', { error: String(err) });
    res.status(500).json({ message: 'Server error' });
  }
});

// Update game session (make a move)
// New flow: Client processes moves and sends updated state
// Old flow: Server processes moves (for backward compatibility)
app.put(api.games.sessions.update.path, requireAuth, requireToolPermission("tool:wordle"), async (req, res) => {
  const userId = req.session.userId!;
  const sessionId = validateIdParam(req, res, 'sessionId');
  if (sessionId === null) return; // Error response already sent
  logBackend('UPDATE_GAME_SESSION', 'start', { userId, sessionId, body: req.body });
  try {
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
      const updateData: {
        state: Record<string, unknown>;
        guesses?: unknown[];
        attempts?: number;
        completed?: boolean;
        won?: boolean;
        completedAt?: string | null;
      } = {
        state: body.state,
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
      const result = await gameEngine.makeMove(userId, sessionId, input.move);
      updatedSession = result.session;
      won = result.won;
      lost = result.lost;
      feedback = result.feedback;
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
  } catch (err) {
    if (err instanceof z.ZodError) {
      logBackend('UPDATE_GAME_SESSION', 'error', { validation: err.errors[0].message });
      return res.status(400).json({ message: err.errors[0].message });
    }
    if (err instanceof Error && err.message.includes('not found')) {
      return res.status(404).json({ message: err.message });
    }
    if (err instanceof Error && err.message.includes('Invalid move')) {
      return res.status(400).json({ message: err.message });
    }
    logBackend('UPDATE_GAME_SESSION', 'error', { error: String(err) });
    res.status(500).json({ message: 'Server error' });
  }
});

// List game sessions
app.get(api.games.sessions.list.path, requireAuth, requireToolPermission("tool:wordle"), async (req, res) => {
  const userId = req.session.userId!;
  logBackend('LIST_GAME_SESSIONS', 'start', { userId, query: req.query });
  try {
    const filters: { gameType?: GameType; mode?: GameMode; puzzleDate?: string } = {};
    if (req.query.gameType) filters.gameType = req.query.gameType as GameType;
    if (req.query.mode) filters.mode = req.query.mode as GameMode;
    if (req.query.puzzleDate) filters.puzzleDate = req.query.puzzleDate as string;
    
    const sessions = await storage.getUserGameSessions(userId, filters);
    logBackend('LIST_GAME_SESSIONS', 'success', { count: sessions.length });
    res.json(sessions);
  } catch (err) {
    logBackend('LIST_GAME_SESSIONS', 'error', { error: String(err) });
    res.status(500).json({ message: 'Server error' });
  }
});

// Get hint
app.post(api.games.sessions.hint.path, requireAuth, requireToolPermission("tool:wordle"), async (req, res) => {
  const userId = req.session.userId!;
  const sessionId = Number(req.params.sessionId);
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
    logBackend('GET_GAME_HINT', 'error', { error: String(err) });
    res.status(500).json({ message: 'Server error' });
  }
});

// Get game statistics
app.get(api.games.stats.list.path, requireAuth, async (req, res) => {
  const userId = req.session.userId!;
  logBackend('GET_GAME_STATS', 'start', { userId });
  try {
    const stats = await storage.getUserGameStats(userId);
    logBackend('GET_GAME_STATS', 'success', { count: stats.length });
    res.json(stats);
  } catch (err) {
    logBackend('GET_GAME_STATS', 'error', { error: String(err) });
    res.status(500).json({ message: 'Server error' });
  }
});

// Get game statistics for specific game
app.get(api.games.stats.get.path, requireAuth, async (req, res) => {
  const userId = req.session.userId!;
  const gameType = req.params.gameType as GameType;
  logBackend('GET_GAME_STATS_TYPE', 'start', { userId, gameType });
  try {
    const stats = await storage.getGameStats(userId, gameType);
    if (!stats) {
      return res.status(404).json({ message: 'Game statistics not found' });
    }
    logBackend('GET_GAME_STATS_TYPE', 'success', { gameType });
    res.json(stats);
  } catch (err) {
    logBackend('GET_GAME_STATS_TYPE', 'error', { error: String(err) });
    res.status(500).json({ message: 'Server error' });
  }
});

// Get current daily gauntlet (must be before /:date route)
app.get(api.games.gauntlet.current.path, requireAuth, async (req, res) => {
  const userId = req.session.userId!;
  const today = new Date().toISOString().split('T')[0];
  logBackend('GET_CURRENT_GAUNTLET', 'start', { userId, today });
  try {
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
  } catch (err) {
    logBackend('GET_CURRENT_GAUNTLET', 'error', { error: String(err) });
    res.status(500).json({ message: 'Server error' });
  }
});

// Get or create daily gauntlet by date
app.get(api.games.gauntlet.get.path, requireAuth, async (req, res) => {
  const userId = req.session.userId!;
  const date = req.params.date;
  logBackend('GET_DAILY_GAUNTLET', 'start', { userId, date });
  try {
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
  } catch (err) {
    logBackend('GET_DAILY_GAUNTLET', 'error', { error: String(err) });
    res.status(500).json({ message: 'Server error' });
  }
});

// Update daily gauntlet
app.put(api.games.gauntlet.update.path, requireAuth, async (req, res) => {
  const userId = req.session.userId!;
  const gauntletId = Number(req.params.id);
  logBackend('UPDATE_DAILY_GAUNTLET', 'start', { userId, gauntletId, body: req.body });
  try {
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
  } catch (err) {
    if (err instanceof z.ZodError) {
      logBackend('UPDATE_DAILY_GAUNTLET', 'error', { validation: err.errors[0].message });
      return res.status(400).json({ message: err.errors[0].message });
    }
    if (err instanceof Error && err.message.includes('not found')) {
      return res.status(404).json({ message: err.message });
    }
    logBackend('UPDATE_DAILY_GAUNTLET', 'error', { error: String(err) });
    res.status(500).json({ message: 'Server error' });
  }
});

// Complete a game in daily gauntlet
app.post(api.games.gauntlet.completeGame.path, requireAuth, async (req, res) => {
  const userId = req.session.userId!;
  const gauntletId = Number(req.params.id);
  logBackend('COMPLETE_GAUNTLET_GAME', 'start', { userId, gauntletId, body: req.body });
  try {
    // Verify gauntlet exists and belongs to user (additional check at route level)
    const existingGauntlet = await storage.getDailyGauntlet(gauntletId);
    if (!existingGauntlet) {
      return res.status(404).json({ message: 'Daily gauntlet not found' });
    }
    if (existingGauntlet.userId !== userId) {
      return res.status(403).json({ message: 'Access denied' });
    }
    
    const input = api.games.gauntlet.completeGame.input.parse(req.body);
    await gameEngine.completeGauntletGame(userId, gauntletId, input.gameOrder, input.won, input.attempts);
    const gauntlet = await storage.getDailyGauntlet(gauntletId);
    if (!gauntlet) {
      return res.status(404).json({ message: 'Daily gauntlet not found' });
    }
    await createAuditLog(userId, 'complete', 'dailyGauntletGame', gauntletId, { gameOrder: input.gameOrder, won: input.won }, req);
    logBackend('COMPLETE_GAUNTLET_GAME', 'success', { gauntletId, gameOrder: input.gameOrder });
    res.json(gauntlet);
  } catch (err) {
    if (err instanceof z.ZodError) {
      logBackend('COMPLETE_GAUNTLET_GAME', 'error', { validation: err.errors[0].message });
      return res.status(400).json({ message: err.errors[0].message });
    }
    if (err instanceof Error && err.message.includes('not found')) {
      return res.status(404).json({ message: err.message });
    }
    if (err instanceof Error && err.message.includes('does not belong to user')) {
      return res.status(403).json({ message: err.message });
    }
    logBackend('COMPLETE_GAUNTLET_GAME', 'error', { error: String(err) });
    res.status(500).json({ message: 'Server error' });
  }
});

// Get game logs for a session
app.get(api.games.logs.getSession.path, requireAuth, async (req, res) => {
  const userId = req.session.userId!;
  const sessionId = Number(req.params.sessionId);
  logBackend('GET_GAME_LOGS', 'start', { userId, sessionId });
  try {
    const session = await storage.getGameSession(sessionId);
    if (!session || session.userId !== userId) {
      return res.status(404).json({ message: 'Game session not found' });
    }
    const logs = await GameLogger.getSessionLogs(sessionId);
    logBackend('GET_GAME_LOGS', 'success', { sessionId, count: logs.length });
    res.json(logs);
  } catch (err) {
    logBackend('GET_GAME_LOGS', 'error', { error: String(err) });
    res.status(500).json({ message: 'Server error' });
  }
});

// List game logs (admin only)
app.get(api.games.logs.list.path, requireAuth, requireRole(['admin']), async (req, res) => {
  const userId = req.session.userId!;
  logBackend('LIST_GAME_LOGS', 'start', { userId, query: req.query });
  try {
    const filters: { sessionId?: number; gameType?: GameType; limit?: number } = {};
    if (req.query.sessionId) filters.sessionId = Number(req.query.sessionId);
    if (req.query.gameType) filters.gameType = req.query.gameType as GameType;
    if (req.query.limit) filters.limit = Number(req.query.limit);
    
    const logs = await storage.getGameLogs(filters);
    logBackend('LIST_GAME_LOGS', 'success', { count: logs.length });
    res.json(logs);
  } catch (err) {
    logBackend('LIST_GAME_LOGS', 'error', { error: String(err) });
    res.status(500).json({ message: 'Server error' });
  }
});

}