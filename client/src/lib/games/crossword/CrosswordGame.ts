import type { GameType, Difficulty } from "@shared/schema";
import type { ClientGameBase } from "../core/GameBase";
import type { CrosswordState, CrosswordMove } from "./crossword.types";

/**
 * Crossword game implementation (client-side).
 */
export class CrosswordGame implements ClientGameBase {
  gameType: GameType = 'crossword';

  private getUserAnswersMap(userAnswers: Map<string, string> | Record<string, string> | undefined): Map<string, string> {
    if (userAnswers instanceof Map) {
      return new Map(userAnswers);
    }
    if (userAnswers && typeof userAnswers === 'object') {
      return new Map(Object.entries(userAnswers));
    }
    return new Map();
  }

  private getClueId(clue: { number: number; positions: Array<{ row: number; col: number }> }): string {
    return `${clue.number}-${clue.positions[0].row}-${clue.positions[0].col}`;
  }

  async validateMove(state: Record<string, unknown>, move: unknown): Promise<{ valid: boolean; error?: string }> {
    const crosswordState = state as unknown as CrosswordState;
    const crosswordMove = move as CrosswordMove;
    
    if (!crosswordMove || typeof crosswordMove.type !== 'string') {
      return { valid: false, error: 'Invalid move: must provide a move type' };
    }
    
    if (crosswordMove.type === 'fill' && crosswordMove.clueId && !crosswordMove.answer) {
      return { valid: false, error: 'Invalid move: must provide answer for fill' };
    }
    
    return { valid: true };
  }
  
  processMove(state: Record<string, unknown>, move: unknown): {
    newState: Record<string, unknown>;
    feedback?: unknown;
    won?: boolean;
    lost?: boolean;
  } {
    const crosswordState = state as unknown as CrosswordState;
    const crosswordMove = move as CrosswordMove;
    
    const newAnswers = this.getUserAnswersMap(crosswordState.userAnswers);
    
    if (crosswordMove.type === 'fill' && crosswordMove.answer) {
      let clueId: string;
      
      if (crosswordMove.clueId) {
        clueId = crosswordMove.clueId;
      } else {
        const allClues = [...crosswordState.clues.across, ...crosswordState.clues.down];
        const matchingClue = allClues.find(clue => {
          const id = this.getClueId(clue);
          const existingAnswer = newAnswers.get(id);
          return !existingAnswer || existingAnswer !== clue.answer;
        });
        
        if (matchingClue) {
          clueId = this.getClueId(matchingClue);
        } else {
          const firstClue = [...crosswordState.clues.across, ...crosswordState.clues.down][0];
          clueId = firstClue ? this.getClueId(firstClue) : '';
        }
      }
      
      if (clueId) {
        newAnswers.set(clueId, crosswordMove.answer.toUpperCase().trim());
      }
    } else if (crosswordMove.type === 'clear' && crosswordMove.clueId) {
      newAnswers.delete(crosswordMove.clueId);
    }
    
    const newState: CrosswordState = {
      ...crosswordState,
      userAnswers: newAnswers,
    };
    
    // Check if all clues are answered correctly
    const allClues = [...crosswordState.clues.across, ...crosswordState.clues.down];
    const allCorrect = allClues.every(clue => {
      const clueId = this.getClueId(clue);
      const userAnswer = newAnswers.get(clueId);
      return userAnswer === clue.answer;
    });
    
    return {
      newState,
      feedback: { 
        correctClues: allClues.filter(clue => {
          const clueId = this.getClueId(clue);
          const userAnswer = newAnswers.get(clueId);
          return userAnswer === clue.answer;
        }).length 
      },
      won: allCorrect,
      lost: false,
    };
  }
  
  checkWin(state: Record<string, unknown>): boolean {
    const crosswordState = state as unknown as CrosswordState;
    const allClues = [...crosswordState.clues.across, ...crosswordState.clues.down];
    const userAnswers = this.getUserAnswersMap(crosswordState.userAnswers);
    
    return allClues.every(clue => {
      const clueId = this.getClueId(clue);
      const userAnswer = userAnswers.get(clueId);
      return userAnswer === clue.answer;
    });
  }
  
  checkLoss(state: Record<string, unknown>): boolean {
    return false; // Crossword doesn't have a loss condition
  }
  
  getHint(state: Record<string, unknown>): unknown | null {
    const crosswordState = state as unknown as CrosswordState;
    const allClues = [...crosswordState.clues.across, ...crosswordState.clues.down];
    const userAnswers = this.getUserAnswersMap(crosswordState.userAnswers);
    
    const unansweredClue = allClues.find(clue => {
      const clueId = this.getClueId(clue);
      const userAnswer = userAnswers.get(clueId);
      return !userAnswer || userAnswer !== clue.answer;
    });
    
    if (!unansweredClue) {
      return null;
    }
    
    return {
      hint: `The answer to clue ${unansweredClue.number} starts with: ${unansweredClue.answer[0]}`,
    };
  }
  
  getInitialState(puzzle: {
    puzzleId: string;
    solution: unknown;
    difficulty: Difficulty;
    config: Record<string, unknown>;
    metadata?: Record<string, unknown>;
  }): Record<string, unknown> {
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
