/**
 * Word Search-specific types (client-side).
 */

export interface WordSearchState {
  [key: string]: unknown;
  grid: string[][]; // 2D grid of letters
  words: string[]; // Words to find
  foundWords: Set<string> | string[]; // Words that have been found
  selectedCells: Array<{ row: number; col: number }>; // Currently selected cells
  gridSize: number;
  allowDiagonal: boolean;
}

export interface WordSearchMove {
  type: 'select' | 'deselect' | 'submit';
  row?: number;
  col?: number;
  selectedCells?: Array<{ row: number; col: number }>;
}
