/**
 * Sudoku-specific types.
 */

export interface SudokuState {
  grid: (number | null)[][]; // 9x9 grid, null = empty cell
  solution: number[][]; // The solution grid
  givenNumbers: number; // Number of given numbers
  initialGrid: (number | null)[][]; // Initial state (cannot be changed)
  userGrid: (number | null)[][]; // User's current grid
}

export interface SudokuMove {
  row: number;
  col: number;
  value: number | null; // null to clear
}
