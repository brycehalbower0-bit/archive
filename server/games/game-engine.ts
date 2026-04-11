import type { GameType, GameMode, Difficulty, GameSession, GameStats, CreateGameSessionRequest, UpdateGameSessionRequest } from "@shared/schema";
import type { IGame, GameState, GamePuzzle, MoveValidationResult, MoveResult } from "./game.interface";
import { storage } from "../storage";
import { GameLogger } from "./logger";
import { getDifficultyConfig, getNextGauntletDifficulty } from "./difficulty";

import { logger } from '../lib/logger';
/**
 * Game engine - central router for game operations.
 * Handles puzzle generation, state management, and logging.
 */
export class GameEngine {
  private games: Map<GameType, IGame> = new Map();
  // Lock set to prevent concurrent gauntlet generation for the same user/date
  private gauntletGenerationLocks: Set<string> = new Set();
  
  /**
   * Register a game implementation.
   */
  registerGame(game: IGame): void {
    this.games.set(game.gameType, game);
    logger.info(`[GAME_ENGINE] Registered game: ${game.gameType} - ${game.name}`);
  }
  
  /**
   * Get a registered game.
   */
  getGame(gameType: GameType): IGame | undefined {
    return this.games.get(gameType);
  }
  
  /**
   * Check if a game type is registered.
   */
  hasGame(gameType: GameType): boolean {
    return this.games.has(gameType);
  }
  
  /**
   * Get all registered games.
   */
  getAllGames(): IGame[] {
    return Array.from(this.games.values());
  }
  
  /**
   * Start a new game session.
   */
  async startGameSession(
    userId: number,
    gameType: GameType,
    mode: GameMode,
    difficulty: Difficulty,
    puzzleDate?: string,
    puzzleId?: string,
    customSettings?: Record<string, unknown>
  ): Promise<GameSession> {
    const game = this.getGame(gameType);
    if (!game) {
      throw new Error(`Game type ${gameType} is not registered`);
    }
    
    // For practice mode, always create a new session (never reuse)
    // For daily mode, check if a session already exists for today
    if (mode === 'daily') {
      const date = puzzleDate || new Date().toISOString().split('T')[0];
      puzzleId = puzzleId || `${gameType}-${date}`;
      
      // Check for existing daily session
      const existingSessions = await storage.getUserGameSessions(userId, {
        gameType,
        mode: 'daily',
        puzzleDate: date,
      });
      
      // Only reuse if session is not completed
      const incompleteSession = existingSessions.find(s => !s.completed);
      if (incompleteSession) {
        return incompleteSession;
      }
    } else if (mode === 'practice') {
      // Practice mode: Always generate a completely new random puzzle ID
      // Never reuse sessions - each practice game is independent
      const randomBytes = Array.from({ length: 8 }, () => 
        Math.floor(Math.random() * 256).toString(16).padStart(2, '0')
      ).join('');
      puzzleId = `${gameType}-practice-${Date.now()}-${randomBytes}-${Math.random().toString(36).substring(2, 15)}`;
    } else if (!puzzleId) {
      // Gauntlet or other modes - use provided puzzleId or generate unique one
      const randomBytes = Array.from({ length: 8 }, () => 
        Math.floor(Math.random() * 256).toString(16).padStart(2, '0')
      ).join('');
      puzzleId = `${gameType}-${mode}-${Date.now()}-${randomBytes}`;
    }
    
    // Generate puzzle (will be different each time for practice mode)
    // Pass custom settings to puzzle generation for Minesweeper winnability checking
    const puzzle = await game.generatePuzzle(puzzleId, difficulty, customSettings);
    
    // Get difficulty config to determine max attempts
    const difficultyConfig = game.getDifficultyConfig(difficulty);
    const maxAttempts = (difficultyConfig.params.maxAttempts as number) || 6;
    
    // Get initial state (pass custom settings for Minesweeper)
    const initialState = game.getInitialState(puzzle, customSettings);
    
    // Create session
    const sessionData: CreateGameSessionRequest = {
      gameType,
      mode,
      difficulty,
      puzzleDate: mode === 'daily' ? (puzzleDate || new Date().toISOString().split('T')[0]) : undefined,
      puzzleId: puzzle.puzzleId,
      maxAttempts,
    };
    
    const session = await storage.createGameSession(userId, sessionData);
    
    // Update session with initial state
    const updatedSession = await storage.updateGameSession(session.id, {
      state: initialState,
    });
    
    // Log game start
    await GameLogger.logStart(userId, session.id, gameType, {
      mode,
      difficulty,
      puzzleId: puzzle.puzzleId,
    });
    
    return updatedSession;
  }
  
