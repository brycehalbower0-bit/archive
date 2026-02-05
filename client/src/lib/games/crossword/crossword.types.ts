/**
 * Crossword-specific types (client-side).
 */

export interface CrosswordState {
  [key: string]: unknown;
  grid: (string | null)[][]; // 2D grid, null = black cell, string = letter
  clues: {
    across: Array<{ number: number; clue: string; answer: string; positions: Array<{ row: number; col: number }> }>;
    down: Array<{ number: number; clue: string; answer: string; positions: Array<{ row: number; col: number }> }>;
  };
  userAnswers: Map<string, string> | Record<string, string>; // Map of clue ID to user's answer
  gridSize: number;
}

export interface CrosswordMove {
  type: 'fill' | 'clear';
  clueId?: string;
  answer?: string;
  row?: number;
  col?: number;
  letter?: string;
}
