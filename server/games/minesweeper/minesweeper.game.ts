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
    
    // Check if this is practice mode (practice mode mines are generated on first click)
    const isPractice = puzzleId.includes('-practice-');
    
    let minePositions: Array<{ row: number; col: number }> = [];
    
    if (isPractice) {
      // For practice mode, don't generate mines yet - they'll be generated on first click
      // This ensures the first click is always safe
      minePositions = [];
    } else {
      // For daily mode, generate mines deterministically
      const seed = this.hashStringToNumber(puzzleId);
      minePositions = this.generateMinePositions(rows, cols, totalMines, seed);
    }
    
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
    const minesweeperState = state as unknown as MinesweeperState;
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
    const minesweeperState = state as unknown as MinesweeperState;
    const minesweeperMove = move as MinesweeperMove;
    
    // Optimize: Only clone grid if we need to modify it (reveal operations)
    // For flag/unflag, we can modify in place more efficiently
    let newGrid: MinesweeperCell[][];
    
    if (minesweeperMove.type === 'reveal') {
      // Reveal may cascade to multiple cells - need full clone
      // Optimized: Pre-allocate array with known size
      const rows = minesweeperState.rows;
      const cols = minesweeperState.cols;
      newGrid = new Array(rows);
      for (let i = 0; i < rows; i++) {
        newGrid[i] = new Array(cols);
        const sourceRow = minesweeperState.grid[i];
        for (let j = 0; j < cols; j++) {
          newGrid[i][j] = { 
            isMine: sourceRow[j].isMine,
            state: sourceRow[j].state,
            adjacentMines: sourceRow[j].adjacentMines 
          };
        }
      }
    } else {
      // For flag/unflag, shallow clone only the affected row
      newGrid = [...minesweeperState.grid];
      newGrid[minesweeperMove.row] = [...minesweeperState.grid[minesweeperMove.row]];
      newGrid[minesweeperMove.row][minesweeperMove.col] = { 
        ...minesweeperState.grid[minesweeperMove.row][minesweeperMove.col] 
      };
    }
    
    let won = false;
    let lost = false;
    let flagsPlaced = minesweeperState.flagsPlaced;
    let cellsRevealed = minesweeperState.cellsRevealed;
    let firstClick = minesweeperState.firstClick;
    
    const cell = newGrid[minesweeperMove.row][minesweeperMove.col];
    
    if (minesweeperMove.type === 'reveal') {
      // For practice mode, generate mines on first click (excluding the clicked position)
      // For daily mode, mines are already generated and first click is already handled in initial state
      if (firstClick) {
        // Check if this is practice mode by checking if any cell is a mine
        // If no mines exist, we're in practice mode
        const hasMines = newGrid.some(row => row.some(cell => cell.isMine));
        
        if (!hasMines) {
          // Practice mode: Generate mines excluding the first click position
          // Use a random seed based on current time and puzzle state for variety
          const exclusionSeed = Date.now() + 
            minesweeperMove.row * 1000 + 
            minesweeperMove.col * 100 + 
            minesweeperState.rows * 10 + 
            minesweeperState.cols;
          
          const newMinePositions = this.generateMinePositionsExcluding(
            minesweeperState.rows,
            minesweeperState.cols,
            minesweeperState.totalMines,
            exclusionSeed,
            [{ row: minesweeperMove.row, col: minesweeperMove.col }]
          );
          
          // Optimize: Build mine position set for O(1) lookup
          const minePositionSet = new Set<string>();
          for (const pos of newMinePositions) {
            minePositionSet.add(`${pos.row},${pos.col}`);
          }
          
          // Rebuild grid with new mine positions
          const rows = minesweeperState.rows;
          const cols = minesweeperState.cols;
          for (let i = 0; i < rows; i++) {
            const row = newGrid[i];
            for (let j = 0; j < cols; j++) {
              row[j].isMine = minePositionSet.has(`${i},${j}`);
            }
          }
          
          // Recalculate adjacent mines for all cells (cache row/col access)
          for (let i = 0; i < rows; i++) {
            const row = newGrid[i];
            for (let j = 0; j < cols; j++) {
              row[j].adjacentMines = this.countAdjacentMines(newGrid, i, j, rows, cols);
            }
          }
        } else {
          // Daily mode: Mines already generated, but check if first click hit a mine
          // (This shouldn't happen as we auto-reveal a safe cell, but safety check)
          if (cell.isMine) {
            // Regenerate mines excluding the first click position
            // Use a deterministic seed based on the click position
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
            
            // Optimize: Build mine position set for O(1) lookup
            const minePositionSet = new Set<string>();
            for (const pos of newMinePositions) {
              minePositionSet.add(`${pos.row},${pos.col}`);
            }
            
            // Rebuild grid with new mine positions
            const rows = minesweeperState.rows;
            const cols = minesweeperState.cols;
            for (let i = 0; i < rows; i++) {
              const row = newGrid[i];
              for (let j = 0; j < cols; j++) {
                row[j].isMine = minePositionSet.has(`${i},${j}`);
              }
            }
            
            // Recalculate adjacent mines for all cells
            for (let i = 0; i < rows; i++) {
              const row = newGrid[i];
              for (let j = 0; j < cols; j++) {
                row[j].adjacentMines = this.countAdjacentMines(newGrid, i, j, rows, cols);
              }
            }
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
        // Track how many cells were revealed in this operation
        const revealedBefore = this.countRevealedCells(newGrid);
        this.revealCell(newGrid, minesweeperMove.row, minesweeperMove.col, minesweeperState.rows, minesweeperState.cols);
        const revealedAfter = this.countRevealedCells(newGrid);
        cellsRevealed = revealedAfter;
        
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
      newState: newState as unknown as GameState,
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
    const minesweeperState = state as unknown as MinesweeperState;
    const totalCells = minesweeperState.rows * minesweeperState.cols;
    const nonMineCells = totalCells - minesweeperState.totalMines;
    return minesweeperState.cellsRevealed === nonMineCells;
  }
  
  checkLoss(state: GameState): boolean {
    const minesweeperState = state as unknown as MinesweeperState;
    // Optimized: Only check if we have an exploded cell
    // Since we set exploded state immediately on mine click, we can check more efficiently
    // by scanning only if we suspect a loss (but for now, keep simple check)
    // In practice, lost flag is set in processMove, so this is rarely called
    for (let i = 0; i < minesweeperState.rows; i++) {
      const row = minesweeperState.grid[i];
      for (let j = 0; j < minesweeperState.cols; j++) {
        if (row[j].state === 'exploded') {
          return true;
        }
      }
    }
    return false;
  }
  
  getHint(state: GameState): unknown | null {
    const minesweeperState = state as unknown as MinesweeperState;
    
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
    const isPractice = puzzle.puzzleId.includes('-practice-');
    
    // For practice mode, mines haven't been generated yet (will be generated on first click)
    // For daily mode, mines are already generated
    const minesGenerated = !isPractice;
    
    // Initialize grid
    for (let i = 0; i < rows; i++) {
      grid[i] = [];
      for (let j = 0; j < cols; j++) {
        const isMine = minesGenerated && solution.minePositions.some(pos => pos.row === i && pos.col === j);
        grid[i][j] = {
          isMine,
          state: 'hidden',
          adjacentMines: 0, // Will be calculated below (or after mine generation)
        };
      }
    }
    
    // Calculate adjacent mines for each cell (only if mines are generated)
    if (minesGenerated) {
      for (let i = 0; i < rows; i++) {
        for (let j = 0; j < cols; j++) {
          grid[i][j].adjacentMines = this.countAdjacentMines(grid, i, j, rows, cols);
        }
      }
    }
    
    // For daily mode, determine and reveal a safe starting position
    let safeStartRow: number | null = null;
    let safeStartCol: number | null = null;
    let cellsRevealed = 0;
    let firstClick = true;
    let gameStarted = false;
    
    if (!isPractice && minesGenerated) {
      // Find a safe starting position (not a mine, preferably with adjacentMines = 0)
      // Use puzzleId as seed to deterministically select starting position
      const seed = this.hashStringToNumber(puzzle.puzzleId);
      let seedValue = seed;
      const seededRandom = () => {
        seedValue = (seedValue * 9301 + 49297) % 233280;
        return seedValue / 233280;
      };
      
      // First try to find a cell with 0 adjacent mines
      const zeroCells: Array<{ row: number; col: number }> = [];
      for (let i = 0; i < rows; i++) {
        for (let j = 0; j < cols; j++) {
          if (!grid[i][j].isMine && grid[i][j].adjacentMines === 0) {
            zeroCells.push({ row: i, col: j });
          }
        }
      }
      
      if (zeroCells.length > 0) {
        // Pick a random zero cell deterministically
        const index = Math.floor(seededRandom() * zeroCells.length);
        safeStartRow = zeroCells[index].row;
        safeStartCol = zeroCells[index].col;
      } else {
        // If no zero cells, find any safe cell
        const safeCells: Array<{ row: number; col: number }> = [];
        for (let i = 0; i < rows; i++) {
          for (let j = 0; j < cols; j++) {
            if (!grid[i][j].isMine) {
              safeCells.push({ row: i, col: j });
            }
          }
        }
        
        if (safeCells.length > 0) {
          const index = Math.floor(seededRandom() * safeCells.length);
          safeStartRow = safeCells[index].row;
          safeStartCol = safeCells[index].col;
        }
      }
      
      // Auto-reveal the safe starting position
      if (safeStartRow !== null && safeStartCol !== null) {
        this.revealCell(grid, safeStartRow, safeStartCol, rows, cols);
        cellsRevealed = this.countRevealedCells(grid);
        firstClick = false; // Already started
        gameStarted = true;
      }
    }
    
    const state: MinesweeperState = {
      grid,
      rows,
      cols,
      totalMines: solution.totalMines,
      flagsPlaced: 0,
      cellsRevealed,
      gameStarted,
      firstClick,
    };
    
    return state as unknown as GameState;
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
    
    // Optimize: Pre-build exclusion set for O(1) lookup instead of O(n) array search
    const excludeSet = new Set<string>();
    for (const ex of exclude) {
      excludeSet.add(`${ex.row},${ex.col}`);
    }
    
    // Generate all possible positions, excluding specified ones
    for (let i = 0; i < rows; i++) {
      for (let j = 0; j < cols; j++) {
        if (!excludeSet.has(`${i},${j}`)) {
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
   * Optimized with bounds pre-calculation to avoid repeated checks.
   */
  private countAdjacentMines(grid: MinesweeperCell[][], row: number, col: number, rows: number, cols: number): number {
    // Pre-calculate bounds to avoid repeated checks in loops
    const rowStart = Math.max(0, row - 1);
    const rowEnd = Math.min(rows - 1, row + 1);
    const colStart = Math.max(0, col - 1);
    const colEnd = Math.min(cols - 1, col + 1);
    
    let count = 0;
    for (let i = rowStart; i <= rowEnd; i++) {
      const rowGrid = grid[i];
      for (let j = colStart; j <= colEnd; j++) {
        if (i === row && j === col) continue;
        if (rowGrid[j].isMine) {
          count++;
        }
      }
    }
    return count;
  }
  
  /**
   * Reveal a cell and iteratively reveal adjacent cells if it's a zero.
   * Optimized to use iterative approach instead of recursion for better performance.
   * Uses a stack for better cache locality than queue.
   */
  private revealCell(grid: MinesweeperCell[][], row: number, col: number, rows: number, cols: number): void {
    // Use iterative approach with stack (LIFO) for better cache locality
    // Pre-allocate array with reasonable initial capacity to reduce reallocations
    const cellsToReveal: Array<{ row: number; col: number }> = [];
    cellsToReveal.push({ row, col });
    
    while (cellsToReveal.length > 0) {
      const { row: r, col: c } = cellsToReveal.pop()!;
      const cell = grid[r][c];
      
      // Skip if already revealed or flagged
      if (cell.state === 'revealed' || cell.state === 'flagged') {
        continue;
      }
      
      // Reveal this cell
      cell.state = 'revealed';
      
      // If it's a zero, add adjacent cells to reveal queue
      if (cell.adjacentMines === 0) {
        // Pre-calculate bounds check values
        const rowStart = Math.max(0, r - 1);
        const rowEnd = Math.min(rows - 1, r + 1);
        const colStart = Math.max(0, c - 1);
        const colEnd = Math.min(cols - 1, c + 1);
        
        // Cache grid row references to reduce property lookups
        for (let i = rowStart; i <= rowEnd; i++) {
          const gridRow = grid[i];
          for (let j = colStart; j <= colEnd; j++) {
            if (i === r && j === c) continue;
            const adjacentCell = gridRow[j];
            if (adjacentCell.state === 'hidden' && !adjacentCell.isMine) {
              cellsToReveal.push({ row: i, col: j });
            }
          }
        }
      }
    }
  }
  
  /**
   * Count revealed cells - optimized to avoid full grid scan when possible.
   * This is still needed for accurate counts after reveal operations that cascade.
   */
  private countRevealedCells(grid: MinesweeperCell[][]): number {
    // Cache length to avoid repeated property access
    const rows = grid.length;
    if (rows === 0) return 0;
    
    let count = 0;
    const cols = grid[0].length;
    
    // Optimized: Cache grid row references to reduce property lookups
    for (let i = 0; i < rows; i++) {
      const row = grid[i];
      for (let j = 0; j < cols; j++) {
        if (row[j].state === 'revealed') {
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