  /**
   * Make a move in a game session.
   */
  async makeMove(
    userId: number,
    sessionId: number,
    move: unknown
  ): Promise<{ session: GameSession; feedback?: unknown; won: boolean; lost: boolean }> {
    const session = await storage.getGameSession(sessionId);
    if (!session) {
      throw new Error(`Game session ${sessionId} not found`);
    }
    
    if (session.userId !== userId) {
      throw new Error(`Game session ${sessionId} does not belong to user ${userId}`);
    }
    
    if (session.completed) {
      throw new Error(`Game session ${sessionId} is already completed`);
    }
    
    const game = this.getGame(session.gameType);
    if (!game) {
      throw new Error(`Game type ${session.gameType} is not registered`);
    }
    
    // Validate move
    const validation = await game.validateMove(session.state, move);
    if (!validation.valid) {
      throw new Error(validation.error || 'Invalid move');
    }
    
    // Process move
    const result = game.processMove(session.state, move);
    
    // Update session
    const shouldStoreGuesses = session.gameType !== 'minesweeper';
    const updatedGuesses = shouldStoreGuesses
      ? [...(session.guesses || []), move]
      : (session.guesses || []);
    const updatedAttempts = session.attempts + 1;
    
    // Check win/loss
    const won = result.won !== undefined ? result.won : game.checkWin(result.newState);
    const lost = result.lost !== undefined ? result.lost : (updatedAttempts >= session.maxAttempts && !won);
    
    const updateData: UpdateGameSessionRequest = {
      state: result.newState,
      guesses: updatedGuesses,
      attempts: updatedAttempts,
      completed: won || lost,
      won: won && !lost,
      completedAt: (won || lost) ? new Date().toISOString() : null,
    };
    
    const updatedSession = await storage.updateGameSession(sessionId, updateData);
    
    // Log move
    const logDetails: {
      guess: unknown;
      attemptNumber: number;
      feedback?: unknown;
      stateBefore?: unknown;
    } = {
      guess: move,
      attemptNumber: updatedAttempts,
      feedback: result.feedback,
    };

    // Avoid logging large state snapshots for minesweeper to keep game routes fast.
    if (session.gameType !== 'minesweeper') {
      logDetails.stateBefore = session.state;
    }

    const logPromise = GameLogger.logGuess(userId, sessionId, session.gameType, logDetails);
    if (session.gameType === 'minesweeper') {
      logPromise.catch((error) => {
        logger.error('[GAME_ENGINE] Failed to log minesweeper move:', error);
      });
    } else {
      await logPromise;
    }
    
    // If game is complete, update statistics
    if (won || lost) {
      // Get the updated session to retrieve duration
      const finalSession = await storage.getGameSession(sessionId);
      const duration = finalSession?.duration || null;
      await this.updateGameStatistics(userId, session.gameType, session.difficulty, won, updatedAttempts, session.mode, duration);
      await GameLogger.logComplete(userId, sessionId, session.gameType, {
        won,
        attempts: updatedAttempts,
        duration,
        finalState: result.newState,
      });
    }
    
    return {
      session: updatedSession,
      feedback: result.feedback,
      won,
      lost,
    };
  }
  
  /**
   * Get a hint for the current game state.
   */
  async getHint(userId: number, sessionId: number): Promise<unknown> {
    const session = await storage.getGameSession(sessionId);
    if (!session) {
      throw new Error(`Game session ${sessionId} not found`);
    }
    
    if (session.userId !== userId) {
      throw new Error(`Game session ${sessionId} does not belong to user ${userId}`);
    }
    
    if (session.completed) {
      throw new Error(`Game session ${sessionId} is already completed`);
    }
    
    const game = this.getGame(session.gameType);
    if (!game) {
      throw new Error(`Game type ${session.gameType} is not registered`);
    }
    
    const hint = game.getHint(session.state);
    if (!hint) {
      throw new Error(`Hints are not available for this game or state`);
    }
    
    // Log hint request
    await GameLogger.logHint(userId, sessionId, session.gameType, { hint });
    
    return hint;
  }
  
