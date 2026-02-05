/**
 * Minesweeper-specific types (client-side).
 */

export type CellState = 'hidden' | 'revealed' | 'flagged' | 'exploded';

export interface MinesweeperCell {
  isMine: boolean;
  state: CellState;
  adjacentMines: number; // Number of mines in adjacent cells (0-8)
  isHiddenNumber?: boolean; // If true, show "??" instead of the number (for logical thinking mode)
}

export interface MinesweeperState {
  [key: string]: unknown;
  grid: MinesweeperCell[][]; // 2D grid of cells
  rows: number;
  cols: number;
  totalMines: number; // Actual mine count (or target if random)
  flagsPlaced: number;
  cellsRevealed: number;
  gameStarted: boolean;
  firstClick: boolean; // Track if this is the first click (to avoid clicking mine on first click)
  puzzleId?: string; // Store puzzleId for practice mode seed generation
  // Mine count settings
  mineCountRange?: { min: number; max: number }; // Range for random mine count
  mineCountHidden?: boolean; // Hide the mine count from the player
  actualMineCount?: number; // Actual mine count when random is used (same as totalMines after generation)
  // Logical thinking settings
  hiddenNumbersPercentage?: number; // 0-100, percentage of number tiles that show "??"
  ensureWinnable?: boolean; // Ensure puzzle can be solved with pure logic
  requireAdvancedLogic?: boolean; // Require advanced patterns
  minLogicalSteps?: number; // Minimum logical deduction steps required
  noObviousMoves?: boolean; // No immediately obvious moves
  limitedFlags?: boolean; // Limit number of flags
  maxFlags?: number; // Maximum flags allowed (if limitedFlags is true)
  flagPenalty?: boolean; // Penalize incorrect flags
  sequentialReveal?: boolean; // Only reveal cells adjacent to revealed cells
}

export interface MinesweeperMove {
  type: 'reveal' | 'flag' | 'unflag';
  row: number;
  col: number;
}
