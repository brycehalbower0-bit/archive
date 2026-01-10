import type { GameType, Difficulty } from "@shared/schema";
import type { IGame, GameState, GamePuzzle, MoveValidationResult, MoveResult, DifficultyConfig } from "../game.interface";
import { getDifficultyConfig } from "../difficulty";
import { getWordList } from "../word-api";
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
    
    // Place a few simple words
    const words = await getWordList(5, wordCount);
    const clues = {
      across: [],
      down: [],
    };
    
    // Place first word horizontally
    if (words.length > 0) {
      const firstWord = words[0].toUpperCase();
      for (let i = 0; i < firstWord.length && i < gridSize; i++) {
        grid[2][i] = firstWord[i];
      }
      clues.across.push({
        number: 1,
        clue: `A ${firstWord.length}-letter word`,
        answer: firstWord,
        positions: Array.from({ length: firstWord.length }, (_, i) => ({ row: 2, col: i })),
      });
    }
    
    // Place second word vertically
    if (words.length > 1) {
      const secondWord = words[1].toUpperCase();
      for (let i = 0; i < secondWord.length && i < gridSize; i++) {
        if (i === 0 && grid[2][0]) {
          // Intersection
          grid[2 + i][0] = grid[2][0];
        } else {
          grid[2 + i][0] = secondWord[i];
        }
      }
      clues.down.push({
        number: 2,
        clue: `A ${secondWord.length}-letter word`,
        answer: secondWord,
        positions: Array.from({ length: secondWord.length }, (_, i) => ({ row: 2 + i, col: 0 })),
      });
    }
    
    // Fill remaining cells with random letters for visual purposes
    for (let i = 0; i < gridSize; i++) {
      for (let j = 0; j < gridSize; j++) {
        if (grid[i][j] === null) {
          grid[i][j] = String.fromCharCode(65 + Math.floor(Math.random() * 26));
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
        wordCount,
      },
    };
  }
  
  async validateMove(state: GameState, move: unknown): Promise<MoveValidationResult> {
    const crosswordState = state as CrosswordState;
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
    const crosswordState = state as CrosswordState;
    const crosswordMove = move as CrosswordMove;
    
    let newState = { ...crosswordState };
    const newAnswers = new Map(crosswordState.userAnswers);
    
    if (crosswordMove.type === 'fill' && crosswordMove.clueId && crosswordMove.answer) {
      newAnswers.set(crosswordMove.clueId, crosswordMove.answer.toUpperCase());
    } else if (crosswordMove.type === 'clear' && crosswordMove.clueId) {
      newAnswers.delete(crosswordMove.clueId);
    }
    
    newState.userAnswers = newAnswers;
    
    // Check if all clues are answered correctly
    const allClues = [...crosswordState.clues.across, ...crosswordState.clues.down];
    const allCorrect = allClues.every(clue => {
      const userAnswer = newAnswers.get(`${clue.number}-${clue.positions[0].row}-${clue.positions[0].col}`);
      return userAnswer === clue.answer;
    });
    
    return {
      newState,
      feedback: { correctClues: allClues.filter(clue => {
        const userAnswer = newAnswers.get(`${clue.number}-${clue.positions[0].row}-${clue.positions[0].col}`);
        return userAnswer === clue.answer;
      }).length },
      won: allCorrect,
      lost: false,
    };
  }
  
  checkWin(state: GameState): boolean {
    const crosswordState = state as CrosswordState;
    const allClues = [...crosswordState.clues.across, ...crosswordState.clues.down];
    
    return allClues.every(clue => {
      const userAnswer = crosswordState.userAnswers.get(`${clue.number}-${clue.positions[0].row}-${clue.positions[0].col}`);
      return userAnswer === clue.answer;
    });
  }
  
  checkLoss(state: GameState): boolean {
    return false; // Crossword doesn't have a loss condition
  }
  
  getHint(state: GameState): unknown | null {
    const crosswordState = state as CrosswordState;
    const allClues = [...crosswordState.clues.across, ...crosswordState.clues.down];
    const unansweredClue = allClues.find(clue => {
      const userAnswer = crosswordState.userAnswers.get(`${clue.number}-${clue.positions[0].row}-${clue.positions[0].col}`);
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
    
    return state;
  }
}

export const crosswordGame = new CrosswordGame();