  /**
   * Update game statistics after a game is completed.
   */
  async updateGameStatistics(
    userId: number,
    gameType: GameType,
    difficulty: Difficulty,
    won: boolean,
    attempts: number,
    mode: GameMode,
    duration: number | null
  ): Promise<void> {
    // Only update stats for daily mode (practice mode doesn't affect streaks)
    if (mode !== 'daily') {
      return;
    }
    
    const stats = await storage.getOrCreateGameStats(userId, gameType);
    const today = new Date().toISOString().split('T')[0];
    
    // Update basic stats
    stats.totalGames += 1;
    if (won) {
      stats.gamesWon += 1;
    }
    
    // Update timing stats if duration is available
    if (duration !== null && duration > 0) {
      stats.totalTime += duration;
      
      if (won) {
        // Update average time for wins
        // Defensive check: ensure gamesWon > 0 to prevent division by zero
        if (stats.gamesWon > 0) {
          const totalTime = (stats.averageTime || 0) * (stats.gamesWon - 1) + duration;
          stats.averageTime = totalTime / stats.gamesWon;
        } else {
          // First win - average time is just the duration
          stats.averageTime = duration;
        }
        
        // Update best time
        if (stats.bestTime === null || duration < stats.bestTime) {
          stats.bestTime = duration;
        }
      }
    }
    
    // Update difficulty-specific stats
    const diffStats = stats.difficultyStats[difficulty];
    diffStats.gamesPlayed += 1;
    if (won) {
      diffStats.gamesWon += 1;
      // Update average attempts for wins
      // Defensive check: ensure gamesWon > 0 to prevent division by zero
      if (diffStats.gamesWon > 0) {
        const totalAttempts = diffStats.averageAttempts * (diffStats.gamesWon - 1) + attempts;
        diffStats.averageAttempts = totalAttempts / diffStats.gamesWon;
      } else {
        // First win at this difficulty - average attempts is just the attempts
        diffStats.averageAttempts = attempts;
      }
      
      // Update timing for this difficulty
      if (duration !== null && duration > 0) {
        // Defensive check: ensure gamesWon > 0 to prevent division by zero
        if (diffStats.gamesWon > 0) {
          const totalTime = (diffStats.averageTime || 0) * (diffStats.gamesWon - 1) + duration;
          diffStats.averageTime = totalTime / diffStats.gamesWon;
        } else {
          // First win at this difficulty - average time is just the duration
          diffStats.averageTime = duration;
        }
        
        // Update best time for this difficulty
        if (diffStats.bestTime === null || duration < diffStats.bestTime) {
          diffStats.bestTime = duration;
        }
      }
    }
    
    // Update overall average attempts
    if (won) {
      // Defensive check: ensure gamesWon > 0 to prevent division by zero
      if (stats.gamesWon > 0) {
        const totalAttempts = stats.averageAttempts * (stats.gamesWon - 1) + attempts;
        stats.averageAttempts = totalAttempts / stats.gamesWon;
      } else {
        // First win - average attempts is just the attempts
        stats.averageAttempts = attempts;
      }
    }
    
    // Update streaks
    if (won) {
      const lastWonDate = stats.lastWonDate ? new Date(stats.lastWonDate).toISOString().split('T')[0] : null;
      const yesterday = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString().split('T')[0];
      
      // Check if streak should continue
      if (lastWonDate === yesterday || lastWonDate === today || !lastWonDate) {
        // Continue streak
        if (lastWonDate !== today) {
          stats.currentStreak += 1;
        }
      } else {
        // Reset streak (missed a day)
        stats.currentStreak = 1;
      }
      
      stats.lastWonDate = today;
      stats.maxStreak = Math.max(stats.maxStreak, stats.currentStreak);
    } else {
      // Lost - reset streak
      stats.currentStreak = 0;
    }
    
    stats.lastPlayedDate = today;
    
    await storage.updateGameStats(userId, gameType, stats);
  }
  
