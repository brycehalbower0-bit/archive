/**
 * Utility class for grid operations.
 * Provides reusable methods for working with 2D grids in games.
 */
export class GridUtils {
  /**
   * Get all adjacent positions for a given cell (excluding the cell itself).
   * @param row - Row index of the cell
   * @param col - Column index of the cell
   * @param rows - Total number of rows in the grid
   * @param cols - Total number of columns in the grid
   * @param includeDiagonals - Whether to include diagonal neighbors (default: true)
   * @returns Array of adjacent positions {row, col}
   */
  static getAdjacentPositions(
    row: number,
    col: number,
    rows: number,
    cols: number,
    includeDiagonals: boolean = true
  ): Array<{ row: number; col: number }> {
    const positions: Array<{ row: number; col: number }> = [];
    const rowStart = Math.max(0, row - 1);
    const rowEnd = Math.min(rows - 1, row + 1);
    const colStart = Math.max(0, col - 1);
    const colEnd = Math.min(cols - 1, col + 1);
    
    for (let i = rowStart; i <= rowEnd; i++) {
      for (let j = colStart; j <= colEnd; j++) {
        // Exclude the center cell itself
        if (i === row && j === col) continue;
        
        // If diagonals are excluded, only include orthogonal neighbors
        if (!includeDiagonals && i !== row && j !== col) continue;
        
        positions.push({ row: i, col: j });
      }
    }
    
    return positions;
  }

  /**
   * Get adjacent cells from a grid.
   * @param grid - 2D grid array
   * @param row - Row index of the cell
   * @param col - Column index of the cell
   * @param rows - Total number of rows in the grid
   * @param cols - Total number of columns in the grid
   * @param includeDiagonals - Whether to include diagonal neighbors (default: true)
   * @returns Array of adjacent cell values
   */
  static getAdjacentCells<T>(
    grid: T[][],
    row: number,
    col: number,
    rows: number,
    cols: number,
    includeDiagonals: boolean = true
  ): T[] {
    const positions = this.getAdjacentPositions(row, col, rows, cols, includeDiagonals);
    return positions.map(pos => grid[pos.row][pos.col]);
  }

  /**
   * Check if a position is valid within grid bounds.
   * @param row - Row index to check
   * @param col - Column index to check
   * @param rows - Total number of rows in the grid
   * @param cols - Total number of columns in the grid
   * @returns True if position is valid
   */
  static isValidPosition(row: number, col: number, rows: number, cols: number): boolean {
    return row >= 0 && row < rows && col >= 0 && col < cols;
  }

  /**
   * Count adjacent cells that match a predicate.
   * @param grid - 2D grid array
   * @param row - Row index of the cell
   * @param col - Column index of the cell
   * @param rows - Total number of rows in the grid
   * @param cols - Total number of columns in the grid
   * @param predicate - Function to test each adjacent cell
   * @param includeDiagonals - Whether to include diagonal neighbors (default: true)
   * @returns Count of adjacent cells matching the predicate
   */
  static countAdjacent<T>(
    grid: T[][],
    row: number,
    col: number,
    rows: number,
    cols: number,
    predicate: (cell: T) => boolean,
    includeDiagonals: boolean = true
  ): number {
    const adjacentCells = this.getAdjacentCells(grid, row, col, rows, cols, includeDiagonals);
    return adjacentCells.filter(predicate).length;
  }
}
