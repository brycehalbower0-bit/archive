import type { Difficulty } from "@shared/schema";
import type { DifficultyConfig } from "./game.interface";

/**
 * Difficulty configuration system.
 * Maps uniform difficulty levels (easy, medium, hard, expert) to game-specific parameters.
 */

/**
 * Base difficulty configuration that all games can use.
 */
export const BASE_DIFFICULTY_LEVELS: Record<Difficulty, { level: number; label: string }> = {
  easy: { level: 1, label: 'Easy' },
  medium: { level: 2, label: 'Medium' },
  hard: { level: 3, label: 'Hard' },
  expert: { level: 4, label: 'Expert' },
};

/**
 * Wordle difficulty configuration.
 */
export function getWordleDifficultyConfig(difficulty: Difficulty): DifficultyConfig {
  const configs: Record<Difficulty, DifficultyConfig> = {
    easy: {
      difficulty: 'easy',
      params: {
        wordLength: 5,
        maxAttempts: 8,
        allowHints: true,
      },
    },
    medium: {
      difficulty: 'medium',
      params: {
        wordLength: 5,
        maxAttempts: 6,
        allowHints: false,
      },
    },
    hard: {
      difficulty: 'hard',
      params: {
        wordLength: 6,
        maxAttempts: 6,
        allowHints: false,
      },
    },
    expert: {
      difficulty: 'expert',
      params: {
        wordLength: 7,
        maxAttempts: 6,
        allowHints: false,
      },
    },
  };
  
  return configs[difficulty];
}

/**
 * Crossword difficulty configuration.
 */
export function getCrosswordDifficultyConfig(difficulty: Difficulty): DifficultyConfig {
  const configs: Record<Difficulty, DifficultyConfig> = {
    easy: {
      difficulty: 'easy',
      params: {
        gridSize: 7,
        wordCount: 10,
        clueComplexity: 'simple',
      },
    },
    medium: {
      difficulty: 'medium',
      params: {
        gridSize: 10,
        wordCount: 15,
        clueComplexity: 'moderate',
      },
    },
    hard: {
      difficulty: 'hard',
      params: {
        gridSize: 13,
        wordCount: 25,
        clueComplexity: 'complex',
      },
    },
    expert: {
      difficulty: 'expert',
      params: {
        gridSize: 15,
        wordCount: 35,
        clueComplexity: 'expert',
      },
    },
  };
  
  return configs[difficulty];
}

/**
 * Word Search difficulty configuration.
 */
export function getWordSearchDifficultyConfig(difficulty: Difficulty): DifficultyConfig {
  const configs: Record<Difficulty, DifficultyConfig> = {
    easy: {
      difficulty: 'easy',
      params: {
        gridSize: 10,
        wordCount: 10,
        minWordLength: 4,
        maxWordLength: 6,
        allowDiagonal: false,
      },
    },
    medium: {
      difficulty: 'medium',
      params: {
        gridSize: 12,
        wordCount: 15,
        minWordLength: 5,
        maxWordLength: 7,
        allowDiagonal: true,
      },
    },
    hard: {
      difficulty: 'hard',
      params: {
        gridSize: 15,
        wordCount: 20,
        minWordLength: 6,
        maxWordLength: 8,
        allowDiagonal: true,
      },
    },
    expert: {
      difficulty: 'expert',
      params: {
        gridSize: 20,
        wordCount: 30,
        minWordLength: 7,
        maxWordLength: 10,
        allowDiagonal: true,
      },
    },
  };
  
  return configs[difficulty];
}

/**
 * Sudoku difficulty configuration.
 */
export function getSudokuDifficultyConfig(difficulty: Difficulty): DifficultyConfig {
  const configs: Record<Difficulty, DifficultyConfig> = {
    easy: {
      difficulty: 'easy',
      params: {
        gridSize: 9,
        givenNumbers: 36, // More given numbers = easier
        techniquesRequired: ['basic'], // Only basic techniques needed
      },
    },
    medium: {
      difficulty: 'medium',
      params: {
        gridSize: 9,
        givenNumbers: 30,
        techniquesRequired: ['basic', 'naked_pairs'],
      },
    },
    hard: {
      difficulty: 'hard',
      params: {
        gridSize: 9,
        givenNumbers: 24,
        techniquesRequired: ['basic', 'naked_pairs', 'hidden_pairs', 'pointing_pairs'],
      },
    },
    expert: {
      difficulty: 'expert',
      params: {
        gridSize: 9,
        givenNumbers: 17, // Minimum for valid Sudoku
        techniquesRequired: ['all'], // All techniques required
      },
    },
  };
  
  return configs[difficulty];
}