  /**
   * Generate daily gauntlet for a user.
   * Selects 4 random games with progressive difficulty.
   * Uses a lock mechanism to prevent concurrent generation for the same user/date.
   */
  async generateDailyGauntlet(userId: number, date: string): Promise<void> {
    const lockKey = `${userId}-${date}`;
    
    // Check if another request is already generating this gauntlet
    if (this.gauntletGenerationLocks.has(lockKey)) {
      // Wait a bit and re-check the gauntlet state
      await new Promise(resolve => setTimeout(resolve, 100));
      const gauntlet = await storage.getOrCreateDailyGauntlet(userId, date);
      // If games have been generated by the other request, we're done
      if (gauntlet.games.length > 0) {
        return;
      }
      // If still empty, fall through to try generating (shouldn't happen often)
    }
    
    // Get or create gauntlet and check if it's already generated
    const gauntlet = await storage.getOrCreateDailyGauntlet(userId, date);
    if (gauntlet.games.length > 0) {
      // Already generated, nothing to do
      return;
    }
    
    // Acquire lock
    this.gauntletGenerationLocks.add(lockKey);
    
    try {
      // Double-check after acquiring lock (another request may have generated it)
      const currentGauntlet = await storage.getOrCreateDailyGauntlet(userId, date);
      if (currentGauntlet.games.length > 0) {
        return;
      }
      
      const allGames = this.getAllGames();
      
      if (allGames.length < 4) {
        throw new Error(`Need at least 4 games registered, but only ${allGames.length} available`);
      }
      
      // Shuffle games to get random selection
      const shuffled = [...allGames].sort(() => Math.random() - 0.5);
      const selectedGames = shuffled.slice(0, 4);
      
      // Start with easy difficulty
      let currentDifficulty: Difficulty = 'easy';
      const gauntletGames = [];
      
      for (let i = 0; i < 4; i++) {
        const game = selectedGames[i];
        const puzzleId = `${game.gameType}-gauntlet-${date}-${i}`;
        const puzzle = await game.generatePuzzle(puzzleId, currentDifficulty);
        
        gauntletGames.push({
          gameType: game.gameType,
          puzzleId: puzzle.puzzleId,
          difficulty: currentDifficulty,
          order: i,
          completed: false,
          won: false,
          attempts: 0,
          state: game.getInitialState(puzzle),
        });
        
        // Note: Difficulty progression will be calculated when each game is completed
        // For now, we start all at easy
      }
      
      // Update gauntlet with generated games (final check before update)
      const finalGauntlet = await storage.getOrCreateDailyGauntlet(userId, date);
      if (finalGauntlet.games.length === 0) {
        await storage.updateDailyGauntlet(finalGauntlet.id, {
          games: gauntletGames,
        });
      }
    } finally {
      // Always release lock
      this.gauntletGenerationLocks.delete(lockKey);
    }
  }
  
  /**
   * Complete a game in the daily gauntlet and update difficulty progression.
   */
  async completeGauntletGame(
    userId: number,
    gauntletId: number,
    gameOrder: number,
    won: boolean,
    attempts: number
  ): Promise<void> {
    const gauntlet = await storage.getDailyGauntlet(gauntletId);
    if (!gauntlet) {
      throw new Error(`Daily gauntlet ${gauntletId} not found`);
    }
    
    if (gauntlet.userId !== userId) {
      throw new Error(`Daily gauntlet ${gauntletId} does not belong to user ${userId}`);
    }
    
    if (gameOrder < 0 || gameOrder >= gauntlet.games.length) {
      throw new Error(`Invalid game order ${gameOrder}`);
    }
    
    const game = gauntlet.games[gameOrder];
    game.completed = true;
    game.won = won;
    game.attempts = attempts;
    
    // Calculate how many games were won including this one
    const totalGamesWon = gauntlet.games.slice(0, gameOrder).filter(g => g.won).length + (won ? 1 : 0);
    
    // Update difficulty for next game (if not the last one)
    if (gameOrder < gauntlet.games.length - 1) {
      const nextGame = gauntlet.games[gameOrder + 1];
      // Get the next difficulty based on how many games were won (starting from easy)
      // Game 1: always easy
      // Game 2: easy if 0 won, medium if 1 won
      // Game 3: easy if 0 won, medium if 1 won, hard if 2 won
      // Game 4: easy if 0 won, medium if 1 won, hard if 2 won, expert if 3 won
      let nextDifficulty: Difficulty = 'easy';
      if (totalGamesWon >= 3) {
        nextDifficulty = 'expert';
      } else if (totalGamesWon >= 2) {
        nextDifficulty = 'hard';
      } else if (totalGamesWon >= 1) {
        nextDifficulty = 'medium';
      } else {
        nextDifficulty = 'easy';
      }
      
      nextGame.difficulty = nextDifficulty;
      
      // Regenerate puzzle with new difficulty
      const gameImpl = this.getGame(nextGame.gameType);
      if (gameImpl) {
        const puzzle = await gameImpl.generatePuzzle(`${nextGame.gameType}-gauntlet-${gauntlet.date}-${gameOrder + 1}`, nextGame.difficulty);
        nextGame.puzzleId = puzzle.puzzleId;
        nextGame.state = gameImpl.getInitialState(puzzle);
      }
    }
    
    gauntlet.gamesCompleted += 1;
    gauntlet.completed = gauntlet.gamesCompleted === gauntlet.games.length;
    
    if (gauntlet.completed) {
      gauntlet.completedAt = new Date().toISOString();
    }
    
    await storage.updateDailyGauntlet(gauntletId, {
      games: gauntlet.games,
      completed: gauntlet.completed,
      gamesCompleted: gauntlet.gamesCompleted,
      completedAt: gauntlet.completedAt,
    });
  }
}

// Create singleton instance
export const gameEngine = new GameEngine();
