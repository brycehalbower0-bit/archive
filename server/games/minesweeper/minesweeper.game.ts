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
  
  async generatePuzzle(puzzleId: string, difficulty: Difficulty, customSettings?: Record<string, unknown>): Promise<GamePuzzle> {
    const config = this.getDifficultyConfig(difficulty, customSettings);
    let rows = config.params.rows as number || 9;
    let cols = config.params.cols as number || 9;
    const totalMinesParam = config.params.totalMines;
    
    // Handle random mine count
    let totalMines: number;
    let mineCountRange: { min: number; max: number } | undefined;
    let actualMineCount: number | undefined;
    
    // Check if this is practice mode (before we potentially override totalMines)
    const isPractice = puzzleId.includes('-practice-');
    
    // For daily mode, randomly select difficulty first (deterministic per day)
    let actualDifficulty = difficulty;
    if (!isPractice) {
      const seed = this.hashStringToNumber(puzzleId);
      let seedValue = seed;
      const seededRandom = () => {
        seedValue = (seedValue * 9301 + 49297) % 233280;
        return seedValue / 233280;
      };
      
      const difficulties: Difficulty[] = ['easy', 'medium', 'hard', 'expert'];
      const difficultyIndex = Math.floor(seededRandom() * difficulties.length);
      actualDifficulty = difficulties[difficultyIndex];
      
      // Get config for randomly selected difficulty
      const randomConfig = this.getDifficultyConfig(actualDifficulty, customSettings);
      rows = randomConfig.params.rows as number || 9;
      cols = randomConfig.params.cols as number || 9;
      const randomTotalMinesParam = randomConfig.params.totalMines;
      
      // Handle random mine count for daily mode if needed
      if (typeof randomTotalMinesParam === 'object' && randomTotalMinesParam !== null && 'random' in randomTotalMinesParam && randomTotalMinesParam.random === true) {
        mineCountRange = {
          min: (randomTotalMinesParam as { min: number; max: number; random: true }).min,
          max: (randomTotalMinesParam as { min: number; max: number; random: true }).max,
        };
        const range = mineCountRange.max - mineCountRange.min + 1;
        totalMines = mineCountRange.min + Math.floor(seededRandom() * range);
        actualMineCount = totalMines;
      } else {
        totalMines = (randomTotalMinesParam as number) || 10;
      }
      
      console.log(`[MINESWEEPER] Daily mode random difficulty selected: ${actualDifficulty}, grid: ${rows}x${cols}, mines: ${totalMines}`);
    } else {
      // Practice mode: use original config, handle random mine count if specified
      if (typeof totalMinesParam === 'object' && totalMinesParam !== null && 'random' in totalMinesParam && totalMinesParam.random === true) {
        // Random mine count
        mineCountRange = {
          min: (totalMinesParam as { min: number; max: number; random: true }).min,
          max: (totalMinesParam as { min: number; max: number; random: true }).max,
        };
        
        // Generate random mine count using puzzleId as seed for determinism
        const seed = this.hashStringToNumber(puzzleId);
        let seedValue = seed;
        const seededRandom = () => {
          seedValue = (seedValue * 9301 + 49297) % 233280;
          return seedValue / 233280;
        };
        
        // Generate random number in range
        const range = mineCountRange.max - mineCountRange.min + 1;
        totalMines = mineCountRange.min + Math.floor(seededRandom() * range);
        actualMineCount = totalMines;
        
        console.log(`[MINESWEEPER] Random mine count generated: ${totalMines} (range: ${mineCountRange.min}-${mineCountRange.max})`);
      } else {
        // Fixed mine count
        totalMines = (totalMinesParam as number) || 10;
      }
    }
    
    // Validate configuration
    if (rows <= 0 || cols <= 0 || totalMines < 0) {
      console.error('[MINESWEEPER] Invalid puzzle configuration:', { rows, cols, totalMines, difficulty });
      throw new Error(`Invalid puzzle configuration: rows=${rows}, cols=${cols}, totalMines=${totalMines}`);
    }
    
    if (totalMines >= rows * cols) {
      console.error('[MINESWEEPER] Too many mines for grid size:', { rows, cols, totalMines });
      throw new Error(`Too many mines (${totalMines}) for grid size (${rows}x${cols})`);
    }
    
    // Always generate mines for both modes (on game start, not first click)
    const seed = this.hashStringToNumber(puzzleId);
    let minePositions: Array<{ row: number; col: number }> = [];
    
    if (isPractice) {
      // For practice mode, generate mines using puzzleId as seed (ensures new game each restart)
      minePositions = this.generateMinePositions(rows, cols, totalMines, seed);
      console.log(`[MINESWEEPER] Practice mode puzzle generated: ${rows}x${cols}, ${totalMines} mines, ${minePositions.length} mine positions`);
    } else {
      // For daily mode, generate mines deterministically (same game each day)
      minePositions = this.generateMinePositions(rows, cols, totalMines, seed);
      console.log(`[MINESWEEPER] Daily mode puzzle generated: ${rows}x${cols}, ${totalMines} mines, ${minePositions.length} mine positions`);
    }
    
    // Extract Minesweeper-specific settings from config.params (from preset) or customSettings
    const hiddenNumbersPercentage = (config.params.hiddenNumbersPercentage as number) ?? (customSettings?.hiddenNumbersPercentage as number) ?? 0;
    const ensureWinnable = (config.params.ensureWinnable as boolean) ?? (customSettings?.ensureWinnable as boolean) ?? false;
    const requireAdvancedLogic = (config.params.requireAdvancedLogic as boolean) ?? (customSettings?.requireAdvancedLogic as boolean) ?? false;
    const minLogicalSteps = (config.params.minLogicalSteps as number) ?? (customSettings?.minLogicalSteps as number) ?? 0;
    const noObviousMoves = (config.params.noObviousMoves as boolean) ?? (customSettings?.noObviousMoves as boolean) ?? false;
    const limitedFlags = (config.params.limitedFlags as boolean) ?? (customSettings?.limitedFlags as boolean) ?? false;
    const maxFlags = (config.params.maxFlags as number) ?? (customSettings?.maxFlags as number) ?? totalMines;
    const flagPenalty = (config.params.flagPenalty as boolean) ?? (customSettings?.flagPenalty as boolean) ?? false;
    const sequentialReveal = (config.params.sequentialReveal as boolean) ?? (customSettings?.sequentialReveal as boolean) ?? false;
    const mineCountHidden = (config.params.mineCountHidden as boolean) ?? (customSettings?.mineCountHidden as boolean) ?? false;
    
    // Check winnability if required (for both modes now that mines are generated)
    if (ensureWinnable && minePositions.length > 0) {
      // Create a temporary grid to check winnability
      const tempGrid: MinesweeperCell[][] = [];
      for (let i = 0; i < rows; i++) {
        tempGrid[i] = [];
        for (let j = 0; j < cols; j++) {
          const isMine = minePositions.some(pos => pos.row === i && pos.col === j);
          tempGrid[i][j] = {
            isMine,
            state: 'hidden',
            adjacentMines: 0,
          };
        }
      }
      
      // Calculate adjacent mines
      for (let i = 0; i < rows; i++) {
        for (let j = 0; j < cols; j++) {
          tempGrid[i][j].adjacentMines = this.countAdjacentMines(tempGrid, i, j, rows, cols);
        }
      }
      
      // Check winnability
      const winnability = this.isPuzzleWinnable(tempGrid, rows, cols, totalMines);
      
      if (!winnability.winnable) {
        console.log('[MINESWEEPER] Puzzle not winnable, regenerating...', { puzzleId });
        // Regenerate with a different seed
        const newSeed = this.hashStringToNumber(puzzleId + '-retry-' + Date.now());
        minePositions = this.generateMinePositions(rows, cols, totalMines, newSeed);
        // Recursively check again (with max retries to prevent infinite loop)
        // For now, just log and continue
      }
      
      // Check other requirements
      if (requireAdvancedLogic && !this.requiresAdvancedLogic(tempGrid, rows, cols)) {
        console.log('[MINESWEEPER] Puzzle does not require advanced logic, regenerating...', { puzzleId });
        const newSeed = this.hashStringToNumber(puzzleId + '-advanced-' + Date.now());
        minePositions = this.generateMinePositions(rows, cols, totalMines, newSeed);
      }
      
      if (noObviousMoves && this.hasObviousMoves(tempGrid, rows, cols)) {
        console.log('[MINESWEEPER] Puzzle has obvious moves, regenerating...', { puzzleId });
        const newSeed = this.hashStringToNumber(puzzleId + '-noobvious-' + Date.now());
        minePositions = this.generateMinePositions(rows, cols, totalMines, newSeed);
      }
      
      if (minLogicalSteps > 0 && winnability.logicalSteps < minLogicalSteps) {
        console.log('[MINESWEEPER] Puzzle does not meet minimum logical steps, regenerating...', { 
          puzzleId,
          required: minLogicalSteps,
          actual: winnability.logicalSteps
        });
        const newSeed = this.hashStringToNumber(puzzleId + '-minsteps-' + Date.now());
        minePositions = this.generateMinePositions(rows, cols, totalMines, newSeed);
      }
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
        // Mine count settings
        mineCountRange,
        mineCountHidden,
        actualMineCount: actualMineCount ?? totalMines,
        // Daily mode random difficulty
        selectedDifficulty: !isPractice ? actualDifficulty : undefined,
        // Include custom settings in metadata for getInitialState
        hiddenNumbersPercentage,
        ensureWinnable,
        requireAdvancedLogic,
        minLogicalSteps,
        noObviousMoves,
        limitedFlags,
        maxFlags,
        flagPenalty,
        sequentialReveal,
      },
    };
    
    // Log metadata for debugging
    console.log('[MINESWEEPER] Puzzle metadata:', {
      puzzleId,
      hiddenNumbersPercentage,
      ensureWinnable,
      requireAdvancedLogic,
      limitedFlags,
      maxFlags,
      sequentialReveal,
    });
    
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
      
      // Check sequential reveal constraint
      if (minesweeperState.sequentialReveal && minesweeperState.cellsRevealed > 0) {
        const adjacent = this.getAdjacentPositions(
          minesweeperMove.row,
          minesweeperMove.col,
          minesweeperState.rows,
          minesweeperState.cols
        );
        const hasAdjacentRevealed = adjacent.some(pos => {
          const adjCell = minesweeperState.grid[pos.row][pos.col];
          return adjCell.state === 'revealed';
        });
        
        if (!hasAdjacentRevealed) {
          return { valid: false, error: 'Can only reveal cells adjacent to already revealed cells' };
        }
      }
    } else if (minesweeperMove.type === 'flag') {
      if (cell.state === 'flagged') {
        return { valid: false, error: 'Cell is already flagged' };
      }
      if (cell.state === 'revealed') {
        return { valid: false, error: 'Cannot flag a revealed cell' };
      }
      
      // Check limited flags constraint
      const maxFlags = minesweeperState.limitedFlags && minesweeperState.maxFlags 
        ? minesweeperState.maxFlags 
        : minesweeperState.totalMines;
      
      if (minesweeperState.flagsPlaced >= maxFlags) {
        return { valid: false, error: `Maximum number of flags reached (${maxFlags})` };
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
          adjacentMines: sourceRow[j].adjacentMines,
          isHiddenNumber: sourceRow[j].isHiddenNumber
        };
        }
      }
    } else {
      // For flag/unflag, shallow clone only the affected row
      newGrid = [...minesweeperState.grid];
      newGrid[minesweeperMove.row] = [...minesweeperState.grid[minesweeperMove.row]];
      newGrid[minesweeperMove.row][minesweeperMove.col] = { 
        ...minesweeperState.grid[minesweeperMove.row][minesweeperMove.col],
        isHiddenNumber: minesweeperState.grid[minesweeperMove.row][minesweeperMove.col].isHiddenNumber
      };
    }
    
    let won = false;
    let lost = false;
    let flagsPlaced = minesweeperState.flagsPlaced;
    let cellsRevealed = minesweeperState.cellsRevealed;
    let firstClick = minesweeperState.firstClick;
    
    const cell = newGrid[minesweeperMove.row][minesweeperMove.col];
    
    if (minesweeperMove.type === 'reveal') {
      // Mines are already generated on game start
      // First click can hit a mine (classic behavior)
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
        // Use puzzleId as seed for deterministic hidden numbers in daily mode
        const puzzleId = minesweeperState.puzzleId || '';
        const isDailyMode = !puzzleId.includes('-practice-');
        const puzzleIdSeed = isDailyMode ? this.hashStringToNumber(puzzleId) : undefined;
        
        const newlyRevealed = this.revealCells(
          newGrid,
          minesweeperMove.row,
          minesweeperMove.col,
          minesweeperState.rows,
          minesweeperState.cols,
          minesweeperState.hiddenNumbersPercentage || 0,
          puzzleIdSeed
        );
        cellsRevealed = minesweeperState.cellsRevealed + newlyRevealed;
        
        console.log('[MINESWEEPER] Cell revealed:', {
          row: minesweeperMove.row,
          col: minesweeperMove.col,
          adjacentMines: clickedAdjacentMines,
          newlyRevealed,
          totalRevealed: cellsRevealed,
          firstClick,
          hiddenNumbersPercentage: minesweeperState.hiddenNumbersPercentage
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
      
      // Check flag penalty: if flagging a non-mine, lose the game
      if (minesweeperState.flagPenalty && !cell.isMine) {
        lost = true;
        console.log('[MINESWEEPER] Game lost due to incorrect flag penalty', {
          row: minesweeperMove.row,
          col: minesweeperMove.col
        });
      }
    } else if (minesweeperMove.type === 'unflag') {
      cell.state = 'hidden';
      flagsPlaced--;
    }
    
    // Update actualMineCount and totalMines if they were modified (practice mode with random)
    const finalActualMineCount = minesweeperState.actualMineCount ?? minesweeperState.totalMines;
    const finalTotalMines = minesweeperState.totalMines;
    
    const newState: MinesweeperState = {
      ...minesweeperState,
      grid: newGrid,
      totalMines: finalTotalMines,
      actualMineCount: finalActualMineCount,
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
  
  getDifficultyConfig(difficulty: Difficulty, customSettings?: Record<string, unknown>): DifficultyConfig {
    return getDifficultyConfig('minesweeper', difficulty, customSettings);
  }
  
  getInitialState(puzzle: GamePuzzle, customSettings?: Record<string, unknown>): GameState {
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
    
    // Mines are always generated on game start (not first click)
    const minesGenerated = true;
    
    // Initialize grid - ensure it's always created with correct dimensions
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
    
    // Calculate adjacent mines for each cell
    for (let i = 0; i < rows; i++) {
      for (let j = 0; j < cols; j++) {
        grid[i][j].adjacentMines = this.countAdjacentMines(grid, i, j, rows, cols);
      }
    }
    
    // Determine and reveal a small starting area for both modes
    let cellsRevealed = 0;
    let firstClick = true; // First click can hit a mine
    let gameStarted = true; // Game starts with revealed area
    
    // Determine starting area size based on mode
    const startingAreaSize = isPractice ? 3 : 2; // 3x3 for practice, 2x2 for daily
    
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
    
<<<<<<< HEAD
    // Get logical thinking settings from puzzle metadata if available (needed before starting area reveal)
    const hiddenNumbersPercentage = (puzzle.metadata?.hiddenNumbersPercentage as number) || 0;
    
    // For daily mode, determine and reveal a safe starting position
    let safeStartRow: number | null = null;
    let safeStartCol: number | null = null;
    let cellsRevealed = 0;
    let firstClick = true;
    let gameStarted = false;
    
    if (!isPractice && minesGenerated) {
      // Find a safe starting position (not a mine, preferably with adjacentMines = 0)
      // Use puzzleId as seed to deterministically select starting position
      const puzzleIdSeed = this.hashStringToNumber(puzzle.puzzleId);
      let seedValue = puzzleIdSeed;
      const seededRandom = () => {
        seedValue = (seedValue * 9301 + 49297) % 233280;
        return seedValue / 233280;
      };
      
      // First try to find a cell with 0 adjacent mines
      const zeroCells: Array<{ row: number; col: number }> = [];
=======
    let startCenterRow: number;
    let startCenterCol: number;
    
    if (zeroCells.length > 0) {
      // Pick a random zero cell deterministically
      const index = Math.floor(seededRandom() * zeroCells.length);
      startCenterRow = zeroCells[index].row;
      startCenterCol = zeroCells[index].col;
    } else {
      // If no zero cells, find any safe cell
      const safeCells: Array<{ row: number; col: number }> = [];
>>>>>>> 8fff4e087e33b6fd5d4075636c1a5c810fa248d6
      for (let i = 0; i < rows; i++) {
        for (let j = 0; j < cols; j++) {
          if (!grid[i][j].isMine) {
            safeCells.push({ row: i, col: j });
          }
        }
      }
      
      if (safeCells.length > 0) {
        const index = Math.floor(seededRandom() * safeCells.length);
        startCenterRow = safeCells[index].row;
        startCenterCol = safeCells[index].col;
      } else {
        // Fallback (shouldn't happen)
        startCenterRow = Math.floor(rows / 2);
        startCenterCol = Math.floor(cols / 2);
      }
<<<<<<< HEAD
      
      // Auto-reveal the safe starting position (use puzzleIdSeed for deterministic hidden numbers)
      if (safeStartRow !== null && safeStartCol !== null) {
        cellsRevealed = this.revealCells(grid, safeStartRow, safeStartCol, rows, cols, hiddenNumbersPercentage, puzzleIdSeed);
        firstClick = false; // Already started
        gameStarted = true;
      }
    }
    const ensureWinnable = (puzzle.metadata?.ensureWinnable as boolean) || false;
    const requireAdvancedLogic = (puzzle.metadata?.requireAdvancedLogic as boolean) || false;
    const minLogicalSteps = (puzzle.metadata?.minLogicalSteps as number) || 0;
    const noObviousMoves = (puzzle.metadata?.noObviousMoves as boolean) || false;
    const limitedFlags = (puzzle.metadata?.limitedFlags as boolean) || false;
    const maxFlags = (puzzle.metadata?.maxFlags as number) || solution.totalMines;
    const flagPenalty = (puzzle.metadata?.flagPenalty as boolean) || false;
    const sequentialReveal = (puzzle.metadata?.sequentialReveal as boolean) || false;
=======
    }
    
    // Reveal starting area (2x2 for daily, 3x3 for practice)
    const halfSize = Math.floor(startingAreaSize / 2);
    const cellsToReveal: Array<{ row: number; col: number }> = [];
    
    for (let dr = -halfSize; dr <= halfSize; dr++) {
      for (let dc = -halfSize; dc <= halfSize; dc++) {
        const r = startCenterRow + dr;
        const c = startCenterCol + dc;
        if (r >= 0 && r < rows && c >= 0 && c < cols && !grid[r][c].isMine) {
          cellsToReveal.push({ row: r, col: c });
        }
      }
    }
    
    // Get logical thinking settings from puzzle metadata if available
    // Also check customSettings as fallback (for direct calls)
    // Extract these early so they can be used in auto-reveal
    const hiddenNumbersPercentage = (puzzle.metadata?.hiddenNumbersPercentage as number) ?? (customSettings?.hiddenNumbersPercentage as number) ?? 0;
    const ensureWinnable = (puzzle.metadata?.ensureWinnable as boolean) ?? (customSettings?.ensureWinnable as boolean) ?? false;
    const requireAdvancedLogic = (puzzle.metadata?.requireAdvancedLogic as boolean) ?? (customSettings?.requireAdvancedLogic as boolean) ?? false;
    const minLogicalSteps = (puzzle.metadata?.minLogicalSteps as number) ?? (customSettings?.minLogicalSteps as number) ?? 0;
    const noObviousMoves = (puzzle.metadata?.noObviousMoves as boolean) ?? (customSettings?.noObviousMoves as boolean) ?? false;
    const limitedFlags = (puzzle.metadata?.limitedFlags as boolean) ?? (customSettings?.limitedFlags as boolean) ?? false;
    const maxFlags = (puzzle.metadata?.maxFlags as number) ?? (customSettings?.maxFlags as number) ?? solution.totalMines;
    const flagPenalty = (puzzle.metadata?.flagPenalty as boolean) ?? (customSettings?.flagPenalty as boolean) ?? false;
    const sequentialReveal = (puzzle.metadata?.sequentialReveal as boolean) ?? (customSettings?.sequentialReveal as boolean) ?? false;
    
    // Get mine count settings
    const mineCountRange = (puzzle.metadata?.mineCountRange as { min: number; max: number }) ?? undefined;
    const mineCountHidden = (puzzle.metadata?.mineCountHidden as boolean) ?? (customSettings?.mineCountHidden as boolean) ?? false;
    const actualMineCount = (puzzle.metadata?.actualMineCount as number) ?? solution.totalMines;
    
    // Reveal starting area: use revealCells on center (handles cascade), then reveal rest of area
    const centerRevealed = this.revealCells(grid, startCenterRow, startCenterCol, rows, cols, hiddenNumbersPercentage);
    cellsRevealed = centerRevealed;
    
    // Reveal remaining cells in starting area that weren't already revealed by cascade
    for (const cellPos of cellsToReveal) {
      const cell = grid[cellPos.row][cellPos.col];
      if (cell.state === 'hidden' && !cell.isMine) {
        cell.state = 'revealed';
        cellsRevealed++;
        
        // Apply hidden numbers percentage
        if (cell.adjacentMines > 0 && hiddenNumbersPercentage > 0) {
          const shouldHide = Math.random() * 100 < hiddenNumbersPercentage;
          cell.isHiddenNumber = shouldHide;
        } else {
          cell.isHiddenNumber = false;
        }
      }
    }
    
    console.log(`[MINESWEEPER] Starting area revealed: ${cellsRevealed} cells (${startingAreaSize}x${startingAreaSize} area, mode: ${isPractice ? 'practice' : 'daily'})`);
    
    // Log settings for debugging
    console.log('[MINESWEEPER] Initial state settings:', {
      fromMetadata: {
        hiddenNumbersPercentage: puzzle.metadata?.hiddenNumbersPercentage,
        ensureWinnable: puzzle.metadata?.ensureWinnable,
        sequentialReveal: puzzle.metadata?.sequentialReveal,
      },
      fromCustomSettings: {
        hiddenNumbersPercentage: customSettings?.hiddenNumbersPercentage,
        ensureWinnable: customSettings?.ensureWinnable,
        sequentialReveal: customSettings?.sequentialReveal,
      },
      final: {
        hiddenNumbersPercentage,
        ensureWinnable,
        sequentialReveal,
      },
    });
>>>>>>> 8fff4e087e33b6fd5d4075636c1a5c810fa248d6
    
    const state: MinesweeperState = {
      grid,
      rows,
      cols,
      totalMines: actualMineCount, // Use actual mine count (may differ from solution.totalMines if random)
      flagsPlaced: 0,
      cellsRevealed,
      gameStarted,
      firstClick,
      puzzleId: puzzle.puzzleId, // Store puzzleId for practice mode seed generation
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
    
    console.log(`[MINESWEEPER] Initial state created: ${rows}x${cols} grid, ${totalMines} mines, practice=${isPractice}, grid cells=${rows * cols}, hiddenNumbers=${hiddenNumbersPercentage}%`);
    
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
   * Get all adjacent positions for a given cell (excluding the cell itself).
   * Used to exclude adjacent cells from mine placement to ensure first click shows a number.
   */
  private getAdjacentPositions(row: number, col: number, rows: number, cols: number): Array<{ row: number; col: number }> {
    const positions: Array<{ row: number; col: number }> = [];
    const rowStart = Math.max(0, row - 1);
    const rowEnd = Math.min(rows - 1, row + 1);
    const colStart = Math.max(0, col - 1);
    const colEnd = Math.min(cols - 1, col + 1);
    
    for (let i = rowStart; i <= rowEnd; i++) {
      for (let j = colStart; j <= colEnd; j++) {
        // Exclude the center cell itself (we'll add it separately)
        if (i !== row || j !== col) {
          positions.push({ row: i, col: j });
        }
      }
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
   * Applies hidden numbers percentage to randomly hide some number tiles.
   * @param seed - Optional seed for deterministic random (for daily mode). If not provided, uses Math.random()
   */
  private revealCells(grid: MinesweeperCell[][], row: number, col: number, rows: number, cols: number, hiddenNumbersPercentage: number = 0, seed?: number): number {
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
      
      // Apply hidden numbers: randomly mark number cells (adjacentMines > 0) as hidden based on percentage
      if (cell.adjacentMines > 0 && hiddenNumbersPercentage > 0) {
        let shouldHide: boolean;
        if (seed !== undefined) {
          // Deterministic random for daily mode
          // Use cell position and seed to generate deterministic random value
          const cellSeed = this.hashStringToNumber(`${seed}-${r}-${c}`);
          let seedValue = cellSeed;
          const seededRandom = () => {
            seedValue = (seedValue * 9301 + 49297) % 233280;
            return seedValue / 233280;
          };
          shouldHide = seededRandom() * 100 < hiddenNumbersPercentage;
        } else {
          // Non-deterministic random for practice mode
          shouldHide = Math.random() * 100 < hiddenNumbersPercentage;
        }
        cell.isHiddenNumber = shouldHide;
      } else {
        cell.isHiddenNumber = false;
      }
      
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
   * Check if a puzzle is winnable using only logical deduction (no guessing required).
   * Uses constraint satisfaction to verify solvability.
   */
  private isPuzzleWinnable(
    grid: MinesweeperCell[][],
    rows: number,
    cols: number,
    totalMines: number
  ): { winnable: boolean; logicalSteps: number } {
    // Create a working copy of the grid state
    const workingGrid: Array<Array<{ isMine: boolean; state: 'hidden' | 'revealed' | 'flagged'; adjacentMines: number }>> = [];
    for (let i = 0; i < rows; i++) {
      workingGrid[i] = [];
      for (let j = 0; j < cols; j++) {
        workingGrid[i][j] = {
          isMine: grid[i][j].isMine,
          state: grid[i][j].state,
          adjacentMines: grid[i][j].adjacentMines
        };
      }
    }
    
    let logicalSteps = 0;
    let progressMade = true;
    const maxIterations = rows * cols * 10; // Prevent infinite loops
    let iterations = 0;
    
    while (progressMade && iterations < maxIterations) {
      progressMade = false;
      iterations++;
      
      // Apply basic logical rules
      for (let i = 0; i < rows; i++) {
        for (let j = 0; j < cols; j++) {
          const cell = workingGrid[i][j];
          
          // Only process revealed number cells
          if (cell.state !== 'revealed' || cell.adjacentMines === 0) continue;
          
          const adjacentCells = this.getAdjacentPositions(i, j, rows, cols);
          const flaggedCount = adjacentCells.filter(pos => 
            workingGrid[pos.row][pos.col].state === 'flagged'
          ).length;
          
          const hiddenCount = adjacentCells.filter(pos => 
            workingGrid[pos.row][pos.col].state === 'hidden'
          ).length;
          
          // Rule 1: If number N has N flagged mines, all other adjacent cells are safe
          if (flaggedCount === cell.adjacentMines && hiddenCount > 0) {
            for (const pos of adjacentCells) {
              if (workingGrid[pos.row][pos.col].state === 'hidden') {
                workingGrid[pos.row][pos.col].state = 'revealed';
                progressMade = true;
                logicalSteps++;
              }
            }
          }
          
          // Rule 2: If number N has N hidden cells, all those cells must be mines
          if (hiddenCount === cell.adjacentMines && hiddenCount > 0) {
            for (const pos of adjacentCells) {
              if (workingGrid[pos.row][pos.col].state === 'hidden') {
                workingGrid[pos.row][pos.col].state = 'flagged';
                progressMade = true;
                logicalSteps++;
              }
            }
          }
        }
      }
    }
    
    // Check if all non-mine cells can be revealed
    let allRevealed = true;
    for (let i = 0; i < rows; i++) {
      for (let j = 0; j < cols; j++) {
        if (!workingGrid[i][j].isMine && workingGrid[i][j].state !== 'revealed') {
          allRevealed = false;
          break;
        }
      }
      if (!allRevealed) break;
    }
    
    return { winnable: allRevealed, logicalSteps };
  }
  
  /**
   * Check if a puzzle requires advanced logical patterns (1-2-1, corner patterns, etc.).
   */
  private requiresAdvancedLogic(
    grid: MinesweeperCell[][],
    rows: number,
    cols: number
  ): boolean {
    // Check for 1-2-1 pattern
    for (let i = 0; i < rows; i++) {
      for (let j = 0; j < cols; j++) {
        const cell = grid[i][j];
        if (cell.state !== 'revealed' || cell.adjacentMines !== 2) continue;
        
        // Check if this 2 is part of a 1-2-1 pattern
        const adjacent = this.getAdjacentPositions(i, j, rows, cols);
        const ones = adjacent.filter(pos => {
          const adjCell = grid[pos.row][pos.col];
          return adjCell.state === 'revealed' && adjCell.adjacentMines === 1;
        });
        
        if (ones.length >= 2) {
          return true; // Found 1-2-1 pattern
        }
      }
    }
    
    // Check for corner patterns
    for (let i = 0; i < rows; i++) {
      for (let j = 0; j < cols; j++) {
        const cell = grid[i][j];
        if (cell.state !== 'revealed' || cell.adjacentMines === 0) continue;
        
        // Check if this is a corner cell with specific patterns
        const isCorner = (i === 0 || i === rows - 1) && (j === 0 || j === cols - 1);
        if (isCorner && cell.adjacentMines > 0) {
          // Corner cells with numbers often require advanced logic
          return true;
        }
      }
    }
    
    return false;
  }
  
  /**
   * Check if puzzle has obvious moves (immediately solvable cells).
   */
  private hasObviousMoves(
    grid: MinesweeperCell[][],
    rows: number,
    cols: number
  ): boolean {
    for (let i = 0; i < rows; i++) {
      for (let j = 0; j < cols; j++) {
        const cell = grid[i][j];
        if (cell.state !== 'revealed' || cell.adjacentMines === 0) continue;
        
        const adjacent = this.getAdjacentPositions(i, j, rows, cols);
        const hiddenCount = adjacent.filter(pos => 
          grid[pos.row][pos.col].state === 'hidden'
        ).length;
        
        const flaggedCount = adjacent.filter(pos => 
          grid[pos.row][pos.col].state === 'flagged'
        ).length;
        
        // Obvious move: number equals hidden cells (all must be mines)
        if (cell.adjacentMines === hiddenCount && hiddenCount > 0) {
          return true;
        }
        
        // Obvious move: number equals flagged count (all others are safe)
        if (cell.adjacentMines === flaggedCount && hiddenCount > 0) {
          return true;
        }
      }
    }
    
    return false;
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
