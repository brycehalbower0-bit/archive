import type { GameType, Difficulty } from "@shared/schema";
import type { ClientGameBase } from "../core/GameBase";
import type { SudokuState, SudokuMove } from "./sudoku.types";

/**
 * Sudoku game implementation (client-side).
 * Handles move validation and state updates client-side.
 */
export class SudokuGame implements ClientGameBase {
  gameType: GameType = 'sudoku';

  async validateMove(state: Record<string, unknown>, move: unknown): Promise<{ valid: boolean; error?: string }> {
    const sudokuState = state as unknown as SudokuState;
    const sudokuMove = move as SudokuMove;
    
    if (!sudokuMove || typeof sudokuMove.row !== 'number' || typeof sudokuMove.col !== 'number') {
      return { valid: false, error: 'Invalid move: must provide row and col' };
    }
    
    if (sudokuMove.row < 0 || sudokuMove.row >= 9 || sudokuMove.col < 0 || sudokuMove.col >= 9) {
      return { valid: false, error: 'Invalid move: row and col must be between 0 and 8' };
    }
    
    // Check if cell is initially given
    if (sudokuState.initialGrid[sudokuMove.row][sudokuMove.col] !== null) {
      return { valid: false, error: 'Cannot change initial given number' };
    }
    
    // Check if value is valid (1-9 or null to clear)
    if (sudokuMove.value !== null && (sudokuMove.value < 1 || sudokuMove.value > 9)) {
      return { valid: false, error: 'Value must be between 1 and 9, or null to clear' };
    }
    
    return { valid: true };
  }
  
  processMove(state: Record<string, unknown>, move: unknown): {
    newState: Record<string, unknown>;
    feedback?: unknown;
    won?: boolean;
    lost?: boolean;
  } {
    const sudokuState = state as unknown as SudokuState;
    const sudokuMove = move as SudokuMove;
    
    // Clone the affected row
    const newUserGrid = [...sudokuState.userGrid];
    newUserGrid[sudokuMove.row] = [...sudokuState.userGrid[sudokuMove.row]];
    newUserGrid[sudokuMove.row][sudokuMove.col] = sudokuMove.value;
    
    // Validate move (check row, column, and box constraints)
    const isValid = this.isValidPlacement(newUserGrid, sudokuMove.row, sudokuMove.col, sudokuMove.value);
    
    const newState: SudokuState = {
      ...sudokuState,
      userGrid: newUserGrid,
    };
    
    // Check if puzzle is complete and correct
    const won = this.checkWin(newState);
    
    return {
      newState,
      feedback: { isValid, row: sudokuMove.row, col: sudokuMove.col, value: sudokuMove.value },
      won,
      lost: false, // Sudoku doesn't have a loss condition
    };
  }
  
  checkWin(state: Record<string, unknown>): boolean {
    const sudokuState = state as unknown as SudokuState;
    
    // Check if all cells are filled
    for (let i = 0; i < 9; i++) {
      for (let j = 0; j < 9; j++) {
        if (sudokuState.userGrid[i][j] === null) {
          return false;
        }
      }
    }
    
    // Validate that the grid follows Sudoku rules
    for (let i = 0; i < 9; i++) {
      for (let j = 0; j < 9; j++) {
        const value = sudokuState.userGrid[i][j];
        if (value === null) return false;
        
        if (!this.isValidPlacement(sudokuState.userGrid, i, j, value)) {
          return false;
        }
      }
    }
    
    return true;
  }
  
  checkLoss(state: Record<string, unknown>): boolean {
    return false; // Sudoku doesn't have a loss condition
  }
  
  getHint(state: Record<string, unknown>): unknown | null {
    const sudokuState = state as unknown as SudokuState;
    
    // Find an empty cell and give a strategic hint
    for (let i = 0; i < 9; i++) {
      for (let j = 0; j < 9; j++) {
        if (sudokuState.userGrid[i][j] === null) {
          const usedNumbers = new Set<number>();
          
          // Check row, column, and box
          for (let k = 0; k < 9; k++) {
            if (sudokuState.userGrid[i][k] !== null) usedNumbers.add(sudokuState.userGrid[i][k]!);
            if (sudokuState.userGrid[k][j] !== null) usedNumbers.add(sudokuState.userGrid[k][j]!);
          }
          
          const boxRow = Math.floor(i / 3) * 3;
          const boxCol = Math.floor(j / 3) * 3;
          for (let k = boxRow; k < boxRow + 3; k++) {
            for (let l = boxCol; l < boxCol + 3; l++) {
              if (sudokuState.userGrid[k][l] !== null) {
                usedNumbers.add(sudokuState.userGrid[k][l]!);
              }
            }
          }
          
          const possibleNumbers = [1, 2, 3, 4, 5, 6, 7, 8, 9].filter(n => !usedNumbers.has(n));
          
          if (possibleNumbers.length > 0) {
            return {
              hint: `Cell at row ${i + 1}, column ${j + 1} could be one of: ${possibleNumbers.join(', ')}.`,
              row: i,
              col: j,
              possibleValues: possibleNumbers,
            };
          }
        }
      }
    }
    
    return null;
  }
  
  getInitialState(puzzle: {
    puzzleId: string;
    solution: unknown;
    difficulty: Difficulty;
    config: Record<string, unknown>;
    metadata?: Record<string, unknown>;
  }): Record<string, unknown> {
    const solution = puzzle.solution as { solution: number[][]; puzzle: (number | null)[][]; givenNumbers: number };
    
    const state: SudokuState = {
      grid: solution.puzzle,
      givenNumbers: solution.givenNumbers,
      initialGrid: solution.puzzle.map(row => [...row]),
      userGrid: solution.puzzle.map(row => [...row]),
    };
    
    return state;
  }
  
  private isValidPlacement(grid: (number | null)[][], row: number, col: number, value: number | null): boolean {
    if (value === null) {
      return true; // Clearing is always valid
    }
    
    // Check row
    for (let j = 0; j < 9; j++) {
      if (j !== col && grid[row][j] === value) {
        return false;
      }
    }
    
    // Check column
    for (let i = 0; i < 9; i++) {
      if (i !== row && grid[i][col] === value) {
        return false;
      }
    }
    
    // Check 3x3 box
    const boxRow = Math.floor(row / 3) * 3;
    const boxCol = Math.floor(col / 3) * 3;
    for (let i = boxRow; i < boxRow + 3; i++) {
      for (let j = boxCol; j < boxCol + 3; j++) {
        if (i !== row && j !== col && grid[i][j] === value) {
          return false;
        }
      }
    }
    
    return true;
  }
}

export const sudokuGame = new SudokuGame();
