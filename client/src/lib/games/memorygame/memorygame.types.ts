/**
 * Memory Game-specific types (client-side).
 */

export interface MemoryGameState {
  [key: string]: unknown;
  sequence: number[]; // The sequence to remember
  userInput: number[]; // User's current input
  currentPosition: number; // Current position in sequence
  displayTime: number; // Time to display each element (ms)
  completed: boolean;
  patternComplexity: 'simple' | 'moderate' | 'complex' | 'expert';
  colors: number; // Number of colors/options available
}

export interface MemoryGameMove {
  value: number; // The value/color selected by the user
}
