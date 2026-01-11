import type { GameType, Difficulty } from "@shared/schema";
import type { IGame, GameState, GamePuzzle, MoveValidationResult, MoveResult, DifficultyConfig } from "../game.interface";
import { getDifficultyConfig } from "../difficulty";
import type { MinesweeperState, MinesweeperMove, MinesweeperCell } from "./minesweeper.types";

/**
 * Minesweeper game implementation.
 * Players reveal cells to find all mines without clicking on them.
 */
export class MinesweeperGame implements IGame {
  gameType: GameType = 'minesweeper';
  name = 'Minesweeper';
  description = 'Reveal all cells without mines! Use flags to mark suspected mines.';
  
  async generatePuzzle(puzzleId: string, difficulty: Difficulty): Promise<GamePuzzle> {
    const config = this.getDifficultyConfig(difficulty);
    const rows = config.params.rows as number || 9;
    const cols = config.params.cols as number || 9;
    const totalMines = config.params.totalMines as number || 10;
    
    // Use puzzleId as seed for deterministic generation
    const seed = this.hashStringToNumber(puzzleId);
    
    // Generate mine positions deterministically
    const minePositions = this.generateMinePositions(rows, cols, totalMines, seed);
    
    return {
      puzzleId,
      solution: { minePositions, rows, cols, totalMines },
      difficulty,
      config: config.params,
      metadata: {
        rows,
        cols,
        totalMines,
      },
    };
  }
  
  async validateMove(state: GameState, move: unknown): Promise<MoveValidationResult> {
    const minesweeperState = state as MinesweeperState;
    const minesweeperMove = move as MinesweeperMove;
    
    if (!minesweeperMove || !minesweeperMove.type) {
      return { valid: false, error: 'Invalid move: must provide type (reveal, flag, or unflag)' };
    }
    
    if (typeof minesweeperMove.row !== 'number' || typeof minesweeperMove.col !== 'number') {
      return { valid: false, error: 'Invalid move: must provide row and col' };
    }
    
    if (minesweeperMove.row < 0 || minesweeperMove.row >= minesweeperState.rows ||
        minesweeperMove.col < 0 || minesweeperMove.col >= minesweeperState.cols) {
      return { valid: false, error: 'Invalid move: row and col out of bounds' };
    }
    
    const cell = minesweeperState.grid[minesweeperMove.row][minesweeperMove.col];
    
    if (minesweeperMove.type === 'reveal') {
      if (cell.state === 'revealed') {
        return { valid: false, error: 'Cell is already revealed' };
      }
      if (cell.state === 'flagged') {
        return { valid: false, error: 'Cannot reveal a flagged cell. Unflag it first.' };
      }
    } else if (minesweeperMove.type === 'flag') {
      if (cell.state === 'flagged') {
        return { valid: false, error: 'Cell is already flagged' };
      }
      if (cell.state === 'revealed') {
        return { valid: false, error: 'Cannot flag a revealed cell' };
      }
      if (minesweeperState.flagsPlaced >= minesweeperState.totalMines) {
        return { valid: false, error: 'Maximum number of flags reached' };
      }
    } else if (minesweeperMove.type === 'unflag') {
      if (cell.state !== 'flagged') {
        return { valid: false, error: 'Cell is not flagged' };
      }
    }
    
    return { valid: true };
  }
  
