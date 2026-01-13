import type { GameType, Difficulty } from "@shared/schema";
import type { IGame, GameState, GamePuzzle, MoveValidationResult, MoveResult, DifficultyConfig } from "../game.interface";
import { getDifficultyConfig } from "../difficulty";
import type { MathPuzzleState, MathEquation, MathPuzzleMove } from "./mathpuzzle.types";

/**
 * Math Puzzle game implementation.
 * Players solve mathematical equations.
 */
export class MathPuzzleGame implements IGame {
  gameType: GameType = 'mathpuzzle';
  name = 'Math Puzzle';
  description = 'Solve the mathematical equations! Find the missing numbers to make both sides equal.';
  
  async generatePuzzle(puzzleId: string, difficulty: Difficulty): Promise<GamePuzzle> {
    const config = this.getDifficultyConfig(difficulty);
    const operations = config.params.operations as string[] || ['+', '-'];
    const numberRange = config.params.numberRange as { min: number; max: number } || { min: 1, max: 20 };
    const equationCount = config.params.equationCount as number || 3;
    const allowDecimals = config.params.allowDecimals as boolean || false;
    
    // Generate deterministic equations based on puzzleId
    const seed = puzzleId.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
    const equations: MathEquation[] = [];
    
    for (let i = 0; i < equationCount; i++) {
      const opSeed = (seed + i) % operations.length;
      const operation = operations[opSeed];
      
      let a: number, b: number, answer: number;
      
      switch (operation) {
        case '+':
          a = ((seed + i * 3) % (numberRange.max - numberRange.min)) + numberRange.min;
          b = ((seed + i * 5) % (numberRange.max - numberRange.min)) + numberRange.min;
          answer = a + b;
          break;
        case '-':
          a = ((seed + i * 3) % (numberRange.max - numberRange.min)) + numberRange.min;
          b = ((seed + i * 2) % a) + 1; // Ensure b <= a for positive result
          answer = a - b;
          break;
        case '*':
          a = ((seed + i * 3) % 10) + 1;
          b = ((seed + i * 5) % 10) + 1;
          answer = a * b;
          break;
        case '/':
          b = ((seed + i * 3) % 5) + 2; // Divisor
          answer = ((seed + i * 5) % 10) + 1; // Quotient
          a = b * answer; // Dividend
          break;
        default:
          a = 5;
          b = 3;
          answer = 8;
      }
      
      equations.push({
        left: `${a} ${operation} ${b}`,
        right: `?`,
        answer,
        operation,
      });
    }
    
    return {
      puzzleId,
      solution: equations,
      difficulty,
      config: config.params,
      metadata: {
        equationCount,
        operations,
        numberRange,
        allowDecimals,
      },
    };
  }
  
  async validateMove(state: GameState, move: unknown): Promise<MoveValidationResult> {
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
  
  processMove(state: GameState, move: unknown): MoveResult {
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
      newState: newState as unknown as GameState,
      feedback: { isCorrect, expected: equation.answer },
      won: allCorrect,
      lost: false, // Math puzzles typically don't have a loss condition, just incomplete
    };
  }
  
  checkWin(state: GameState): boolean {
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
  
  checkLoss(state: GameState): boolean {
    // Math puzzles don't have a loss condition
    return false;
  }
  
  getHint(state: GameState): unknown | null {
    const mathState = state as unknown as MathPuzzleState;
    const unansweredIndex = mathState.userAnswers.findIndex(ans => ans === null || ans === undefined);
    
    if (unansweredIndex === -1) {
      return null;
    }
    
    const equation = mathState.equations[unansweredIndex];
    // Provide a hint like "The answer is close to X" or show the range
    const hintValue = equation.answer;
    return {
      hint: `The answer is approximately ${Math.round(hintValue)}`,
    };
  }
  
  getDifficultyConfig(difficulty: Difficulty): DifficultyConfig {
    return getDifficultyConfig('mathpuzzle', difficulty);
  }
  
  getInitialState(puzzle: GamePuzzle): GameState {
    const equations = puzzle.solution as MathEquation[];
    
    const state: MathPuzzleState = {
      equations,
      userAnswers: new Array(equations.length).fill(null),
      currentEquation: 0,
    };
    
    return state as unknown as GameState;
  }
}

export const mathPuzzleGame = new MathPuzzleGame();
