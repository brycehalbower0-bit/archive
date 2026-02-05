/**
 * Math Puzzle-specific types (client-side).
 */

export interface MathPuzzleState {
  [key: string]: unknown;
  equations: MathEquation[]; // Array of equations to solve
  userAnswers: (number | null)[]; // User's answers (null if not answered yet)
  currentEquation: number; // Index of current equation being solved
}

export interface MathEquation {
  left: string; // Left side of equation (e.g., "5 + 3")
  right: string; // Right side of equation (e.g., "10 - 2")
  answer: number; // Correct answer
  operation?: string; // The operation needed (+, -, *, /)
}

export interface MathPuzzleMove {
  answer: number; // The user's answer
  equationIndex: number; // Which equation is being answered
}
