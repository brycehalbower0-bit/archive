import type { GameType, Difficulty } from "@shared/schema";
import type { IGame, GameState, GamePuzzle, MoveValidationResult, MoveResult, DifficultyConfig } from "../game.interface";
import { getDifficultyConfig } from "../difficulty";
import { getDeterministicWordList } from "../word-api";
import type { CrosswordState, CrosswordMove } from "./crossword.types";

/**
 * Simplified Crossword game implementation.
 * Players fill in words based on clues.
 */
export class CrosswordGame implements IGame {
  gameType: GameType = 'crossword';
  name = 'Crossword';
  description = 'Fill in the crossword puzzle using the clues! Complete all words to win.';
  
  async generatePuzzle(puzzleId: string, difficulty: Difficulty): Promise<GamePuzzle> {
    const config = this.getDifficultyConfig(difficulty);
    const gridSize = config.params.gridSize as number || 7;
    const wordCount = config.params.wordCount as number || 10;
    
    // Generate simplified crossword (7x7 grid with a few words)
    const grid: (string | null)[][] = [];
    for (let i = 0; i < gridSize; i++) {
      grid.push(new Array(gridSize).fill(null));
    }
    
    // Use deterministic word selection for daily puzzles
    const words = await getDeterministicWordList(5, wordCount, puzzleId);
    const clues: {
      across: Array<{ number: number; clue: string; answer: string; positions: Array<{ row: number; col: number }> }>;
      down: Array<{ number: number; clue: string; answer: string; positions: Array<{ row: number; col: number }> }>;
    } = {
      across: [],
      down: [],
    };
    
    // Generate seed from puzzleId for deterministic grid placement
    const seed = puzzleId.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
    let seedValue = seed;
    const seededRandom = () => {
      seedValue = (seedValue * 9301 + 49297) % 233280;
      return seedValue / 233280;
    };
    
    // Place a few simple words deterministically
    // For daily puzzles, ensure consistent placement
    if (words.length > 0) {
      const firstWord = words[0].toUpperCase();
      // Ensure word fits in grid
      if (firstWord.length <= gridSize) {
        const startRow = Math.floor(seededRandom() * Math.max(1, gridSize - firstWord.length + 1));
        const startCol = Math.floor(seededRandom() * Math.max(1, gridSize - firstWord.length + 1));
        
        for (let i = 0; i < firstWord.length && (startCol + i) < gridSize; i++) {
          grid[startRow][startCol + i] = firstWord[i];
        }
        clues.across.push({
          number: 1,
          clue: `A ${firstWord.length}-letter word`,
          answer: firstWord,
          positions: Array.from({ length: firstWord.length }, (_, i) => ({ row: startRow, col: startCol + i })),
        });
      }
    }
    
    // Place second word vertically (try to intersect with first)
    if (words.length > 1 && clues.across.length > 0) {
      const secondWord = words[1].toUpperCase();
      if (secondWord.length <= gridSize) {
        const firstClue = clues.across[0];
        // Try to intersect at first word's first letter
        const intersectRow = firstClue.positions[0].row;
        const intersectCol = firstClue.positions[0].col;
        
        // Place vertically starting from or before the intersection
        const startRow = Math.max(0, intersectRow - Math.floor(seededRandom() * Math.min(secondWord.length - 1, intersectRow + 1)));
        const endRow = startRow + secondWord.length;
        
        if (endRow <= gridSize) {
          for (let i = 0; i < secondWord.length; i++) {
            const row = startRow + i;
            if (row === intersectRow && intersectCol < gridSize) {
              // Intersection - letter should match
              if (grid[row][intersectCol] === secondWord[i]) {
                grid[row][intersectCol] = secondWord[i]; // Keep existing
              } else {
                // If letters don't match, place word starting from intersection
                grid[row][intersectCol] = secondWord[i];
              }
            } else if (row < gridSize && intersectCol < gridSize) {
              grid[row][intersectCol] = secondWord[i];
            }
          }
          clues.down.push({
            number: 2,
            clue: `A ${secondWord.length}-letter word`,
            answer: secondWord,
            positions: Array.from({ length: secondWord.length }, (_, i) => ({ row: startRow + i, col: intersectCol })),
          });
        }
      }
    } else if (words.length > 1) {
      // If no first word was placed, place second word vertically
      const secondWord = words[1].toUpperCase();
      if (secondWord.length <= gridSize) {
        const startRow = Math.floor(seededRandom() * Math.max(1, gridSize - secondWord.length + 1));
        const startCol = Math.floor(seededRandom() * gridSize);
        
        for (let i = 0; i < secondWord.length && (startRow + i) < gridSize; i++) {
          grid[startRow + i][startCol] = secondWord[i];
        }
        clues.down.push({
          number: 1,
          clue: `A ${secondWord.length}-letter word`,
          answer: secondWord,
          positions: Array.from({ length: secondWord.length }, (_, i) => ({ row: startRow + i, col: startCol })),
        });
      }
    }
    
    // Fill remaining cells with deterministic random letters
    for (let i = 0; i < gridSize; i++) {
      for (let j = 0; j < gridSize; j++) {
        if (grid[i][j] === null) {
          grid[i][j] = String.fromCharCode(65 + Math.floor(seededRandom() * 26));
        }
      }
    }
    
    return {
      puzzleId,
      solution: { grid, clues },
      difficulty,
      config: config.params,
      metadata: {
        gridSize,
        wordCount: clues.across.length + clues.down.length, // Actual placed word count
      },
    };
  }
  
