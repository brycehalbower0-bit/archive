import type { GameType, Difficulty } from "@shared/schema";
import type { IGame, GameState, GamePuzzle, MoveValidationResult, MoveResult, DifficultyConfig } from "../game.interface";
import { getDifficultyConfig } from "../difficulty";
import { getWordList } from "../word-api";
import type { WordSearchState, WordSearchMove } from "./wordsearch.types";

/**
 * Word Search game implementation.
 * Players find hidden words in a grid of letters.
 */
export class WordSearchGame implements IGame {
  gameType: GameType = 'wordsearch';
  name = 'Word Search';
  description = 'Find all the hidden words in the grid! Words can be horizontal, vertical, or diagonal.';
  
  async generatePuzzle(puzzleId: string, difficulty: Difficulty): Promise<GamePuzzle> {
    const config = this.getDifficultyConfig(difficulty);
    const gridSize = config.params.gridSize as number || 10;
    const wordCount = config.params.wordCount as number || 10;
    const minWordLength = config.params.minWordLength as number || 4;
    const maxWordLength = config.params.maxWordLength as number || 6;
    const allowDiagonal = config.params.allowDiagonal as boolean || false;
    
    // Generate word list
    const avgLength = Math.floor((minWordLength + maxWordLength) / 2);
    const words = await getWordList(avgLength, wordCount * 2);
    const selectedWords = words.slice(0, wordCount).map(w => w.toUpperCase());
    
    // Generate grid (simplified - just fill with random letters for now)
    // In a full implementation, we'd place words in the grid first
    const grid: string[][] = [];
    for (let i = 0; i < gridSize; i++) {
      const row: string[] = [];
      for (let j = 0; j < gridSize; j++) {
        row.push(String.fromCharCode(65 + Math.floor(Math.random() * 26)));
      }
      grid.push(row);
    }
    
    return {
      puzzleId,
      solution: { grid, words: selectedWords },
      difficulty,
      config: config.params,
      metadata: {
        gridSize,
        wordCount,
        allowDiagonal,
      },
    };
  }
  
  async validateMove(state: GameState, move: unknown): Promise<MoveValidationResult> {
    const wordSearchState = state as WordSearchState;
    const wordSearchMove = move as WordSearchMove;
    
    if (!wordSearchMove || typeof wordSearchMove.type !== 'string') {
      return { valid: false, error: 'Invalid move: must provide a move type' };
    }
    
    if (wordSearchMove.type === 'select' || wordSearchMove.type === 'deselect') {
      if (typeof wordSearchMove.row !== 'number' || typeof wordSearchMove.col !== 'number') {
        return { valid: false, error: 'Invalid move: must provide row and col for select/deselect' };
      }
      
      if (wordSearchMove.row < 0 || wordSearchMove.row >= wordSearchState.gridSize ||
          wordSearchMove.col < 0 || wordSearchMove.col >= wordSearchState.gridSize) {
        return { valid: false, error: 'Invalid move: row and col must be within grid bounds' };
      }
    }
    
    return { valid: true };
  }
  
  processMove(state: GameState, move: unknown): MoveResult {
    const wordSearchState = state as WordSearchState;
    const wordSearchMove = move as WordSearchMove;
    
    let newState = { ...wordSearchState };
    
    if (wordSearchMove.type === 'select') {
      const cell = { row: wordSearchMove.row!, col: wordSearchMove.col! };
      if (!newState.selectedCells.some(c => c.row === cell.row && c.col === cell.col)) {
        newState.selectedCells = [...newState.selectedCells, cell];
      }
    } else if (wordSearchMove.type === 'deselect') {
      newState.selectedCells = newState.selectedCells.filter(
        c => !(c.row === wordSearchMove.row! && c.col === wordSearchMove.col!)
      );
    } else if (wordSearchMove.type === 'submit') {
      // Use selectedCells from move if provided, otherwise use state
      const cellsToCheck = wordSearchMove.selectedCells || newState.selectedCells;
      if (cellsToCheck.length > 0) {
        // Get word from selected cells
        const letters = cellsToCheck.map(cell => newState.grid[cell.row][cell.col]);
        const word = letters.join('');
        
        // Check if it's a valid word (forward or reverse)
        const reversedWord = word.split('').reverse().join('');
        const foundWord = newState.words.find(w => w === word || w === reversedWord);
        
        if (foundWord && !newState.foundWords.has(foundWord)) {
          newState.foundWords = new Set([...newState.foundWords, foundWord]);
        }
      }
      newState.selectedCells = [];
    }
    
    const won = newState.foundWords.size === newState.words.length;
    
    return {
      newState,
      feedback: { foundWords: Array.from(newState.foundWords) },
      won,
      lost: false,
    };
  }
  
  checkWin(state: GameState): boolean {
    const wordSearchState = state as WordSearchState;
    return wordSearchState.foundWords.size === wordSearchState.words.length;
  }
  
  checkLoss(state: GameState): boolean {
    return false; // Word search doesn't have a loss condition
  }
  
  getHint(state: GameState): unknown | null {
    const wordSearchState = state as WordSearchState;
    const unfoundWords = wordSearchState.words.filter(w => !wordSearchState.foundWords.has(w));
    
    if (unfoundWords.length === 0) {
      return null;
    }
    
    return {
      hint: `One word to find: ${unfoundWords[0]}`,
    };
  }
  
  getDifficultyConfig(difficulty: Difficulty): DifficultyConfig {
    return getDifficultyConfig('wordsearch', difficulty);
  }
  
  getInitialState(puzzle: GamePuzzle): GameState {
    const solution = puzzle.solution as { grid: string[][]; words: string[] };
    const metadata = puzzle.metadata || {};
    
    const state: WordSearchState = {
      grid: solution.grid,
      words: solution.words,
      foundWords: new Set(),
      selectedCells: [],
      gridSize: metadata.gridSize as number || 10,
      allowDiagonal: metadata.allowDiagonal as boolean || false,
    };
    
    return state;
  }
  
  private getWordFromSelection(state: WordSearchState): string | null {
    if (state.selectedCells.length === 0) {
      return null;
    }
    
    // Get letters from selected cells in order
    const letters = state.selectedCells.map(cell => state.grid[cell.row][cell.col]);
    return letters.join('');
  }
}

export const wordSearchGame = new WordSearchGame();