/**
 * Math Puzzle difficulty configuration.
 */
export function getMathPuzzleDifficultyConfig(difficulty: Difficulty): DifficultyConfig {
  const configs: Record<Difficulty, DifficultyConfig> = {
    easy: {
      difficulty: 'easy',
      params: {
        operations: ['+', '-'],
        numberRange: { min: 1, max: 20 },
        equationCount: 3,
        allowDecimals: false,
      },
    },
    medium: {
      difficulty: 'medium',
      params: {
        operations: ['+', '-', '*'],
        numberRange: { min: 1, max: 50 },
        equationCount: 4,
        allowDecimals: false,
      },
    },
    hard: {
      difficulty: 'hard',
      params: {
        operations: ['+', '-', '*', '/'],
        numberRange: { min: 1, max: 100 },
        equationCount: 5,
        allowDecimals: true,
      },
    },
    expert: {
      difficulty: 'expert',
      params: {
        operations: ['+', '-', '*', '/', '^'], // Include exponentiation
        numberRange: { min: 1, max: 200 },
        equationCount: 6,
        allowDecimals: true,
      },
    },
  };
  
  return configs[difficulty];
}

/**
 * Memory Game difficulty configuration.
 */
export function getMemoryGameDifficultyConfig(difficulty: Difficulty): DifficultyConfig {
  const configs: Record<Difficulty, DifficultyConfig> = {
    easy: {
      difficulty: 'easy',
      params: {
        sequenceLength: 4,
        displayTime: 2000, // milliseconds
        patternComplexity: 'simple', // numbers only
        colors: 4,
      },
    },
    medium: {
      difficulty: 'medium',
      params: {
        sequenceLength: 6,
        displayTime: 1500,
        patternComplexity: 'moderate', // numbers and colors
        colors: 6,
      },
    },
    hard: {
      difficulty: 'hard',
      params: {
        sequenceLength: 8,
        displayTime: 1000,
        patternComplexity: 'complex', // numbers, colors, and shapes
        colors: 8,
      },
    },
    expert: {
      difficulty: 'expert',
      params: {
        sequenceLength: 12,
        displayTime: 500,
        patternComplexity: 'expert', // numbers, colors, shapes, and positions
        colors: 10,
      },
    },
  };
  
  return configs[difficulty];
}

/**
 * Minesweeper preset type for extended difficulty levels.
 */
export type MinesweeperPreset = 'beginner' | 'intermediate' | 'advanced' | 'master' | 'custom';

/**
 * Minesweeper preset configuration interface.
 */
export interface MinesweeperPresetConfig {
  rows: number;
  cols: number;
  totalMines: number | { min: number; max: number; random: true };
  mineCountHidden: boolean;
  // Logical thinking settings
  hiddenNumbersPercentage: number;
  ensureWinnable: boolean;
  requireAdvancedLogic: boolean;
  minLogicalSteps: number;
  noObviousMoves: boolean;
  limitedFlags: boolean;
  maxFlags: number;
  flagPenalty: boolean;
  sequentialReveal: boolean;
}

/**
 * Get minesweeper preset configuration.
 * Presets bundle grid settings with logical thinking configurations.
 */