  processMove(state: GameState, move: unknown): MoveResult {
    const minesweeperState = state as MinesweeperState;
    const minesweeperMove = move as MinesweeperMove;
    
    const newGrid = minesweeperState.grid.map(row => 
      row.map(cell => ({ ...cell }))
    );
    
    let won = false;
    let lost = false;
    let flagsPlaced = minesweeperState.flagsPlaced;
    let cellsRevealed = minesweeperState.cellsRevealed;
    let firstClick = minesweeperState.firstClick;
    
    const cell = newGrid[minesweeperMove.row][minesweeperMove.col];
    
    if (minesweeperMove.type === 'reveal') {
      // On first click, ensure it's not a mine (if it is, regenerate mines excluding this position)
      if (firstClick && cell.isMine) {
        // Regenerate mines excluding the first click position
        // Use a deterministic seed based on the click position to maintain puzzle consistency
        const exclusionSeed = this.hashStringToNumber(
          `${minesweeperState.rows}-${minesweeperState.cols}-${minesweeperMove.row}-${minesweeperMove.col}`
        );
        const newMinePositions = this.generateMinePositionsExcluding(
          minesweeperState.rows,
          minesweeperState.cols,
          minesweeperState.totalMines,
          exclusionSeed,
          [{ row: minesweeperMove.row, col: minesweeperMove.col }]
        );
        
        // Rebuild grid with new mine positions
        for (let i = 0; i < minesweeperState.rows; i++) {
          for (let j = 0; j < minesweeperState.cols; j++) {
            const isMine = newMinePositions.some(pos => pos.row === i && pos.col === j);
            newGrid[i][j].isMine = isMine;
          }
        }
        
        // Recalculate adjacent mines for all cells
        for (let i = 0; i < minesweeperState.rows; i++) {
          for (let j = 0; j < minesweeperState.cols; j++) {
            newGrid[i][j].adjacentMines = this.countAdjacentMines(newGrid, i, j, minesweeperState.rows, minesweeperState.cols);
          }
        }
      }
      
      firstClick = false;
      
      // Reveal the cell
      if (newGrid[minesweeperMove.row][minesweeperMove.col].isMine) {
        // Clicked on a mine - game over
        newGrid[minesweeperMove.row][minesweeperMove.col].state = 'exploded';
        lost = true;
      } else {
        // Reveal cell and adjacent cells if it's a zero
        this.revealCell(newGrid, minesweeperMove.row, minesweeperMove.col, minesweeperState.rows, minesweeperState.cols);
        cellsRevealed = this.countRevealedCells(newGrid);
        
        // Check win condition: all non-mine cells revealed
        const totalCells = minesweeperState.rows * minesweeperState.cols;
        const nonMineCells = totalCells - minesweeperState.totalMines;
        won = cellsRevealed === nonMineCells;
      }
    } else if (minesweeperMove.type === 'flag') {
      cell.state = 'flagged';
      flagsPlaced++;
    } else if (minesweeperMove.type === 'unflag') {
      cell.state = 'hidden';
      flagsPlaced--;
    }
    
    const newState: MinesweeperState = {
      ...minesweeperState,
      grid: newGrid,
      flagsPlaced,
      cellsRevealed,
      firstClick,
      gameStarted: !firstClick,
    };
    
    return {
      newState,
      feedback: {
        type: minesweeperMove.type,
        row: minesweeperMove.row,
        col: minesweeperMove.col,
        revealed: minesweeperMove.type === 'reveal' && !lost,
      },
      won,
      lost,
    };
  }
  
  checkWin(state: GameState): boolean {
    const minesweeperState = state as MinesweeperState;
    const totalCells = minesweeperState.rows * minesweeperState.cols;
    const nonMineCells = totalCells - minesweeperState.totalMines;
    return minesweeperState.cellsRevealed === nonMineCells;
  }
  
  checkLoss(state: GameState): boolean {
    const minesweeperState = state as MinesweeperState;
    // Check if any cell is exploded
    for (let i = 0; i < minesweeperState.rows; i++) {
      for (let j = 0; j < minesweeperState.cols; j++) {
        if (minesweeperState.grid[i][j].state === 'exploded') {
          return true;
        }
      }
    }
    return false;
  }
  
  getHint(state: GameState): unknown | null {
    const minesweeperState = state as MinesweeperState;
    
    // Find a safe cell to reveal (not a mine and not already revealed)
    for (let i = 0; i < minesweeperState.rows; i++) {
      for (let j = 0; j < minesweeperState.cols; j++) {
        const cell = minesweeperState.grid[i][j];
        if (!cell.isMine && cell.state === 'hidden') {
          return {
            hint: `Cell at row ${i + 1}, column ${j + 1} is safe to reveal`,
            row: i,
            col: j,
          };
        }
      }
    }
    
    return null;
  }
  
  getDifficultyConfig(difficulty: Difficulty): DifficultyConfig {
    return getDifficultyConfig('minesweeper', difficulty);
  }
  
  getInitialState(puzzle: GamePuzzle): GameState {
    const solution = puzzle.solution as { minePositions: Array<{ row: number; col: number }>; rows: number; cols: number; totalMines: number };
    
    const rows = solution.rows;
    const cols = solution.cols;
    const grid: MinesweeperCell[][] = [];
    
    // Initialize grid
    for (let i = 0; i < rows; i++) {
      grid[i] = [];
      for (let j = 0; j < cols; j++) {
        const isMine = solution.minePositions.some(pos => pos.row === i && pos.col === j);
        grid[i][j] = {
          isMine,
          state: 'hidden',
          adjacentMines: 0, // Will be calculated below
        };
      }
    }
    
    // Calculate adjacent mines for each cell
    for (let i = 0; i < rows; i++) {
      for (let j = 0; j < cols; j++) {
        grid[i][j].adjacentMines = this.countAdjacentMines(grid, i, j, rows, cols);
      }
    }
    
    const state: MinesweeperState = {
      grid,
      rows,
      cols,
      totalMines: solution.totalMines,
      flagsPlaced: 0,
      cellsRevealed: 0,
      gameStarted: false,
      firstClick: true,
    };
    
    return state;
  }
  
