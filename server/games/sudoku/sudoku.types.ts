/**
 * Sudoku-specific types.
 */

export interface SudokuState {
  [key: string]: unknown;
  grid: (number | null)[][]; // 9x9 grid, null = empty cell
  givenNumbers: number; // Number of given numbers
  initialGrid: (number | null)[][]; // Initial state (cannot be changed)
  userGrid: (number | null)[][]; // User's current grid
  // Note: solution is NOT included in client state to prevent cheating
}

export interface SudokuSolution {
  solution: number[][]; // The solution grid (server-side only)
}

export interface SudokuMove {
  row: number;
  col: number;
  value: number | null; // null to clear
}