  /**
   * Helper to convert userAnswers to Map (handles JSON deserialization)
   */
  private getUserAnswersMap(userAnswers: Map<string, string> | Record<string, string> | undefined): Map<string, string> {
    if (userAnswers instanceof Map) {
      return new Map(userAnswers);
    }
    if (userAnswers && typeof userAnswers === 'object') {
      return new Map(Object.entries(userAnswers));
    }
    return new Map();
  }

  async validateMove(state: GameState, move: unknown): Promise<MoveValidationResult> {
    const crosswordState = state as unknown as CrosswordState;
    const crosswordMove = move as CrosswordMove;
    
    if (!crosswordMove || typeof crosswordMove.type !== 'string') {
      return { valid: false, error: 'Invalid move: must provide a move type' };
    }
    
    if (crosswordMove.type === 'fill' && crosswordMove.clueId && !crosswordMove.answer) {
      return { valid: false, error: 'Invalid move: must provide answer for fill' };
    }
    
    return { valid: true };
  }
  
  processMove(state: GameState, move: unknown): MoveResult {
    const crosswordState = state as unknown as CrosswordState;
    const crosswordMove = move as CrosswordMove;
    
    let newState = { ...crosswordState };
    const newAnswers = this.getUserAnswersMap(crosswordState.userAnswers);
    
    // Helper function to generate consistent clue ID
    const getClueId = (clue: { number: number; positions: Array<{ row: number; col: number }> }): string => {
      return `${clue.number}-${clue.positions[0].row}-${clue.positions[0].col}`;
    };
    
    if (crosswordMove.type === 'fill' && crosswordMove.answer) {
      // Try to find the clue by clueId if provided, otherwise use the first unanswered clue
      let clueId: string;
      
      if (crosswordMove.clueId) {
        clueId = crosswordMove.clueId;
      } else {
        // Find clue by matching answer format or use first unanswered
        const allClues = [...crosswordState.clues.across, ...crosswordState.clues.down];
        const matchingClue = allClues.find(clue => {
          const id = getClueId(clue);
          const existingAnswer = newAnswers.get(id);
          return !existingAnswer || existingAnswer !== clue.answer;
        });
        
        if (matchingClue) {
          clueId = getClueId(matchingClue);
        } else {
          // Fallback: use first clue if none found
          const firstClue = [...crosswordState.clues.across, ...crosswordState.clues.down][0];
          clueId = firstClue ? getClueId(firstClue) : '';
        }
      }
      
      if (clueId) {
        newAnswers.set(clueId, crosswordMove.answer.toUpperCase().trim());
      }
    } else if (crosswordMove.type === 'clear' && crosswordMove.clueId) {
      newAnswers.delete(crosswordMove.clueId);
    }
    
    newState.userAnswers = newAnswers;
    
    // Check if all clues are answered correctly
    const allClues = [...crosswordState.clues.across, ...crosswordState.clues.down];
    const allCorrect = allClues.every(clue => {
      const clueId = getClueId(clue);
      const userAnswer = newAnswers.get(clueId);
      return userAnswer === clue.answer;
    });
    
    return {
      newState: newState as unknown as GameState,
      feedback: { correctClues: allClues.filter(clue => {
        const clueId = getClueId(clue);
        const userAnswer = newAnswers.get(clueId);
        return userAnswer === clue.answer;
      }).length },
      won: allCorrect,
      lost: false,
    };
  }
  
  checkWin(state: GameState): boolean {
    const crosswordState = state as unknown as CrosswordState;
    const allClues = [...crosswordState.clues.across, ...crosswordState.clues.down];
    
    // Helper function to generate consistent clue ID
    const getClueId = (clue: { number: number; positions: Array<{ row: number; col: number }> }): string => {
      return `${clue.number}-${clue.positions[0].row}-${clue.positions[0].col}`;
    };
    
    const userAnswers = this.getUserAnswersMap(crosswordState.userAnswers);
    
    return allClues.every(clue => {
      const clueId = getClueId(clue);
      const userAnswer = userAnswers.get(clueId);
      return userAnswer === clue.answer;
    });
  }
  
  checkLoss(state: GameState): boolean {
    return false; // Crossword doesn't have a loss condition
  }
  
  getHint(state: GameState): unknown | null {
    const crosswordState = state as unknown as CrosswordState;
    const allClues = [...crosswordState.clues.across, ...crosswordState.clues.down];
    
    // Helper function to generate consistent clue ID
    const getClueId = (clue: { number: number; positions: Array<{ row: number; col: number }> }): string => {
      return `${clue.number}-${clue.positions[0].row}-${clue.positions[0].col}`;
    };
    
    const userAnswers = this.getUserAnswersMap(crosswordState.userAnswers);
    
    const unansweredClue = allClues.find(clue => {
      const clueId = getClueId(clue);
      const userAnswer = userAnswers.get(clueId);
      return !userAnswer || userAnswer !== clue.answer;
    });
    
    if (!unansweredClue) {
      return null;
    }
    
    return {
      hint: `The answer to clue ${unansweredClue.number} starts with: ${unansweredClue.answer[0]}`,
    };
  }
  
  getDifficultyConfig(difficulty: Difficulty): DifficultyConfig {
    return getDifficultyConfig('crossword', difficulty);
  }
  
  getInitialState(puzzle: GamePuzzle): GameState {
    const solution = puzzle.solution as { grid: (string | null)[][]; clues: any };
    const metadata = puzzle.metadata || {};
    
    const state: CrosswordState = {
      grid: solution.grid,
      clues: solution.clues,
      userAnswers: new Map(),
      gridSize: metadata.gridSize as number || 7,
    };
    
    return state as unknown as GameState;
  }
}

export const crosswordGame = new CrosswordGame();