export function getMinesweeperPresetConfig(preset: MinesweeperPreset): MinesweeperPresetConfig | null {
  const presets: Record<MinesweeperPreset, MinesweeperPresetConfig> = {
    beginner: {
      rows: 9,
      cols: 9,
      totalMines: 10,
      mineCountHidden: false,
      hiddenNumbersPercentage: 0,
      ensureWinnable: false,
      requireAdvancedLogic: false,
      minLogicalSteps: 0,
      noObviousMoves: false,
      limitedFlags: false,
      maxFlags: 10,
      flagPenalty: false,
      sequentialReveal: false,
    },
    intermediate: {
      rows: 16,
      cols: 16,
      totalMines: 40,
      mineCountHidden: false,
      hiddenNumbersPercentage: 10,
      ensureWinnable: true,
      requireAdvancedLogic: false,
      minLogicalSteps: 5,
      noObviousMoves: false,
      limitedFlags: false,
      maxFlags: 40,
      flagPenalty: false,
      sequentialReveal: false,
    },
    advanced: {
      rows: 16,
      cols: 30,
      totalMines: 99,
      mineCountHidden: false,
      hiddenNumbersPercentage: 25,
      ensureWinnable: true,
      requireAdvancedLogic: true,
      minLogicalSteps: 15,
      noObviousMoves: true,
      limitedFlags: true,
      maxFlags: 80,
      flagPenalty: false,
      sequentialReveal: false,
    },
    master: {
      rows: 20,
      cols: 30,
      totalMines: { min: 140, max: 160, random: true },
      mineCountHidden: true,
      hiddenNumbersPercentage: 50,
      ensureWinnable: true,
      requireAdvancedLogic: true,
      minLogicalSteps: 30,
      noObviousMoves: true,
      limitedFlags: true,
      maxFlags: 100,
      flagPenalty: true,
      sequentialReveal: true,
    },
    custom: {
      // Default values for custom preset - user will override
      rows: 9,
      cols: 9,
      totalMines: 10,
      mineCountHidden: false,
      hiddenNumbersPercentage: 0,
      ensureWinnable: false,
      requireAdvancedLogic: false,
      minLogicalSteps: 0,
      noObviousMoves: false,
      limitedFlags: false,
      maxFlags: 10,
      flagPenalty: false,
      sequentialReveal: false,
    },
  };
  
  return presets[preset] || null;
}

/**
 * Minesweeper difficulty configuration.
 * Supports both classic difficulty levels and extended presets via customSettings.
 */
export function getMinesweeperDifficultyConfig(difficulty: Difficulty, customSettings?: Record<string, unknown>): DifficultyConfig {
  // Check if a preset is specified in customSettings
  const preset = customSettings?.preset as MinesweeperPreset | undefined;
  
  if (preset && preset !== 'custom') {
    const presetConfig = getMinesweeperPresetConfig(preset);
    if (presetConfig) {
      // Map preset to a base difficulty for compatibility
      const baseDifficulty = preset === 'beginner' ? 'easy' 
        : preset === 'intermediate' ? 'medium'
        : preset === 'advanced' ? 'hard'
        : 'expert';
      
      return {
        difficulty: baseDifficulty,
        params: {
          rows: presetConfig.rows,
          cols: presetConfig.cols,
          totalMines: presetConfig.totalMines,
          mineCountHidden: presetConfig.mineCountHidden,
          hiddenNumbersPercentage: presetConfig.hiddenNumbersPercentage,
          ensureWinnable: presetConfig.ensureWinnable,
          requireAdvancedLogic: presetConfig.requireAdvancedLogic,
          minLogicalSteps: presetConfig.minLogicalSteps,
          noObviousMoves: presetConfig.noObviousMoves,
          limitedFlags: presetConfig.limitedFlags,
          maxFlags: presetConfig.maxFlags,
          flagPenalty: presetConfig.flagPenalty,
          sequentialReveal: presetConfig.sequentialReveal,
        },
      };
    }
  }
  
  // Handle custom preset - merge user settings with defaults
  if (preset === 'custom') {
    const customConfig = getMinesweeperPresetConfig('custom');
    if (!customConfig) {
      throw new Error('Custom preset configuration not found');
    }
    const baseDifficulty = (customSettings?.difficulty as Difficulty) || difficulty;
    
    return {
      difficulty: baseDifficulty,
      params: {
        rows: (customSettings?.rows as number) ?? customConfig.rows,
        cols: (customSettings?.cols as number) ?? customConfig.cols,
        totalMines: (customSettings?.totalMines as number | { min: number; max: number; random: true }) ?? customConfig.totalMines,
        mineCountHidden: (customSettings?.mineCountHidden as boolean) ?? customConfig.mineCountHidden,
        hiddenNumbersPercentage: (customSettings?.hiddenNumbersPercentage as number) ?? customConfig.hiddenNumbersPercentage,
        ensureWinnable: (customSettings?.ensureWinnable as boolean) ?? customConfig.ensureWinnable,
        requireAdvancedLogic: (customSettings?.requireAdvancedLogic as boolean) ?? customConfig.requireAdvancedLogic,
        minLogicalSteps: (customSettings?.minLogicalSteps as number) ?? customConfig.minLogicalSteps,
        noObviousMoves: (customSettings?.noObviousMoves as boolean) ?? customConfig.noObviousMoves,
        limitedFlags: (customSettings?.limitedFlags as boolean) ?? customConfig.limitedFlags,
        maxFlags: (customSettings?.maxFlags as number) ?? customConfig.maxFlags,
        flagPenalty: (customSettings?.flagPenalty as boolean) ?? customConfig.flagPenalty,
        sequentialReveal: (customSettings?.sequentialReveal as boolean) ?? customConfig.sequentialReveal,
      },
    };
  }
  
  // Classic difficulty levels (backward compatible)
  const configs: Record<Difficulty, DifficultyConfig> = {
    easy: {
      difficulty: 'easy',
      params: {
        rows: 9,
        cols: 9,
        totalMines: 10, // Classic beginner
      },
    },
    medium: {
      difficulty: 'medium',
      params: {
        rows: 16,
        cols: 16,
        totalMines: 40, // Classic intermediate
      },
    },
    hard: {
      difficulty: 'hard',
      params: {
        rows: 16,
        cols: 30,
        totalMines: 99, // Classic expert
      },
    },
    expert: {
      difficulty: 'expert',
      params: {
        rows: 20,
        cols: 30,
        totalMines: 150, // Extra challenging
      },
    },
  };
  
  return configs[difficulty];
}

