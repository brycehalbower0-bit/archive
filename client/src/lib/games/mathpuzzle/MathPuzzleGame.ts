import type { GameType, Difficulty } from "@shared/schema";
import type { ClientGameBase } from "../core/GameBase";
import type { MathPuzzleState, MathPuzzleMove } from "./mathpuzzle.types";

/**
 * Math Puzzle game implementation (client-side).
 */
export class MathPuzzleGame implements ClientGameBase {
  gameType: GameType = 'mathpuzzle';

  async validateMove(state: Record<string, unknown>, move: unknown): Promise<{ valid: boolean; error?: string }> {
    const mathState = state as unknown as MathPuzzleState;
    const mathMove = move as MathPuzzleMove;
    
    if (!mathMove || typeof mathMove.answer !== 'number') {
      return { valid: false, error: 'Invalid move: must provide a numeric answer' };
    }
    
    if (typeof mathMove.equationIndex !== 'number' || mathMove.equationIndex < 0 || mathMove.equationIndex >= mathState.equations.length) {
      return { valid: false, error: 'Invalid equation index' };
    }
    
    if (mathState.userAnswers[mathMove.equationIndex] !== null && mathState.userAnswers[mathMove.equationIndex] !== undefined) {
      return { valid: false, error: 'Equation already answered' };
    }
    
    return { valid: true };
  }
  
  processMove(state: Record<string, unknown>, move: unknown): {
    newState: Record<string, unknown>;
    feedback?: unknown;
    won?: boolean;
    lost?: boolean;
  } {
    const mathState = state as unknown as MathPuzzleState;
    const mathMove = move as MathPuzzleMove;
    const answer = mathMove.answer;
    const equationIndex = mathMove.equationIndex;
    
    const equation = mathState.equations[equationIndex];
    const isCorrect = Math.abs(answer - equation.answer) < 0.01; // Allow small floating point errors
    
    const newUserAnswers = [...mathState.userAnswers];
    newUserAnswers[equationIndex] = answer;
    
    // Check if all equations are answered
    const allAnswered = newUserAnswers.every(ans => ans !== null && ans !== undefined);
    const allCorrect = allAnswered && newUserAnswers.every((ans, idx) => Math.abs(ans! - mathState.equations[idx].answer) < 0.01);
    
    const newState: MathPuzzleState = {
      ...mathState,
      userAnswers: newUserAnswers,
      currentEquation: equationIndex + 1 < mathState.equations.length ? equationIndex + 1 : equationIndex,
    };
    
    return {
      newState,
      feedback: { isCorrect, expected: equation.answer },
      won: allCorrect,
      lost: false,
    };
  }
  
  checkWin(state: Record<string, unknown>): boolean {
    const mathState = state as unknown as MathPuzzleState;
    if (mathState.userAnswers.length !== mathState.equations.length) {
      return false;
    }
    
    return mathState.userAnswers.every((ans, idx) => 
      ans !== null && 
      ans !== undefined && 
      Math.abs(ans - mathState.equations[idx].answer) < 0.01
    );
  }
  
  checkLoss(state: Record<string, unknown>): boolean {
    return false; // Math puzzles don't have a loss condition
  }
  
  getHint(state: Record<string, unknown>): unknown | null {
    const mathState = state as unknown as MathPuzzleState;
    const unansweredIndex = mathState.userAnswers.findIndex(ans => ans === null || ans === undefined);
    
    if (unansweredIndex === -1) {
      return null;
    }
    
    const equation = mathState.equations[unansweredIndex];
    const hintValue = equation.answer;
    return {
      hint: `The answer is approximately ${Math.round(hintValue)}`,
    };
  }
  
  getInitialState(puzzle: {
    puzzleId: string;
    solution: unknown;
    difficulty: Difficulty;
    config: Record<string, unknown>;
    metadata?: Record<string, unknown>;
  }): Record<string, unknown> {
    const equations = puzzle.solution as unknown as MathPuzzleState['equations'];
    
    const state: MathPuzzleState = {
      equations,
      userAnswers: new Array(equations.length).fill(null),
      currentEquation: 0,
    };
    
    return state;
  }
}

export const mathPuzzleGame = new MathPuzzleGame();
