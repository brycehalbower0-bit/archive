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
    
    // Use puzzleId as seed for deterministic generation (daily puzzles use date)
    const seed = this.hashStringToNumber(puzzleId);
    
    // Generate a valid Sudoku solution with seed
    const solution = this.generateValidSudoku(seed);
    
    // Remove cells to create puzzle (more removed = harder)
    // Use seed for deterministic removal
    const puzzle = this.removeCells([...solution.map(row => [...row])], 81 - givenNumbers, seed);
    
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
    
    // Optimize: Only clone the affected row instead of entire grid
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
    const won = this.checkWin(newState as GameState);
    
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
    
    // Validate that the grid follows Sudoku rules (no need to compare to solution)
    for (let i = 0; i < 9; i++) {
      for (let j = 0; j < 9; j++) {
        const value = sudokuState.userGrid[i][j];
        if (value === null) return false;
        
        // Check row
        for (let k = 0; k < 9; k++) {
          if (k !== j && sudokuState.userGrid[i][k] === value) {
            return false;
          }
        }
        
        // Check column
        for (let k = 0; k < 9; k++) {
          if (k !== i && sudokuState.userGrid[k][j] === value) {
            return false;
          }
        }
        
        // Check 3x3 box
        const boxRow = Math.floor(i / 3) * 3;
        const boxCol = Math.floor(j / 3) * 3;
        for (let k = boxRow; k < boxRow + 3; k++) {
          for (let l = boxCol; l < boxCol + 3; l++) {
            if (k !== i && l !== j && sudokuState.userGrid[k][l] === value) {
              return false;
            }
          }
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
    
    // Find an empty cell and give a strategic hint instead of revealing the answer
    for (let i = 0; i < 9; i++) {
      for (let j = 0; j < 9; j++) {
        if (sudokuState.userGrid[i][j] === null) {
          // Find which numbers are already used in row, column, and box
          const usedNumbers = new Set<number>();
          
          // Check row
          for (let k = 0; k < 9; k++) {
            if (sudokuState.userGrid[i][k] !== null) {
              usedNumbers.add(sudokuState.userGrid[i][k]!);
            }
          }
          
          // Check column
          for (let k = 0; k < 9; k++) {
            if (sudokuState.userGrid[k][j] !== null) {
              usedNumbers.add(sudokuState.userGrid[k][j]!);
            }
          }
          
          // Check 3x3 box
          const boxRow = Math.floor(i / 3) * 3;
          const boxCol = Math.floor(j / 3) * 3;
          for (let k = boxRow; k < boxRow + 3; k++) {
            for (let l = boxCol; l < boxCol + 3; l++) {
              if (sudokuState.userGrid[k][l] !== null) {
                usedNumbers.add(sudokuState.userGrid[k][l]!);
              }
            }
          }
          
          // Suggest possible numbers (don't reveal the answer)
          const possibleNumbers = [1, 2, 3, 4, 5, 6, 7, 8, 9].filter(n => !usedNumbers.has(n));
          
          if (possibleNumbers.length === 1) {
            return {
              hint: `Cell at row ${i + 1}, column ${j + 1} can only be ${possibleNumbers[0]} based on row, column, and box constraints.`,
              row: i,
              col: j,
              possibleValues: possibleNumbers,
            };
          } else if (possibleNumbers.length > 0) {
            return {
              hint: `Cell at row ${i + 1}, column ${j + 1} could be one of: ${possibleNumbers.join(', ')}. Try eliminating other possibilities.`,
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
  
  getDifficultyConfig(difficulty: Difficulty): DifficultyConfig {
    return getDifficultyConfig('sudoku', difficulty);
  }
  
  getInitialState(puzzle: GamePuzzle): GameState {
    const solution = puzzle.solution as { solution: number[][]; puzzle: (number | null)[][]; givenNumbers: number };
    
    // Don't include solution in client state to prevent cheating
    const state: SudokuState = {
      grid: solution.puzzle,
      givenNumbers: solution.givenNumbers,
      initialGrid: solution.puzzle.map(row => [...row]),
      userGrid: solution.puzzle.map(row => [...row]),
    };
    
    return state;
  }
  
  // Store solution separately in puzzle metadata for server-side validation
  getSolution(puzzle: GamePuzzle): number[][] {
    const solution = puzzle.solution as { solution: number[][]; puzzle: (number | null)[][]; givenNumbers: number };
    return solution.solution;
  }
  
  /**
   * Generate a valid Sudoku solution.
   * Uses a simple backtracking algorithm with seed for determinism.
   */
  private generateValidSudoku(seed: number = 0): number[][] {
    const grid: number[][] = Array(9).fill(null).map(() => Array(9).fill(0));
    let seedValue = seed;
    
    // Seeded random function
    const seededRandom = () => {
      seedValue = (seedValue * 9301 + 49297) % 233280;
      return seedValue / 233280;
    };
    
    // Fill diagonal 3x3 boxes first (they don't conflict)
    for (let box = 0; box < 9; box += 3) {
      this.fillBox(grid, box, box, seededRandom);
    }
    
    // Fill rest using backtracking with seed
    this.solveSudoku(grid, seededRandom);
    
    return grid;
  }
  
  /**
   * Fill a 3x3 box with random valid numbers.
   */
  private fillBox(grid: number[][], row: number, col: number, random: () => number = Math.random): void {
    const numbers = [1, 2, 3, 4, 5, 6, 7, 8, 9];
    // Shuffle using provided random function
    for (let i = numbers.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1));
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
   * Solve Sudoku using backtracking with seeded random.
   * This is used for generating the initial solution.
   */
  private solveSudoku(grid: number[][], random: () => number = Math.random): boolean {
    for (let i = 0; i < 9; i++) {
      for (let j = 0; j < 9; j++) {
        if (grid[i][j] === 0) {
          const numbers = [1, 2, 3, 4, 5, 6, 7, 8, 9];
          // Shuffle using provided random function
          for (let k = numbers.length - 1; k > 0; k--) {
            const l = Math.floor(random() * (k + 1));
            [numbers[k], numbers[l]] = [numbers[l], numbers[k]];
          }
          
          for (const num of numbers) {
            if (this.isValidPlacement(grid, i, j, num)) {
              grid[i][j] = num;
              if (this.solveSudoku(grid, random)) {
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
   * Check if a puzzle has at least one valid solution.
   * Used as a fallback when countSolutions is too slow.
   */
  private hasValidSolution(puzzle: (number | null)[][]): boolean {
    // Convert null to 0 for solving algorithm
    const grid: number[][] = puzzle.map(row => row.map(val => val ?? 0));
    
    // Use a deterministic solver (no randomization needed for checking)
    const deterministicRandom = () => 0.5; // Not used in ordered solving
    return this.solveSudoku(grid, deterministicRandom);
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
   * Uses a better algorithm that ensures unique solutions.
   * Tries to remove cells symmetrically and verifies unique solvability.
   */
  private removeCells(grid: number[][], count: number, seed: number = 0): (number | null)[][] {
    const puzzle = grid.map(row => row.map(val => val as number | null));
    let seedValue = seed + 1000; // Offset seed for removal
    
    // Seeded random function
    const seededRandom = () => {
      seedValue = (seedValue * 9301 + 49297) % 233280;
      return seedValue / 233280;
    };
    
    // Ensure we maintain at least 17 given numbers (minimum for unique solution)
    const minGiven = 17;
    const maxRemove = 81 - Math.max(minGiven, 81 - count);
    const cellsToRemove = Math.min(count, maxRemove);
    
    // Create list of all cells
    const cells: Array<{ row: number; col: number }> = [];
    for (let i = 0; i < 9; i++) {
      for (let j = 0; j < 9; j++) {
        cells.push({ row: i, col: j });
      }
    }
    
    // Shuffle using seeded random
    for (let i = cells.length - 1; i > 0; i--) {
      const j = Math.floor(seededRandom() * (i + 1));
      [cells[i], cells[j]] = [cells[j], cells[i]];
    }
    
    // Remove cells one by one, verifying unique solvability
    let removed = 0;
    const attempts = new Set<string>(); // Track attempts to avoid infinite loops
    
    for (let i = 0; i < cells.length && removed < cellsToRemove; i++) {
      const cell = cells[i];
      const cellKey = `${cell.row},${cell.col}`;
      
      if (attempts.has(cellKey)) continue;
      attempts.add(cellKey);
      
      // Remove the cell
      const originalValue = puzzle[cell.row][cell.col];
      puzzle[cell.row][cell.col] = null;
      
      // Verify the puzzle still has exactly one solution
      const solutionCount = this.countSolutions([...puzzle.map(row => [...row])]);
      
      if (solutionCount === 1) {
        removed++;
        attempts.clear(); // Reset attempts on successful removal
      } else {
        // Restore if removal makes puzzle unsolvable or creates multiple solutions
        puzzle[cell.row][cell.col] = originalValue;
      }
    }
    
    return puzzle;
  }
  
  /**
   * Count the number of valid solutions for a puzzle.
   * Stops counting after finding 2 solutions (we only care if it's unique).
   */
  private countSolutions(puzzle: (number | null)[][], maxSolutions: number = 2): number {
    // Convert null to 0 for solving algorithm
    const grid: number[][] = puzzle.map(row => row.map(val => val ?? 0));
    
    let solutionCount = 0;
    
    // Custom solver that counts solutions
    const solveAndCount = (g: number[][]): void => {
      // Early exit if we've found enough solutions
      if (solutionCount >= maxSolutions) {
        return;
      }
      
      for (let i = 0; i < 9; i++) {
        for (let j = 0; j < 9; j++) {
          if (g[i][j] === 0) {
            // Try each number
            for (let num = 1; num <= 9; num++) {
              if (solutionCount >= maxSolutions) {
                return;
              }
              if (this.isValidPlacement(g, i, j, num)) {
                g[i][j] = num;
                solveAndCount(g);
                g[i][j] = 0;
              }
            }
            return; // No valid numbers, backtrack
          }
        }
      }
      // Grid is complete - found a solution
      solutionCount++;
    };
    
    solveAndCount(grid);
    return solutionCount;
  }

  /**
   * Hash a string to a number for use as a seed.
   */
  private hashStringToNumber(str: string): number {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      const char = str.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash; // Convert to 32bit integer
    }
    return Math.abs(hash);
  }
}

export const sudokuGame = new SudokuGame();
