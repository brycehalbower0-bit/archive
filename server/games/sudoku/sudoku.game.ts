import type { GameType, Difficulty } from "@shared/schema";
import type { IGame, GameState, GamePuzzle, MoveValidationResult, MoveResult, DifficultyConfig } from "../game.interface";
import { getDifficultyConfig } from "../difficulty";
import type { SudokuState, SudokuMove } from "./sudoku.types";

/**
 * Sudoku game implementation.
 * Players fill in a 9x9 grid with numbers 1-9 following Sudoku rules.
 */
export class SudokuGame implements IGame {
  gameType: GameType = 'sudoku';
  name = 'Sudoku';
  description = 'Fill the 9x9 grid with numbers 1-9! Each row, column, and 3x3 box must contain all digits 1-9 exactly once.';
  
  async generatePuzzle(puzzleId: string, difficulty: Difficulty): Promise<GamePuzzle> {
    const config = this.getDifficultyConfig(difficulty);
    const gridSize = config.params.gridSize as number || 9;
    const givenNumbers = config.params.givenNumbers as number || 36;
    
    // Generate a valid Sudoku solution
    const solution = this.generateValidSudoku();
    
    // Remove cells to create puzzle (more removed = harder)
    const puzzle = this.removeCells([...solution.map(row => [...row])], 81 - givenNumbers);
    
    return {
      puzzleId,
      solution: { solution, puzzle, givenNumbers },
      difficulty,
      config: config.params,
      metadata: {
        gridSize,
        givenNumbers,
      },
    };
  }
  
  async validateMove(state: GameState, move: unknown): Promise<MoveValidationResult> {
    const sudokuState = state as SudokuState;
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
  
  processMove(state: GameState, move: unknown): MoveResult {
    const sudokuState = state as SudokuState;
    const sudokuMove = move as SudokuMove;
    
    const newUserGrid = sudokuState.userGrid.map(row => [...row]);
    newUserGrid[sudokuMove.row][sudokuMove.col] = sudokuMove.value;
    
    // Validate move (check row, column, and box constraints)
    const isValid = this.isValidPlacement(newUserGrid, sudokuMove.row, sudokuMove.col, sudokuMove.value);
    
    const newState: SudokuState = {
      ...sudokuState,
      userGrid: newUserGrid,
    };
    
    // Check if puzzle is complete and correct
    const won = this.checkWin({ ...newState, userGrid: newUserGrid } as GameState);
    
    return {
      newState,
      feedback: { isValid, row: sudokuMove.row, col: sudokuMove.col, value: sudokuMove.value },
      won,
      lost: false, // Sudoku doesn't have a loss condition
    };
  }
  
  checkWin(state: GameState): boolean {
    const sudokuState = state as SudokuState;
    
    // Check if all cells are filled
    for (let i = 0; i < 9; i++) {
      for (let j = 0; j < 9; j++) {
        if (sudokuState.userGrid[i][j] === null) {
          return false;
        }
      }
    }
    
    // Check if solution matches
    for (let i = 0; i < 9; i++) {
      for (let j = 0; j < 9; j++) {
        if (sudokuState.userGrid[i][j] !== sudokuState.solution[i][j]) {
          return false;
        }
      }
    }
    
    return true;
  }
  
  checkLoss(state: GameState): boolean {
    return false; // Sudoku doesn't have a loss condition
  }
  
  getHint(state: GameState): unknown | null {
    const sudokuState = state as SudokuState;
    
    // Find first empty cell
    for (let i = 0; i < 9; i++) {
      for (let j = 0; j < 9; j++) {
        if (sudokuState.userGrid[i][j] === null) {
          return {
            hint: `Cell at row ${i + 1}, column ${j + 1} should be ${sudokuState.solution[i][j]}`,
          };
        }
      }
    }
    
    return null;
  }
  
  getDifficultyConfig(difficulty: Difficulty): DifficultyConfig {
    return getDifficultyConfig('sudoku', difficulty);
  }
  
  getInitialState(puzzle: GamePuzzle): GameState {
    const solution = puzzle.solution as { solution: number[][]; puzzle: (number | null)[][]; givenNumbers: number };
    
    const state: SudokuState = {
      grid: solution.puzzle,
      solution: solution.solution,
      givenNumbers: solution.givenNumbers,
      initialGrid: solution.puzzle.map(row => [...row]),
      userGrid: solution.puzzle.map(row => [...row]),
    };
    
    return state;
  }
  
  /**
   * Generate a valid Sudoku solution.
   * Uses a simple backtracking algorithm.
   */
  private generateValidSudoku(): number[][] {
    const grid: number[][] = Array(9).fill(null).map(() => Array(9).fill(0));
    
    // Fill diagonal 3x3 boxes first (they don't conflict)
    for (let box = 0; box < 9; box += 3) {
      this.fillBox(grid, box, box);
    }
    
    // Fill rest using backtracking
    this.solveSudoku(grid);
    
    return grid;
  }
  
  /**
   * Fill a 3x3 box with random valid numbers.
   */
  private fillBox(grid: number[][], row: number, col: number): void {
    const numbers = [1, 2, 3, 4, 5, 6, 7, 8, 9];
    // Shuffle
    for (let i = numbers.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [numbers[i], numbers[j]] = [numbers[j], numbers[i]];
    }
    
    let idx = 0;
    for (let i = 0; i < 3; i++) {
      for (let j = 0; j < 3; j++) {
        grid[row + i][col + j] = numbers[idx++];
      }
    }
  }
  
  /**
   * Solve Sudoku using backtracking.
   */
  private solveSudoku(grid: number[][]): boolean {
    for (let i = 0; i < 9; i++) {
      for (let j = 0; j < 9; j++) {
        if (grid[i][j] === 0) {
          const numbers = [1, 2, 3, 4, 5, 6, 7, 8, 9];
          // Shuffle for variety
          for (let k = numbers.length - 1; k > 0; k--) {
            const l = Math.floor(Math.random() * (k + 1));
            [numbers[k], numbers[l]] = [numbers[l], numbers[k]];
          }
          
          for (const num of numbers) {
            if (this.isValidPlacement(grid, i, j, num)) {
              grid[i][j] = num;
              if (this.solveSudoku(grid)) {
                return true;
              }
              grid[i][j] = 0;
            }
          }
          return false;
        }
      }
    }
    return true;
  }
  
  /**
   * Check if placing a number at position (row, col) is valid.
   */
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
  
  /**
   * Remove cells from a solved Sudoku to create a puzzle.
   */
  private removeCells(grid: number[][], count: number): (number | null)[][] {
    const puzzle = grid.map(row => row.map(val => val as number | null));
    let removed = 0;
    
    // Remove cells randomly
    while (removed < count) {
      const row = Math.floor(Math.random() * 9);
      const col = Math.floor(Math.random() * 9);
      
      if (puzzle[row][col] !== null) {
        puzzle[row][col] = null;
        removed++;
      }
    }
    
    return puzzle;
  }
}

export const sudokuGame = new SudokuGame();
