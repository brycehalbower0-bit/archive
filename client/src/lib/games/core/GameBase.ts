import type { GameType, Difficulty } from "@shared/schema";

/**
 * Base interface for client-side game logic.
 * All game updates (moves, validation) happen client-side.
 * Puzzle generation remains server-side.
 */
export interface ClientGameBase {
  /** Unique identifier for this game type */
  gameType: GameType;
  
  /**
   * Validate if a move is legal given the current game state.
   * This runs client-side before sending to server.
   * 
   * @param state - Current game state
   * @param move - The move/guess to validate
   * @returns Validation result with error message if invalid
   */
  validateMove(state: Record<string, unknown>, move: unknown): Promise<{ valid: boolean; error?: string }>;
  
  /**
   * Process a move and return the new game state.
   * This should only be called after validateMove returns valid=true.
   * All state updates happen client-side.
   * 
   * @param state - Current game state
   * @param move - The move/guess to process
   * @returns New game state and feedback
   */
  processMove(state: Record<string, unknown>, move: unknown): {
    newState: Record<string, unknown>;
    feedback?: unknown;
    won?: boolean;
    lost?: boolean;
  };
  
  /**
   * Check if the game has been won based on current state.
   * 
   * @param state - Current game state
   * @returns True if the game is won
   */
  checkWin(state: Record<string, unknown>): boolean;
  
  /**
   * Check if the game has been lost based on current state.
   * 
   * @param state - Current game state
   * @returns True if the game is lost
   */
  checkLoss(state: Record<string, unknown>): boolean;
  
  /**
   * Get a hint for the current game state (optional feature).
   * Returns null if hints are not supported or no hint is available.
   * 
   * @param state - Current game state
   * @returns Hint data or null
   */
  getHint(state: Record<string, unknown>): unknown | null;
  
  /**
   * Get the initial game state for a new session.
   * This is called when creating a new game session with a server-generated puzzle.
   * 
   * @param puzzle - The puzzle data from server
   * @returns Initial game state
   */
  getInitialState(puzzle: {
    puzzleId: string;
    solution: unknown;
    difficulty: Difficulty;
    config: Record<string, unknown>;
    metadata?: Record<string, unknown>;
  }): Record<string, unknown>;
}
