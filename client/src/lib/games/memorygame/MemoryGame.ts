import type { GameType, Difficulty } from "@shared/schema";
import type { ClientGameBase } from "../core/GameBase";
import type { MemoryGameState, MemoryGameMove } from "./memorygame.types";

/**
 * Memory Game implementation (client-side).
 */
export class MemoryGame implements ClientGameBase {
  gameType: GameType = 'memorygame';

  async validateMove(state: Record<string, unknown>, move: unknown): Promise<{ valid: boolean; error?: string }> {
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
  
  processMove(state: Record<string, unknown>, move: unknown): {
    newState: Record<string, unknown>;
    feedback?: unknown;
    won?: boolean;
    lost?: boolean;
  } {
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
      lost = true;
    } else if (newUserInput.length === memoryState.sequence.length) {
      won = true;
    }
    
    const newState: MemoryGameState = {
      ...memoryState,
      userInput: newUserInput,
      currentPosition,
      completed: won || lost,
    };
    
    return {
      newState,
      feedback: { isCorrect, position: currentPosition, expected: memoryState.sequence[currentPosition] },
      won,
      lost,
    };
  }
  
  checkWin(state: Record<string, unknown>): boolean {
    const memoryState = state as unknown as MemoryGameState;
    if (memoryState.userInput.length !== memoryState.sequence.length) {
      return false;
    }
    
    return memoryState.userInput.every((value, index) => value === memoryState.sequence[index]);
  }
  
  checkLoss(state: Record<string, unknown>): boolean {
    const memoryState = state as unknown as MemoryGameState;
    if (memoryState.userInput.length === 0) {
      return false;
    }
    
    const lastIndex = memoryState.userInput.length - 1;
    return memoryState.userInput[lastIndex] !== memoryState.sequence[lastIndex];
  }
  
  getHint(state: Record<string, unknown>): unknown | null {
    return null; // Memory games don't provide hints
  }
  
  getInitialState(puzzle: {
    puzzleId: string;
    solution: unknown;
    difficulty: Difficulty;
    config: Record<string, unknown>;
    metadata?: Record<string, unknown>;
  }): Record<string, unknown> {
    const sequence = puzzle.solution as number[];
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
    
    return state;
  }
}

export const memoryGame = new MemoryGame();
