import type { GameType, Difficulty } from "@shared/schema";

/**
 * Game state is a generic object that contains game-specific state information.
 * Each game implementation will define its own state structure.
 */
export type GameState = Record<string, unknown>;

/**
 * Game puzzle represents the puzzle data that will be used to generate a game.
 * This is returned from generatePuzzle and stored in the session.
 */
export interface GamePuzzle {
  puzzleId: string;
  solution: unknown; // Game-specific solution data
  difficulty: Difficulty;
  config: Record<string, unknown>; // Game-specific configuration
  metadata?: Record<string, unknown>; // Optional metadata (hints, clues, etc.)
}

/**
 * Difficulty configuration for a specific game type.
 * Maps uniform difficulty levels to game-specific parameters.
 */
export interface DifficultyConfig {
  difficulty: Difficulty;
  params: Record<string, unknown>; // Game-specific difficulty parameters
}

/**
 * Result of validating a move
 */
export interface MoveValidationResult {
  valid: boolean;
  error?: string;
}

/**
 * Result of processing a move
 */
export interface MoveResult {
  newState: GameState;
  feedback?: unknown; // Game-specific feedback (e.g., letter feedback for Wordle)
  won?: boolean;
  lost?: boolean;
}

/**
 * Common interface that all game implementations must follow.
 * This enables the game engine to work with any game type uniformly.
 */
export interface IGame {
  /** Unique identifier for this game type */
  gameType: GameType;
  
  /** Human-readable name of the game */
  name: string;
  
  /** Description of the game */
  description: string;
  
  /**
   * Generate a puzzle deterministically based on puzzleId.
   * For daily puzzles, puzzleId is typically derived from the date.
   * For practice mode, puzzleId can be random or sequential.
   * 
   * @param puzzleId - Unique identifier for this puzzle
   * @param difficulty - Difficulty level for the puzzle
   * @returns Generated puzzle data
   */
  generatePuzzle(puzzleId: string, difficulty: Difficulty, customSettings?: Record<string, unknown>): Promise<GamePuzzle>;
  
  /**
   * Validate if a move is legal given the current game state.
   * 
   * @param state - Current game state
   * @param move - The move/guess to validate
   * @returns Validation result with error message if invalid
   */
  validateMove(state: GameState, move: unknown): Promise<MoveValidationResult>;
  
  /**
   * Process a move and return the new game state.
   * This should only be called after validateMove returns valid=true.
   * 
   * @param state - Current game state
   * @param move - The move/guess to process
   * @returns New game state and feedback
   */
  processMove(state: GameState, move: unknown): MoveResult;
  
  /**
   * Check if the game has been won based on current state.
   * 
   * @param state - Current game state
   * @returns True if the game is won
   */
  checkWin(state: GameState): boolean;
  
  /**
   * Check if the game has been lost based on current state.
   * 
   * @param state - Current game state
   * @returns True if the game is lost
   */
  checkLoss(state: GameState): boolean;
  
  /**
   * Get a hint for the current game state (optional feature).
   * Returns null if hints are not supported or no hint is available.
   * 
   * @param state - Current game state
   * @returns Hint data or null
   */
  getHint(state: GameState): unknown | null;
  
  /**
   * Get difficulty configuration for this game type.
   * Maps uniform difficulty levels to game-specific parameters.
   * 
   * @param difficulty - Difficulty level
   * @returns Difficulty configuration with game-specific parameters
   */
  getDifficultyConfig(difficulty: Difficulty): DifficultyConfig;
  
  /**
   * Get the initial game state for a new session.
   * This is called when creating a new game session.
   * 
   * @param puzzle - The puzzle data for this session
   * @param customSettings - Optional custom game settings (game-specific)
   * @returns Initial game state
   */
  getInitialState(puzzle: GamePuzzle, customSettings?: Record<string, unknown>): GameState;
}
