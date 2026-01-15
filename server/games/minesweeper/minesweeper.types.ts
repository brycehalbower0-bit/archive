/**
 * Minesweeper-specific types.
 */

export type CellState = 'hidden' | 'revealed' | 'flagged' | 'exploded';

export interface MinesweeperCell {
  isMine: boolean;
  state: CellState;
  adjacentMines: number; // Number of mines in adjacent cells (0-8)
}

export interface MinesweeperState {
  grid: MinesweeperCell[][]; // 2D grid of cells
  rows: number;
  cols: number;
  totalMines: number;
  flagsPlaced: number;
  cellsRevealed: number;
  gameStarted: boolean;
  firstClick: boolean; // Track if this is the first click (to avoid clicking mine on first click)
  puzzleId?: string; // Store puzzleId for practice mode seed generation
}

export interface MinesweeperMove {
  type: 'reveal' | 'flag' | 'unflag';
  row: number;
  col: number;
}