  /**
   * Generate mine positions deterministically based on seed.
   */
  private generateMinePositions(rows: number, cols: number, totalMines: number, seed: number): Array<{ row: number; col: number }> {
    return this.generateMinePositionsExcluding(rows, cols, totalMines, seed, []);
  }

  /**
   * Generate mine positions deterministically, excluding specified positions.
   */
  private generateMinePositionsExcluding(
    rows: number, 
    cols: number, 
    totalMines: number, 
    seed: number,
    exclude: Array<{ row: number; col: number }>
  ): Array<{ row: number; col: number }> {
    const positions: Array<{ row: number; col: number }> = [];
    const allPositions: Array<{ row: number; col: number }> = [];
    
    // Generate all possible positions, excluding specified ones
    for (let i = 0; i < rows; i++) {
      for (let j = 0; j < cols; j++) {
        const isExcluded = exclude.some(ex => ex.row === i && ex.col === j);
        if (!isExcluded) {
          allPositions.push({ row: i, col: j });
        }
      }
    }
    
    // Ensure we don't try to place more mines than available positions
    const actualMines = Math.min(totalMines, allPositions.length);
    
    // Shuffle using seeded random
    let seedValue = seed;
    const seededRandom = () => {
      seedValue = (seedValue * 9301 + 49297) % 233280;
      return seedValue / 233280;
    };
    
    // Fisher-Yates shuffle with seed
    for (let i = allPositions.length - 1; i > 0; i--) {
      const j = Math.floor(seededRandom() * (i + 1));
      [allPositions[i], allPositions[j]] = [allPositions[j], allPositions[i]];
    }
    
    // Take first actualMines positions
    for (let i = 0; i < actualMines && i < allPositions.length; i++) {
      positions.push(allPositions[i]);
    }
    
    return positions;
  }
  
  /**
   * Count adjacent mines for a cell.
   */
  private countAdjacentMines(grid: MinesweeperCell[][], row: number, col: number, rows: number, cols: number): number {
    let count = 0;
    for (let i = -1; i <= 1; i++) {
      for (let j = -1; j <= 1; j++) {
        if (i === 0 && j === 0) continue;
        const newRow = row + i;
        const newCol = col + j;
        if (newRow >= 0 && newRow < rows && newCol >= 0 && newCol < cols) {
          if (grid[newRow][newCol].isMine) {
            count++;
          }
        }
      }
    }
    return count;
  }
  
  /**
   * Reveal a cell and recursively reveal adjacent cells if it's a zero.
   */
  private revealCell(grid: MinesweeperCell[][], row: number, col: number, rows: number, cols: number): void {
    const cell = grid[row][col];
    
    // Already revealed or flagged
    if (cell.state === 'revealed' || cell.state === 'flagged') {
      return;
    }
    
    // Reveal this cell
    cell.state = 'revealed';
    
    // If it's a zero, reveal adjacent cells
    if (cell.adjacentMines === 0) {
      for (let i = -1; i <= 1; i++) {
        for (let j = -1; j <= 1; j++) {
          if (i === 0 && j === 0) continue;
          const newRow = row + i;
          const newCol = col + j;
          if (newRow >= 0 && newRow < rows && newCol >= 0 && newCol < cols) {
            const adjacentCell = grid[newRow][newCol];
            if (adjacentCell.state === 'hidden' && !adjacentCell.isMine) {
              this.revealCell(grid, newRow, newCol, rows, cols);
            }
          }
        }
      }
    }
  }
  
  /**
   * Count revealed cells.
   */
  private countRevealedCells(grid: MinesweeperCell[][]): number {
    let count = 0;
    for (let i = 0; i < grid.length; i++) {
      for (let j = 0; j < grid[i].length; j++) {
        if (grid[i][j].state === 'revealed') {
          count++;
        }
      }
    }
    return count;
  }
  
  /**
   * Get solution from state (for regeneration).
   */
  private getSolutionFromState(state: MinesweeperState): { minePositions: Array<{ row: number; col: number }> } {
    const minePositions: Array<{ row: number; col: number }> = [];
    for (let i = 0; i < state.rows; i++) {
      for (let j = 0; j < state.cols; j++) {
        if (state.grid[i][j].isMine) {
          minePositions.push({ row: i, col: j });
        }
      }
    }
    return { minePositions };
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

export const minesweeperGame = new MinesweeperGame();
