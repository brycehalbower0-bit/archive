import type { GameType, Difficulty } from "@shared/schema";
import type { ClientGameBase } from "../core/GameBase";
import type { MinesweeperState, MinesweeperMove, MinesweeperCell } from "./minesweeper.types";

/**
 * Minesweeper game implementation (client-side).
 */
export class MinesweeperGame implements ClientGameBase {
  gameType: GameType = 'minesweeper';

  async validateMove(state: Record<string, unknown>, move: unknown): Promise<{ valid: boolean; error?: string }> {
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
  
  processMove(state: Record<string, unknown>, move: unknown): {
    newState: Record<string, unknown>;
    feedback?: unknown;
    won?: boolean;
    lost?: boolean;
  } {
    const minesweeperState = state as MinesweeperState;
    const minesweeperMove = move as MinesweeperMove;
    
    // Clone grid
    const rows = minesweeperState.rows;
    const cols = minesweeperState.cols;
    const newGrid: MinesweeperCell[][] = new Array(rows);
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
    
    let won = false;
    let lost = false;
    let flagsPlaced = minesweeperState.flagsPlaced;
    let cellsRevealed = minesweeperState.cellsRevealed;
    let firstClick = minesweeperState.firstClick;
    
    const cell = newGrid[minesweeperMove.row][minesweeperMove.col];
    
    if (minesweeperMove.type === 'reveal') {
      firstClick = false;
      
      if (cell.isMine) {
        cell.state = 'exploded';
        lost = true;
      } else {
        const newlyRevealed = this.revealCells(
          newGrid,
          minesweeperMove.row,
          minesweeperMove.col,
          rows,
          cols
        );
        cellsRevealed = minesweeperState.cellsRevealed + newlyRevealed;
        
        const totalCells = rows * cols;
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
  
  checkWin(state: Record<string, unknown>): boolean {
    const minesweeperState = state as MinesweeperState;
    const totalCells = minesweeperState.rows * minesweeperState.cols;
    const nonMineCells = totalCells - minesweeperState.totalMines;
    return minesweeperState.cellsRevealed === nonMineCells;
  }
  
  checkLoss(state: Record<string, unknown>): boolean {
    const minesweeperState = state as MinesweeperState;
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
  
  getHint(state: Record<string, unknown>): unknown | null {
    const minesweeperState = state as MinesweeperState;
    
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
  
  getInitialState(puzzle: {
    puzzleId: string;
    solution: unknown;
    difficulty: Difficulty;
    config: Record<string, unknown>;
    metadata?: Record<string, unknown>;
  }): Record<string, unknown> {
    const solution = puzzle.solution as { minePositions: Array<{ row: number; col: number }>; rows: number; cols: number; totalMines: number };
    const rows = solution.rows;
    const cols = solution.cols;
    const grid: MinesweeperCell[][] = [];
    const isPractice = puzzle.puzzleId.includes('-practice-');
    const minesGenerated = !isPractice;
    
    // Initialize grid
    for (let i = 0; i < rows; i++) {
      grid[i] = [];
      for (let j = 0; j < cols; j++) {
        const isMine = minesGenerated && solution.minePositions.some(pos => pos.row === i && pos.col === j);
        grid[i][j] = {
          isMine,
          state: 'hidden',
          adjacentMines: 0,
        };
      }
    }
    
    // Calculate adjacent mines if mines are generated
    if (minesGenerated) {
      for (let i = 0; i < rows; i++) {
        for (let j = 0; j < cols; j++) {
          grid[i][j].adjacentMines = this.countAdjacentMines(grid, i, j, rows, cols);
        }
      }
    }
    
    // For daily mode, auto-reveal a safe starting position
    let cellsRevealed = 0;
    let firstClick = true;
    let gameStarted = false;
    
    if (!isPractice && minesGenerated) {
      // Find a safe starting position (preferably with 0 adjacent mines)
      const zeroCells: Array<{ row: number; col: number }> = [];
      for (let i = 0; i < rows; i++) {
        for (let j = 0; j < cols; j++) {
          if (!grid[i][j].isMine && grid[i][j].adjacentMines === 0) {
            zeroCells.push({ row: i, col: j });
          }
        }
      }
      
      if (zeroCells.length > 0) {
        const startPos = zeroCells[0];
        cellsRevealed = this.revealCells(grid, startPos.row, startPos.col, rows, cols);
        firstClick = false;
        gameStarted = true;
      }
    }
    
    // Extract new properties from metadata
    const mineCountRange = puzzle.metadata?.mineCountRange as { min: number; max: number } | undefined;
    const mineCountHidden = (puzzle.metadata?.mineCountHidden as boolean) ?? false;
    const actualMineCount = (puzzle.metadata?.actualMineCount as number) ?? solution.totalMines;
    const hiddenNumbersPercentage = (puzzle.metadata?.hiddenNumbersPercentage as number) ?? 0;
    const ensureWinnable = (puzzle.metadata?.ensureWinnable as boolean) ?? false;
    const requireAdvancedLogic = (puzzle.metadata?.requireAdvancedLogic as boolean) ?? false;
    const minLogicalSteps = (puzzle.metadata?.minLogicalSteps as number) ?? 0;
    const noObviousMoves = (puzzle.metadata?.noObviousMoves as boolean) ?? false;
    const limitedFlags = (puzzle.metadata?.limitedFlags as boolean) ?? false;
    const maxFlags = (puzzle.metadata?.maxFlags as number) ?? solution.totalMines;
    const flagPenalty = (puzzle.metadata?.flagPenalty as boolean) ?? false;
    const sequentialReveal = (puzzle.metadata?.sequentialReveal as boolean) ?? false;
    
    const state: MinesweeperState = {
      grid,
      rows,
      cols,
      totalMines: actualMineCount, // Use actual mine count
      flagsPlaced: 0,
      cellsRevealed,
      gameStarted,
      firstClick,
      puzzleId: puzzle.puzzleId,
      // Mine count settings
      mineCountRange,
      mineCountHidden,
      actualMineCount,
      // Logical thinking settings
      hiddenNumbersPercentage,
      ensureWinnable,
      requireAdvancedLogic,
      minLogicalSteps,
      noObviousMoves,
      limitedFlags,
      maxFlags,
      flagPenalty,
      sequentialReveal,
    };
    
    return state;
  }
  
  private countAdjacentMines(grid: MinesweeperCell[][], row: number, col: number, rows: number, cols: number): number {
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
  
  private revealCells(grid: MinesweeperCell[][], row: number, col: number, rows: number, cols: number): number {
    const cellsToReveal: Array<{ row: number; col: number }> = [];
    cellsToReveal.push({ row, col });
    let revealedCount = 0;
    
    while (cellsToReveal.length > 0) {
      const { row: r, col: c } = cellsToReveal.pop()!;
      const cell = grid[r][c];
      
      if (cell.state === 'revealed' || cell.state === 'flagged') {
        continue;
      }
      
      cell.state = 'revealed';
      revealedCount += 1;
      
      if (cell.adjacentMines === 0) {
        const rowStart = Math.max(0, r - 1);
        const rowEnd = Math.min(rows - 1, r + 1);
        const colStart = Math.max(0, c - 1);
        const colEnd = Math.min(cols - 1, c + 1);
        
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

    return revealedCount;
  }
}

export const minesweeperGame = new MinesweeperGame();
