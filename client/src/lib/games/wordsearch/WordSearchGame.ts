import type { GameType, Difficulty } from "@shared/schema";
import type { ClientGameBase } from "../core/GameBase";
import type { WordSearchState, WordSearchMove } from "./wordsearch.types";

/**
 * Word Search game implementation (client-side).
 */
export class WordSearchGame implements ClientGameBase {
  gameType: GameType = 'wordsearch';

  private getFoundWordsSet(foundWords: Set<string> | string[] | undefined): Set<string> {
    if (foundWords instanceof Set) {
      return new Set(foundWords);
    }
    if (Array.isArray(foundWords)) {
      return new Set(foundWords);
    }
    return new Set();
  }

  async validateMove(state: Record<string, unknown>, move: unknown): Promise<{ valid: boolean; error?: string }> {
    const wordSearchState = state as unknown as WordSearchState;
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
  
  processMove(state: Record<string, unknown>, move: unknown): {
    newState: Record<string, unknown>;
    feedback?: unknown;
    won?: boolean;
    lost?: boolean;
  } {
    const wordSearchState = state as unknown as WordSearchState;
    const wordSearchMove = move as WordSearchMove;
    
    const foundWordsSet = this.getFoundWordsSet(wordSearchState.foundWords);
    
    let newState: WordSearchState = { 
      ...wordSearchState,
      foundWords: foundWordsSet,
    };
    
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
      const cellsToCheck = wordSearchMove.selectedCells || newState.selectedCells;
      if (cellsToCheck.length > 0) {
        const letters = cellsToCheck.map(cell => newState.grid[cell.row][cell.col]);
        const word = letters.join('');
        const reversedWord = word.split('').reverse().join('');
        const foundWord = newState.words.find(w => w === word || w === reversedWord);
        
        if (foundWord && !foundWordsSet.has(foundWord)) {
          newState.foundWords = new Set([...Array.from(foundWordsSet), foundWord]);
        }
      }
      newState.selectedCells = [];
    }
    
    const won = foundWordsSet.size === newState.words.length;
    
    // Convert Set to array for JSON serialization
    const serializableState = {
      ...newState,
      foundWords: Array.from(newState.foundWords),
    };
    
    return {
      newState: serializableState,
      feedback: { foundWords: Array.from(newState.foundWords) },
      won,
      lost: false,
    };
  }
  
  checkWin(state: Record<string, unknown>): boolean {
    const wordSearchState = state as unknown as WordSearchState;
    const foundWords = this.getFoundWordsSet(wordSearchState.foundWords);
    return foundWords.size === wordSearchState.words.length;
  }
  
  checkLoss(state: Record<string, unknown>): boolean {
    return false; // Word search doesn't have a loss condition
  }
  
  getHint(state: Record<string, unknown>): unknown | null {
    const wordSearchState = state as unknown as WordSearchState;
    const foundWords = this.getFoundWordsSet(wordSearchState.foundWords);
    const unfoundWords = wordSearchState.words.filter(w => !foundWords.has(w));
    
    if (unfoundWords.length === 0) {
      return null;
    }
    
    return {
      hint: `One word to find: ${unfoundWords[0]}`,
    };
  }
  
  getInitialState(puzzle: {
    puzzleId: string;
    solution: unknown;
    difficulty: Difficulty;
    config: Record<string, unknown>;
    metadata?: Record<string, unknown>;
  }): Record<string, unknown> {
    const solution = puzzle.solution as { grid: string[][]; words: string[] };
    const metadata = puzzle.metadata || {};
    
    const state: WordSearchState = {
      grid: solution.grid,
      words: solution.words,
      foundWords: [],
      selectedCells: [],
      gridSize: metadata.gridSize as number || 10,
      allowDiagonal: metadata.allowDiagonal as boolean || false,
    };
    
    return state;
  }
}

export const wordSearchGame = new WordSearchGame();
