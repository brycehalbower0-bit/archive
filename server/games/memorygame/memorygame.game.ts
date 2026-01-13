import type { GameType, Difficulty } from "@shared/schema";
import type { IGame, GameState, GamePuzzle, MoveValidationResult, MoveResult, DifficultyConfig } from "../game.interface";
import { getDifficultyConfig } from "../difficulty";
import type { MemoryGameState, MemoryGameMove } from "./memorygame.types";

/**
 * Memory Game (Simon Says style) implementation.
 * Players must remember and repeat a sequence of colors/numbers.
 */
export class MemoryGame implements IGame {
  gameType: GameType = 'memorygame';
  name = 'Memory Game';
  description = 'Remember and repeat the sequence! Watch the pattern and input it back in the correct order.';
  
  async generatePuzzle(puzzleId: string, difficulty: Difficulty): Promise<GamePuzzle> {
    const config = this.getDifficultyConfig(difficulty);
    const sequenceLength = config.params.sequenceLength as number || 4;
    const colors = config.params.colors as number || 4;
    const patternComplexity = config.params.patternComplexity as string || 'simple';
    
    // Generate deterministic sequence based on puzzleId
    const seed = puzzleId.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
    const sequence: number[] = [];
    
    for (let i = 0; i < sequenceLength; i++) {
      // Use seed to generate deterministic sequence
      const value = ((seed + i) * 7 + 13) % colors;
      sequence.push(value);
    }
    
    return {
      puzzleId,
      solution: sequence,
      difficulty,
      config: config.params,
      metadata: {
        sequenceLength,
        colors,
        patternComplexity,
        displayTime: config.params.displayTime as number || 1000,
      },
    };
  }
  
  async validateMove(state: GameState, move: unknown): Promise<MoveValidationResult> {
    const memoryState = state as unknown as MemoryGameState;
    const memoryMove = move as MemoryGameMove;
    
    if (!memoryMove || typeof memoryMove.value !== 'number') {
      return { valid: false, error: 'Invalid move: must provide a number value' };
    }
    
    if (memoryMove.value < 0 || memoryMove.value >= memoryState.colors) {
      return { valid: false, error: `Value must be between 0 and ${memoryState.colors - 1}` };
    }
    
    if (memoryState.completed) {
      return { valid: false, error: 'Game is already completed' };
    }
    
    return { valid: true };
  }
  
  processMove(state: GameState, move: unknown): MoveResult {
    const memoryState = state as unknown as MemoryGameState;
    const memoryMove = move as MemoryGameMove;
    const value = memoryMove.value;
    
    const newUserInput = [...memoryState.userInput, value];
    const currentPosition = newUserInput.length - 1;
    
    // Check if the value matches the sequence at this position
    const isCorrect = memoryState.sequence[currentPosition] === value;
    
    let won = false;
    let lost = false;
    
    if (!isCorrect) {
      // Wrong input - game over
      lost = true;
    } else if (newUserInput.length === memoryState.sequence.length) {
      // All correct - game won
      won = true;
    }
    
    const newState: MemoryGameState = {
      ...memoryState,
      userInput: newUserInput,
      currentPosition,
      completed: won || lost,
    };
    
    return {
      newState: newState as unknown as GameState,
      feedback: { isCorrect, position: currentPosition, expected: memoryState.sequence[currentPosition] },
      won,
      lost,
    };
  }
  
  checkWin(state: GameState): boolean {
    const memoryState = state as unknown as MemoryGameState;
    if (memoryState.userInput.length !== memoryState.sequence.length) {
      return false;
    }
    
    return memoryState.userInput.every((value, index) => value === memoryState.sequence[index]);
  }
  
  checkLoss(state: GameState): boolean {
    const memoryState = state as unknown as MemoryGameState;
    if (memoryState.userInput.length === 0) {
      return false;
    }
    
    const lastIndex = memoryState.userInput.length - 1;
    return memoryState.userInput[lastIndex] !== memoryState.sequence[lastIndex];
  }
  
  getHint(state: GameState): unknown | null {
    // Memory games don't typically provide hints
    // Could return the next value in the sequence (defeats the purpose)
    return null;
  }
  
  getDifficultyConfig(difficulty: Difficulty): DifficultyConfig {
    return getDifficultyConfig('memorygame', difficulty);
  }
  
  getInitialState(puzzle: GamePuzzle): GameState {
    const sequence = puzzle.solution as number[];
    const config = puzzle.config || {};
    const metadata = puzzle.metadata || {};
    
    const state: MemoryGameState = {
      sequence,
      userInput: [],
      currentPosition: 0,
      displayTime: metadata.displayTime as number || 1000,
      completed: false,
      patternComplexity: (metadata.patternComplexity as string || 'simple') as 'simple' | 'moderate' | 'complex' | 'expert',
      colors: metadata.colors as number || 4,
    };
    
    return state as unknown as GameState;
  }
}

export const memoryGame = new MemoryGame();
