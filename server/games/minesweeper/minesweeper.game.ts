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
    
    // Validate configuration
    if (rows <= 0 || cols <= 0 || totalMines < 0) {
      console.error('[MINESWEEPER] Invalid puzzle configuration:', { rows, cols, totalMines, difficulty });
      throw new Error(`Invalid puzzle configuration: rows=${rows}, cols=${cols}, totalMines=${totalMines}`);
    }
    
    if (totalMines >= rows * cols) {
      console.error('[MINESWEEPER] Too many mines for grid size:', { rows, cols, totalMines });
      throw new Error(`Too many mines (${totalMines}) for grid size (${rows}x${cols})`);
    }
    
    // Check if this is practice mode (practice mode mines are generated on first click)
    const isPractice = puzzleId.includes('-practice-');
    
    let minePositions: Array<{ row: number; col: number }> = [];
    
    if (isPractice) {
      // For practice mode, don't generate mines yet - they'll be generated on first click
      // This ensures the first click is always safe
      minePositions = [];
      console.log(`[MINESWEEPER] Practice mode puzzle generated: ${rows}x${cols}, ${totalMines} mines (will be generated on first click)`);
    } else {
      // For daily mode, generate mines deterministically
      const seed = this.hashStringToNumber(puzzleId);
      minePositions = this.generateMinePositions(rows, cols, totalMines, seed);
      console.log(`[MINESWEEPER] Daily mode puzzle generated: ${rows}x${cols}, ${totalMines} mines, ${minePositions.length} mine positions`);
    }
    
    const puzzle = {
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
    
    // Validate puzzle structure
    if (!puzzle.solution || !puzzle.solution.rows || !puzzle.solution.cols || puzzle.solution.totalMines === undefined) {
      console.error('[MINESWEEPER] Invalid puzzle structure generated:', puzzle);
      throw new Error('Failed to generate valid puzzle structure');
    }
    
    return puzzle;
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
        // Check if this is practice mode by checking puzzleId or if any cell is a mine
        // Practice mode is detected by puzzleId containing '-practice-' OR by absence of mines
        const puzzleId = minesweeperState.puzzleId || '';
        const isPracticeMode = puzzleId.includes('-practice-');
        const hasMines = newGrid.some(row => row.some(cell => cell.isMine));
        
        // Defensive check: If puzzleId indicates practice mode OR no mines exist, generate mines
        if (isPracticeMode || !hasMines) {
          // Practice mode: Generate mines excluding the first click position
          // Use puzzleId-based seed for unique game generation per practice session
          const effectivePuzzleId = puzzleId || 
            `${minesweeperState.rows}-${minesweeperState.cols}-${Date.now()}`;
          const exclusionSeed = this.hashStringToNumber(
            `${effectivePuzzleId}-${minesweeperMove.row}-${minesweeperMove.col}`
          );
          
          const newMinePositions = this.generateMinePositionsExcluding(
            minesweeperState.rows,
            minesweeperState.cols,
            minesweeperState.totalMines,
            exclusionSeed,
            [{ row: minesweeperMove.row, col: minesweeperMove.col }]
          );
          
          // Validate mine positions were generated
          if (newMinePositions.length !== minesweeperState.totalMines) {
            console.error('[MINESWEEPER] Mine generation failed:', {
              expected: minesweeperState.totalMines,
              actual: newMinePositions.length,
              rows: minesweeperState.rows,
              cols: minesweeperState.cols,
              clickedRow: minesweeperMove.row,
              clickedCol: minesweeperMove.col
            });
          }
          
          // Optimize: Build mine position set for O(1) lookup
          const minePositionSet = new Set<string>();
          for (const pos of newMinePositions) {
            minePositionSet.add(`${pos.row},${pos.col}`);
          }
          
          // Rebuild grid with new mine positions
          const rows = minesweeperState.rows;
          const cols = minesweeperState.cols;
          let minesPlaced = 0;
          for (let i = 0; i < rows; i++) {
            const row = newGrid[i];
            for (let j = 0; j < cols; j++) {
              const isMine = minePositionSet.has(`${i},${j}`);
              row[j].isMine = isMine;
              if (isMine) minesPlaced++;
            }
          }
          
          // Verify mines were actually placed
          if (minesPlaced !== minesweeperState.totalMines) {
            console.error('[MINESWEEPER] Mine placement count mismatch:', {
              expected: minesweeperState.totalMines,
              actual: minesPlaced,
              minePositions: newMinePositions.length
            });
          }
          
          console.log('[MINESWEEPER] Practice mode mines generated:', {
            totalMines: minesweeperState.totalMines,
            minesPlaced,
            clickedCell: { row: minesweeperMove.row, col: minesweeperMove.col },
            puzzleId: effectivePuzzleId
          });
          
          // Recalculate adjacent mines for all cells (cache row/col access)
          for (let i = 0; i < rows; i++) {
            const row = newGrid[i];
            for (let j = 0; j < cols; j++) {
              row[j].adjacentMines = this.countAdjacentMines(newGrid, i, j, rows, cols);
            }
          }
          
          // Verify the clicked cell is not a mine (should be excluded)
          if (newGrid[minesweeperMove.row][minesweeperMove.col].isMine) {
            console.error('[MINESWEEPER] ERROR: Clicked cell is a mine after generation!', {
              row: minesweeperMove.row,
              col: minesweeperMove.col
            });
            // Safety: Remove mine from clicked cell
            newGrid[minesweeperMove.row][minesweeperMove.col].isMine = false;
            // Recalculate adjacent mines again after fixing
            for (let i = 0; i < rows; i++) {
              const row = newGrid[i];
              for (let j = 0; j < cols; j++) {
                row[j].adjacentMines = this.countAdjacentMines(newGrid, i, j, rows, cols);
              }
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
      const clickedCell = newGrid[minesweeperMove.row][minesweeperMove.col];
      if (clickedCell.isMine) {
        // Clicked on a mine - game over
        clickedCell.state = 'exploded';
        lost = true;
        console.log('[MINESWEEPER] Game lost: clicked on mine', {
          row: minesweeperMove.row,
          col: minesweeperMove.col
        });
      } else {
        // Reveal cell and adjacent cells if it's a zero
        // Track how many cells were revealed in this operation without full grid scans
        const clickedAdjacentMines = clickedCell.adjacentMines;
        const newlyRevealed = this.revealCells(
          newGrid,
          minesweeperMove.row,
          minesweeperMove.col,
          minesweeperState.rows,
          minesweeperState.cols
        );
        cellsRevealed = minesweeperState.cellsRevealed + newlyRevealed;
        
        console.log('[MINESWEEPER] Cell revealed:', {
          row: minesweeperMove.row,
          col: minesweeperMove.col,
          adjacentMines: clickedAdjacentMines,
          newlyRevealed,
          totalRevealed: cellsRevealed,
          firstClick
        });
        
        // Check win condition: all non-mine cells revealed
        const totalCells = minesweeperState.rows * minesweeperState.cols;
        const nonMineCells = totalCells - minesweeperState.totalMines;
        won = cellsRevealed === nonMineCells;
        
        if (won) {
          console.log('[MINESWEEPER] Game won!', {
            cellsRevealed,
            nonMineCells,
            totalCells,
            totalMines: minesweeperState.totalMines
          });
        }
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
    
    // Validate solution structure
    if (!solution || typeof solution.rows !== 'number' || typeof solution.cols !== 'number' || typeof solution.totalMines !== 'number') {
      console.error('[MINESWEEPER] Invalid solution structure:', solution);
      throw new Error('Invalid puzzle solution: missing or invalid rows, cols, or totalMines');
    }
    
    const rows = solution.rows;
    const cols = solution.cols;
    const totalMines = solution.totalMines;
    
    // Validate dimensions
    if (rows <= 0 || cols <= 0 || totalMines < 0) {
      console.error('[MINESWEEPER] Invalid dimensions:', { rows, cols, totalMines });
      throw new Error(`Invalid grid dimensions: rows=${rows}, cols=${cols}, totalMines=${totalMines}`);
    }
    
    if (totalMines >= rows * cols) {
      console.error('[MINESWEEPER] Too many mines for grid size:', { rows, cols, totalMines });
      throw new Error(`Too many mines (${totalMines}) for grid size (${rows}x${cols})`);
    }
    
    const grid: MinesweeperCell[][] = [];
    const isPractice = puzzle.puzzleId.includes('-practice-');
    
    // For practice mode, mines haven't been generated yet (will be generated on first click)
    // For daily mode, mines are already generated
    const minesGenerated = !isPractice;
    
    // Initialize grid - ensure it's always created with correct dimensions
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
    
    // Validate grid was created correctly
    if (grid.length !== rows || grid.some(row => !Array.isArray(row) || row.length !== cols)) {
      console.error('[MINESWEEPER] Grid initialization failed:', { 
        expectedRows: rows, 
        actualRows: grid.length,
        expectedCols: cols,
        actualCols: grid[0]?.length 
      });
      throw new Error('Failed to initialize grid with correct dimensions');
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
        cellsRevealed = this.revealCells(grid, safeStartRow, safeStartCol, rows, cols);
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
      puzzleId: puzzle.puzzleId, // Store puzzleId for practice mode seed generation
    };
    
    // Final validation: ensure state is complete and valid
    if (!state.grid || state.grid.length === 0) {
      console.error('[MINESWEEPER] State validation failed: grid is empty', { 
        isPractice, 
        rows, 
        cols, 
        gridLength: state.grid?.length 
      });
      throw new Error('Failed to create valid game state: grid is empty');
    }
    
    console.log(`[MINESWEEPER] Initial state created: ${rows}x${cols} grid, ${totalMines} mines, practice=${isPractice}, grid cells=${rows * cols}`);
    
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
  private revealCells(grid: MinesweeperCell[][], row: number, col: number, rows: number, cols: number): number {
    // Use iterative approach with stack (LIFO) for better cache locality
    // Pre-allocate array with reasonable initial capacity to reduce reallocations
    const cellsToReveal: Array<{ row: number; col: number }> = [];
    cellsToReveal.push({ row, col });
    let revealedCount = 0;
    let minesEncountered = 0;
    
    while (cellsToReveal.length > 0) {
      const { row: r, col: c } = cellsToReveal.pop()!;
      const cell = grid[r][c];
      
      // Skip if already revealed or flagged
      if (cell.state === 'revealed' || cell.state === 'flagged') {
        continue;
      }
      
      // Safety check: Never reveal a mine
      if (cell.isMine) {
        minesEncountered++;
        console.warn('[MINESWEEPER] Attempted to reveal mine at', { row: r, col: c });
        continue;
      }
      
      // Reveal this cell
      cell.state = 'revealed';
      revealedCount += 1;
      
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
            // Only add hidden, non-mine cells to the reveal queue
            if (adjacentCell.state === 'hidden' && !adjacentCell.isMine) {
              cellsToReveal.push({ row: i, col: j });
            }
          }
        }
      }
    }
    
    if (minesEncountered > 0) {
      console.error('[MINESWEEPER] Mines encountered during reveal cascade:', minesEncountered);
    }
    
    if (revealedCount > rows * cols * 0.5) {
      console.warn('[MINESWEEPER] Large cascade reveal:', {
        revealedCount,
        totalCells: rows * cols,
        percentage: (revealedCount / (rows * cols) * 100).toFixed(1) + '%'
      });
    }

    return revealedCount;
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
