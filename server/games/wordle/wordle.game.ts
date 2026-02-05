import type { GameType, Difficulty } from "@shared/schema";
import type { IGame, GameState, GamePuzzle, MoveValidationResult, MoveResult, DifficultyConfig } from "../game.interface";
import { getDifficultyConfig } from "../difficulty";
import { getDeterministicWord, getRandomWord, isValidWord } from "../word-api";
import type { WordleState, WordleMove, LetterFeedback, WordlePuzzle } from "./wordle.types";

/**
 * Wordle game implementation.
 * Word guessing game where players try to guess a hidden word.
 */
export class WordleGame implements IGame {
  gameType: GameType = 'wordle';
  name = 'Wordle';
  description = 'Guess the hidden word! Each guess reveals which letters are correct, in the wrong position, or not in the word.';
  
  async generatePuzzle(puzzleId: string, difficulty: Difficulty): Promise<GamePuzzle> {
    const config = this.getDifficultyConfig(difficulty);
    const wordLength = config.params.wordLength as number || 5;
    
    // For daily puzzles, use deterministic word selection based on puzzleId
    // For practice mode, ALWAYS use random word (never reuse)
    // Check if puzzleId contains a date (YYYY-MM-DD format) or is for daily mode
    const isPractice = puzzleId.includes('-practice-');
    const dateMatch = puzzleId.match(/\d{4}-\d{2}-\d{2}/);
    const isDaily = !isPractice && (dateMatch !== null || puzzleId.includes('-daily-'));
    
    let word: string;
    if (isDaily) {
      // Use puzzleId as seed for deterministic generation
      // This ensures the same puzzleId always generates the same word
      word = await getDeterministicWord(wordLength, puzzleId);
    } else {
      // For practice mode, ALWAYS generate a completely random word
      // Each practice game gets a fresh random word
      word = await getRandomWord(wordLength);
    }
    
    const puzzle: WordlePuzzle = {
      word: word.toUpperCase(),
      wordLength,
      maxAttempts: config.params.maxAttempts as number || 6,
    };
    
    return {
      puzzleId,
      solution: puzzle.word,
      difficulty,
      config: config.params,
      metadata: {
        wordLength,
        maxAttempts: puzzle.maxAttempts,
      },
    };
  }
  
  async validateMove(state: GameState, move: unknown): Promise<MoveValidationResult> {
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
    
    // Validate against word list (fast check) and optionally Dictionary API (more accurate)
    // Use Dictionary API for validation to ensure words are real English words
    const isValid = await isValidWord(guess, wordleState.wordLength, true);
    if (!isValid) {
      return { valid: false, error: 'Word not found in dictionary' };
    }
    
    return { valid: true };
  }
  
  processMove(state: GameState, move: unknown): MoveResult {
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
  
  checkWin(state: GameState): boolean {
    const wordleState = state as unknown as WordleState;
    if (wordleState.guesses.length === 0) {
      return false;
    }
    
    const lastGuess = wordleState.guesses[wordleState.guesses.length - 1];
    return lastGuess === wordleState.word;
  }
  
  checkLoss(state: GameState): boolean {
    const wordleState = state as unknown as WordleState;
    if (wordleState.guesses.length < wordleState.maxAttempts) {
      return false;
    }
    
    return !this.checkWin(state);
  }
  
  getHint(state: GameState): unknown | null {
    // Wordle doesn't provide hints in the traditional sense
    // Could return a random letter that's in the word but not yet guessed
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
  
  getDifficultyConfig(difficulty: Difficulty): DifficultyConfig {
    return getDifficultyConfig('wordle', difficulty);
  }
  
  getInitialState(puzzle: GamePuzzle): GameState {
    const wordlePuzzle = puzzle.solution as string;
    const wordLength = (puzzle.metadata?.wordLength as number) || wordlePuzzle.length;
    const maxAttempts = (puzzle.metadata?.maxAttempts as number) || 6;
    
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
