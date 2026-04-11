import { storage } from "../storage";
import type { GameType, GameLog } from "@shared/schema";

import { logger } from '../lib/logger';
export type GameAction = 'start' | 'guess' | 'hint' | 'complete' | 'abandon' | 'resume' | 'state_update';

interface LogDetails {
  [key: string]: unknown;
}

/**
 * Game logger utility for comprehensive game action logging.
 * All game actions are logged with structured data for debugging and analytics.
 */
export class GameLogger {
  /**
   * Log a game action with details.
   * 
   * @param userId - User ID performing the action
   * @param sessionId - Game session ID
   * @param gameType - Type of game
   * @param action - Action type
   * @param details - Action-specific details
   */
  static async log(
    userId: number,
    sessionId: number,
    gameType: GameType,
    action: GameAction,
    details: LogDetails = {}
  ): Promise<GameLog> {
    try {
      const log = await storage.createGameLog({
        userId,
        sessionId,
        gameType,
        action,
        details,
      });
      
      // Also log to console in development
      if (process.env.NODE_ENV !== "production") {
        logger.info(`[GAME_LOG] ${action.toUpperCase()} | User:${userId} Session:${sessionId} Game:${gameType}`, details);
      }
      
      return log;
    } catch (error) {
      logger.error(`[GAME_LOG] Failed to log action ${action}:`, error);
      // Don't throw - logging failures shouldn't break the game
      throw error; // Re-throw for now, but could be made non-blocking
    }
  }
  
  /**
   * Log game start action.
   */
  static async logStart(
    userId: number,
    sessionId: number,
    gameType: GameType,
    details: { mode?: string; difficulty?: string; puzzleId?: string } = {}
  ): Promise<GameLog> {
    return this.log(userId, sessionId, gameType, 'start', details);
  }
  
  /**
   * Log a guess/move action.
   */
  static async logGuess(
    userId: number,
    sessionId: number,
    gameType: GameType,
    details: { 
      guess?: unknown; 
      attemptNumber?: number; 
      feedback?: unknown;
      stateBefore?: unknown;
    } = {}
  ): Promise<GameLog> {
    return this.log(userId, sessionId, gameType, 'guess', details);
  }
  
  /**
   * Log hint request action.
   */
  static async logHint(
    userId: number,
    sessionId: number,
    gameType: GameType,
    details: { hint?: unknown } = {}
  ): Promise<GameLog> {
    return this.log(userId, sessionId, gameType, 'hint', details);
  }
  
  /**
   * Log game completion action.
   */
  static async logComplete(
    userId: number,
    sessionId: number,
    gameType: GameType,
    details: { won?: boolean; attempts?: number; duration?: number | null; finalState?: unknown } = {}
  ): Promise<GameLog> {
    return this.log(userId, sessionId, gameType, 'complete', details);
  }
  
  /**
   * Log game abandonment action.
   */
  static async logAbandon(
    userId: number,
    sessionId: number,
    gameType: GameType,
    details: { attempts?: number; reason?: string } = {}
  ): Promise<GameLog> {
    return this.log(userId, sessionId, gameType, 'abandon', details);
  }
  
  /**
   * Log game state update action.
   */
  static async logStateUpdate(
    userId: number,
    sessionId: number,
    gameType: GameType,
    details: { stateChanges?: unknown; reason?: string } = {}
  ): Promise<GameLog> {
    return this.log(userId, sessionId, gameType, 'state_update', details);
  }
  
  /**
   * Get logs for a specific game session.
   */
  static async getSessionLogs(sessionId: number, limit?: number): Promise<GameLog[]> {
    return storage.getGameLogs({ sessionId, limit });
  }
  
  /**
   * Get logs for a specific user.
   */
  static async getUserLogs(userId: number, filters?: { gameType?: GameType; limit?: number }): Promise<GameLog[]> {
    return storage.getGameLogs({ userId, ...filters });
  }
}
