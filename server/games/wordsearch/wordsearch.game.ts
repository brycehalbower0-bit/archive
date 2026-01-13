import type { GameType, Difficulty } from "@shared/schema";
import type { IGame, GameState, GamePuzzle, MoveValidationResult, MoveResult, DifficultyConfig } from "../game.interface";
import { getDifficultyConfig } from "../difficulty";
import { getDeterministicWordList } from "../word-api";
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
    
    // Generate deterministic word list for daily puzzles
    const avgLength = Math.floor((minWordLength + maxWordLength) / 2);
    // Use deterministic word selection for consistent daily puzzles
    const allWords = await getDeterministicWordList(avgLength, wordCount * 3, puzzleId);
    // Filter words to fit within grid size and filter by length constraints
    const selectedWords = allWords
      .filter(w => w.length >= minWordLength && w.length <= maxWordLength && w.length <= gridSize)
      .slice(0, wordCount)
      .map(w => w.toUpperCase());
    
    // Generate grid and place words
    const grid: (string | null)[][] = [];
    for (let i = 0; i < gridSize; i++) {
      grid.push(new Array(gridSize).fill(null));
    }
    
    // Place words in the grid
    const successfullyPlacedWords: string[] = [];
    const seed = puzzleId.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
    let seedValue = seed;
    
    // Seeded random for deterministic generation
    const seededRandom = () => {
      seedValue = (seedValue * 9301 + 49297) % 233280;
      return seedValue / 233280;
    };
    
    for (const word of selectedWords) {
      let placed = false;
      const maxAttempts = 100; // Limit attempts to avoid infinite loop
      let attempts = 0;
      
      while (!placed && attempts < maxAttempts) {
        attempts++;
        
        // Try different directions: horizontal, vertical, diagonal
        const directions = allowDiagonal 
          ? [
              { dr: 0, dc: 1 },  // horizontal
              { dr: 1, dc: 0 },  // vertical
              { dr: 1, dc: 1 },  // diagonal down-right
              { dr: 1, dc: -1 }, // diagonal down-left
            ]
          : [
              { dr: 0, dc: 1 },  // horizontal
              { dr: 1, dc: 0 },  // vertical
            ];
        
        const direction = directions[Math.floor(seededRandom() * directions.length)];
        
        // Try random starting position
        const startRow = Math.floor(seededRandom() * gridSize);
        const startCol = Math.floor(seededRandom() * gridSize);
        
        // Check if word fits
        const endRow = startRow + (direction.dr * (word.length - 1));
        const endCol = startCol + (direction.dc * (word.length - 1));
        
        if (endRow < 0 || endRow >= gridSize || endCol < 0 || endCol >= gridSize) {
          continue; // Doesn't fit
        }
        
        // Check if position conflicts with existing words (allow overlaps if letters match)
        let canPlace = true;
        for (let i = 0; i < word.length; i++) {
          const row = startRow + direction.dr * i;
          const col = startCol + direction.dc * i;
          
          if (grid[row][col] !== null && grid[row][col] !== word[i]) {
            canPlace = false;
            break;
          }
        }
        
        if (canPlace) {
          // Place the word
          for (let i = 0; i < word.length; i++) {
            const row = startRow + direction.dr * i;
            const col = startCol + direction.dc * i;
            grid[row][col] = word[i];
          }
          successfullyPlacedWords.push(word);
          placed = true;
        }
      }
      
      // If word couldn't be placed after max attempts, skip it
      if (!placed) {
        console.warn(`Could not place word "${word}" in word search grid after ${maxAttempts} attempts`);
      }
    }
    
    // Fill remaining empty cells with random letters (using seeded random for determinism)
    for (let i = 0; i < gridSize; i++) {
      for (let j = 0; j < gridSize; j++) {
        if (grid[i][j] === null) {
          grid[i][j] = String.fromCharCode(65 + Math.floor(seededRandom() * 26));
        }
      }
    }
    
    // Convert to string[][] for type compatibility
    const finalGrid: string[][] = grid.map(row => row.map(cell => cell!));
    
    // Only return words that were successfully placed
    return {
      puzzleId,
      solution: { grid: finalGrid, words: successfullyPlacedWords },
      difficulty,
      config: config.params,
      metadata: {
        gridSize,
        wordCount: successfullyPlacedWords.length,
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
    
    // Ensure foundWords is a Set (handle deserialization from JSON)
    const foundWordsSet = wordSearchState.foundWords instanceof Set
      ? wordSearchState.foundWords
      : new Set(Array.isArray(wordSearchState.foundWords) 
          ? wordSearchState.foundWords 
          : wordSearchState.foundWords 
            ? Object.values(wordSearchState.foundWords) 
            : []);
    
    let newState = { 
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
    
    // Convert Set to array for JSON serialization
    const serializableState = {
      ...newState,
      foundWords: Array.from(newState.foundWords),
    };
    
    return {
      newState: serializableState as unknown as GameState,
      feedback: { foundWords: Array.from(newState.foundWords) },
      won,
      lost: false,
    };
  }
  
  checkWin(state: GameState): boolean {
    const wordSearchState = state as WordSearchState;
    // Handle both Set and array formats
    const foundWords = wordSearchState.foundWords instanceof Set
      ? wordSearchState.foundWords
      : new Set(Array.isArray(wordSearchState.foundWords) ? wordSearchState.foundWords : []);
    return foundWords.size === wordSearchState.words.length;
  }
  
  checkLoss(state: GameState): boolean {
    return false; // Word search doesn't have a loss condition
  }
  
  getHint(state: GameState): unknown | null {
    const wordSearchState = state as WordSearchState;
    // Handle both Set and array formats
    const foundWords = wordSearchState.foundWords instanceof Set
      ? wordSearchState.foundWords
      : new Set(Array.isArray(wordSearchState.foundWords) ? wordSearchState.foundWords : []);
    const unfoundWords = wordSearchState.words.filter(w => !foundWords.has(w));
    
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
    
    // Return array for foundWords to ensure proper JSON serialization
    const state = {
      grid: solution.grid,
      words: solution.words,
      foundWords: [] as string[], // Store as array for JSON serialization
      selectedCells: [] as Array<{ row: number; col: number }>,
      gridSize: metadata.gridSize as number || 10,
      allowDiagonal: metadata.allowDiagonal as boolean || false,
    };
    
    return state as unknown as GameState;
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