/**
 * Get difficulty configuration for a specific game type.
 * 
 * @param gameType - Type of game
 * @param difficulty - Difficulty level
 * @param customSettings - Optional custom settings (used for minesweeper presets)
 * @returns Difficulty configuration
 */
export function getDifficultyConfig(gameType: string, difficulty: Difficulty, customSettings?: Record<string, unknown>): DifficultyConfig {
  switch (gameType) {
    case 'wordle':
      return getWordleDifficultyConfig(difficulty);
    case 'crossword':
      return getCrosswordDifficultyConfig(difficulty);
    case 'wordsearch':
      return getWordSearchDifficultyConfig(difficulty);
    case 'sudoku':
      return getSudokuDifficultyConfig(difficulty);
    case 'mathpuzzle':
      return getMathPuzzleDifficultyConfig(difficulty);
    case 'memorygame':
      return getMemoryGameDifficultyConfig(difficulty);
    case 'minesweeper':
      return getMinesweeperDifficultyConfig(difficulty, customSettings);
    default:
      // Default to easy if game type not recognized
      return {
        difficulty: 'easy',
        params: {},
      };
  }
}

/**
 * Get the next difficulty level based on performance in a gauntlet.
 * Used for daily gauntlet progression.
 * 
 * @param currentDifficulty - Current difficulty
 * @param gamesWon - Number of games won in sequence (0-3)
 * @returns Next difficulty level
 */
export function getNextGauntletDifficulty(
  currentDifficulty: Difficulty,
  gamesWon: number
): Difficulty {
  // If all games won so far, increase difficulty
  if (gamesWon === 3) {
    switch (currentDifficulty) {
      case 'easy':
        return 'medium';
      case 'medium':
        return 'hard';
      case 'hard':
        return 'expert';
      case 'expert':
        return 'expert'; // Stay at expert
    }
  }
  
  // If some games won, maintain difficulty
  if (gamesWon >= 2) {
    return currentDifficulty;
  }
  
  // If few games won, decrease difficulty
  if (gamesWon === 1) {
    switch (currentDifficulty) {
      case 'expert':
        return 'hard';
      case 'hard':
        return 'medium';
      case 'medium':
        return 'easy';
      case 'easy':
        return 'easy'; // Stay at easy
    }
  }
  
  // If no games won, go to easy
  return 'easy';
}
