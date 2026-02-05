import type { GameType, Difficulty } from "@shared/schema";
import type { ClientGameBase } from "../core/GameBase";
import type { WordleState, WordleMove, LetterFeedback } from "./wordle.types";

/**
 * Wordle game implementation (client-side).
 * Handles move validation and state updates client-side.
 * Puzzle generation remains server-side.
 */
export class WordleGame implements ClientGameBase {
  gameType: GameType = 'wordle';

  async validateMove(state: Record<string, unknown>, move: unknown): Promise<{ valid: boolean; error?: string }> {
    const wordleState = state as unknown as WordleState;
    const wordleMove = move as WordleMove;
    
    if (!wordleMove || typeof wordleMove.word !== 'string') {
      return { valid: false, error: 'Invalid move: must provide a word' };
    }
    
    const guess = wordleMove.word.toUpperCase().trim();
    
    // Check word length
    if (guess.length !== wordleState.wordLength) {
      return { 
        valid: false, 
        error: `Word must be ${wordleState.wordLength} letters long` 
      };
    }
    
    // Check if word contains only letters
    if (!/^[A-Z]+$/.test(guess)) {
      return { valid: false, error: 'Word must contain only letters' };
    }
    
    // Check if already guessed
    if (wordleState.guesses.includes(guess)) {
      return { valid: false, error: 'Word already guessed' };
    }
    
    // Check if max attempts reached
    if (wordleState.guesses.length >= wordleState.maxAttempts) {
      return { valid: false, error: 'Maximum attempts reached' };
    }
    
    // Note: Dictionary validation should be done server-side via API
    // For now, we'll do basic validation client-side
    // The server will do the final dictionary check
    
    return { valid: true };
  }
  
  processMove(state: Record<string, unknown>, move: unknown): {
    newState: Record<string, unknown>;
    feedback?: unknown;
    won?: boolean;
    lost?: boolean;
  } {
    const wordleState = state as unknown as WordleState;
    const wordleMove = move as WordleMove;
    const guess = wordleMove.word.toUpperCase().trim();
    
    // Calculate feedback
    const feedback = this.calculateFeedback(guess, wordleState.word);
    
    // Update state
    const newState: WordleState = {
      ...wordleState,
      guesses: [...wordleState.guesses, guess],
      feedback: [...wordleState.feedback, feedback],
    };
    
    // Check win
    const won = guess === wordleState.word;
    
    // Check loss (max attempts reached and not won)
    const lost = newState.guesses.length >= wordleState.maxAttempts && !won;
    
    return {
      newState,
      feedback,
      won,
      lost,
    };
  }
  
  checkWin(state: Record<string, unknown>): boolean {
    const wordleState = state as unknown as WordleState;
    if (wordleState.guesses.length === 0) {
      return false;
    }
    
    const lastGuess = wordleState.guesses[wordleState.guesses.length - 1];
    return lastGuess === wordleState.word;
  }
  
  checkLoss(state: Record<string, unknown>): boolean {
    const wordleState = state as unknown as WordleState;
    if (wordleState.guesses.length < wordleState.maxAttempts) {
      return false;
    }
    
    return !this.checkWin(state);
  }
  
  getHint(state: Record<string, unknown>): unknown | null {
    const wordleState = state as unknown as WordleState;
    const revealedLetters = new Set<string>();
    
    // Collect all letters that have been revealed as correct or wrong-position
    wordleState.feedback.forEach(feedbackRow => {
      feedbackRow.forEach((feedback, index) => {
        if (feedback === 'correct' || feedback === 'wrong-position') {
          revealedLetters.add(wordleState.word[index]);
        }
      });
    });
    
    // Find a letter in the solution that hasn't been revealed
    const hiddenLetters = wordleState.word.split('').filter(letter => !revealedLetters.has(letter));
    
    if (hiddenLetters.length === 0) {
      return null;
    }
    
    // Return a random hidden letter
    return {
      hint: `One letter in the word is: ${hiddenLetters[Math.floor(Math.random() * hiddenLetters.length)]}`,
    };
  }
  
  getInitialState(puzzle: {
    puzzleId: string;
    solution: unknown;
    difficulty: Difficulty;
    config: Record<string, unknown>;
    metadata?: Record<string, unknown>;
  }): Record<string, unknown> {
    const wordlePuzzle = puzzle.solution as string;
    const wordLength = (puzzle.metadata?.wordLength as number) || wordlePuzzle.length;
    const maxAttempts = (puzzle.metadata?.maxAttempts as number) || (puzzle.config.maxAttempts as number) || 6;
    
    const state: WordleState = {
      word: wordlePuzzle,
      guesses: [],
      feedback: [],
      maxAttempts,
      wordLength,
    };
    
    return state;
  }
  
  /**
   * Calculate feedback for a guess.
   * Returns an array indicating 'correct', 'wrong-position', or 'wrong' for each letter.
   */
  private calculateFeedback(guess: string, solution: string): LetterFeedback[] {
    const feedback: LetterFeedback[] = new Array(guess.length).fill('wrong');
    const solutionLetters = solution.split('');
    const guessLetters = guess.split('');
    const used = new Set<number>(); // Track which solution letters have been matched
    
    // First pass: mark correct positions
    for (let i = 0; i < guessLetters.length; i++) {
      if (guessLetters[i] === solutionLetters[i]) {
        feedback[i] = 'correct';
        used.add(i);
      }
    }
    
    // Second pass: mark wrong positions (only for letters not already matched)
    for (let i = 0; i < guessLetters.length; i++) {
      if (feedback[i] === 'correct') {
        continue; // Already marked as correct
      }
      
      // Find first occurrence in solution that hasn't been used
      for (let j = 0; j < solutionLetters.length; j++) {
        if (guessLetters[i] === solutionLetters[j] && !used.has(j)) {
          feedback[i] = 'wrong-position';
          used.add(j);
          break;
        }
      }
    }
    
    return feedback;
  }
}

// Export singleton instance
export const wordleGame = new WordleGame();
