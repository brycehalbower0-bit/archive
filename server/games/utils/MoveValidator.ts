import type { MoveValidationResult } from "../game.interface";

/**
 * Base class for move validation utilities.
 * Provides common validation patterns that can be reused across games.
 */
export abstract class MoveValidator {
  /**
   * Validate that row and column are within grid bounds.
   * @param row - Row index to validate
   * @param col - Column index to validate
   * @param rows - Total number of rows in the grid
   * @param cols - Total number of columns in the grid
   * @returns Validation result
   */
  static validateBounds(row: number, col: number, rows: number, cols: number): MoveValidationResult {
    if (typeof row !== 'number' || typeof col !== 'number') {
      return { valid: false, error: 'Row and col must be numbers' };
    }
    if (row < 0 || row >= rows || col < 0 || col >= cols) {
      return { valid: false, error: `Position (${row}, ${col}) is out of bounds. Grid size: ${rows}x${cols}` };
    }
    return { valid: true };
  }

  /**
   * Validate that a cell is in one of the allowed states.
   * @param cell - Cell object to check (must have a 'state' property)
   * @param allowedStates - Array of allowed state values
   * @returns Validation result
   */
  static validateCellState(cell: unknown, allowedStates: string[]): MoveValidationResult {
    if (!cell || typeof cell !== 'object') {
      return { valid: false, error: 'Invalid cell object' };
    }
    const cellState = (cell as { state?: unknown }).state;
    if (!allowedStates.includes(cellState as string)) {
      return { valid: false, error: `Cell state '${cellState}' is not allowed. Allowed states: ${allowedStates.join(', ')}` };
    }
    return { valid: true };
  }

  /**
   * Validate that a move object contains all required fields.
   * @param move - Move object to validate
   * @param requiredFields - Array of required field names
   * @returns Validation result
   */
  static validateRequiredFields(move: unknown, requiredFields: string[]): MoveValidationResult {
    if (!move || typeof move !== 'object') {
      return { valid: false, error: 'Invalid move: must be an object' };
    }
    const moveObj = move as Record<string, unknown>;
    for (const field of requiredFields) {
      if (!(field in moveObj)) {
        return { valid: false, error: `Invalid move: missing required field '${field}'` };
      }
    }
    return { valid: true };
  }
}
