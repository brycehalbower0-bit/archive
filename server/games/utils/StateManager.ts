/**
 * Utility class for managing game state with immutable updates.
 * Provides efficient cloning methods for grids and state objects.
 */
export class StateManager {
  /**
   * Clone a 2D grid efficiently.
   * Creates a new grid with cloned rows and cells.
   * @param grid - 2D grid to clone
   * @param cloneCell - Optional function to clone individual cells (for deep cloning)
   * @returns New cloned grid
   */
  static cloneGrid<T>(grid: T[][], cloneCell?: (cell: T) => T): T[][] {
    const rows = grid.length;
    const newGrid: T[][] = new Array(rows);
    for (let i = 0; i < rows; i++) {
      const cols = grid[i].length;
      newGrid[i] = new Array(cols);
      const sourceRow = grid[i];
      for (let j = 0; j < cols; j++) {
        newGrid[i][j] = cloneCell ? cloneCell(sourceRow[j]) : sourceRow[j];
      }
    }
    return newGrid;
  }

  /**
   * Clone a single row from a grid.
   * Useful for optimizing updates when only one row changes.
   * @param grid - 2D grid
   * @param rowIndex - Index of row to clone
   * @returns New cloned row array
   */
  static cloneRow<T>(grid: T[][], rowIndex: number): T[] {
    const row = grid[rowIndex];
    const cols = row.length;
    const newRow: T[] = new Array(cols);
    for (let j = 0; j < cols; j++) {
      newRow[j] = row[j];
    }
    return newRow;
  }

  /**
   * Update a single cell in a grid immutably.
   * Only clones the affected row for efficiency.
   * @param grid - 2D grid
   * @param row - Row index of cell
   * @param col - Column index of cell
   * @param updater - Function to update the cell value
   * @returns New grid with updated cell
   */
  static updateCell<T>(
    grid: T[][],
    row: number,
    col: number,
    updater: (cell: T) => T
  ): T[][] {
    const newGrid = [...grid];
    newGrid[row] = [...grid[row]];
    newGrid[row][col] = updater(grid[row][col]);
    return newGrid;
  }

  /**
   * Clone a state object.
   * @param state - State object to clone
   * @param deep - Whether to perform deep clone (default: false, shallow clone)
   * @returns Cloned state object
   */
  static cloneState<T>(state: T, deep: boolean = false): T {
    if (deep) {
      return JSON.parse(JSON.stringify(state)) as T;
    }
    return { ...state };
  }
}
