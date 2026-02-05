/**
 * Wordle-specific types (client-side).
 */

export interface WordleState {
  [key: string]: unknown;
  word: string; // The solution word
  guesses: string[]; // Array of guesses made so far
  feedback: LetterFeedback[][]; // Feedback for each guess
  maxAttempts: number;
  wordLength: number;
}

export type LetterFeedback = 'correct' | 'wrong-position' | 'wrong';

export interface WordleMove {
  word: string; // The guessed word
}

export interface WordlePuzzle {
  word: string; // The solution word
  wordLength: number;
  maxAttempts: number;
}
