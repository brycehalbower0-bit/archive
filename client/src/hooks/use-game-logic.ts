import { useCallback } from "react";
import { gameRegistry } from "@/lib/games/registry";
import type { GameType, Difficulty } from "@shared/schema";

/**
 * Hook for client-side game logic.
 * Handles move validation and state updates client-side.
 */
export function useGameLogic(gameType: GameType) {
  const game = gameRegistry.get(gameType);

  const validateMove = useCallback(
    async (state: Record<string, unknown>, move: unknown) => {
      if (!game) {
        throw new Error(`Game type ${gameType} is not registered`);
      }
      return game.validateMove(state, move);
    },
    [game, gameType]
  );

  const processMove = useCallback(
    (state: Record<string, unknown>, move: unknown) => {
      if (!game) {
        throw new Error(`Game type ${gameType} is not registered`);
      }
      return game.processMove(state, move);
    },
    [game, gameType]
  );

  const checkWin = useCallback(
    (state: Record<string, unknown>) => {
      if (!game) {
        return false;
      }
      return game.checkWin(state);
    },
    [game]
  );

  const checkLoss = useCallback(
    (state: Record<string, unknown>) => {
      if (!game) {
        return false;
      }
      return game.checkLoss(state);
    },
    [game]
  );

  const getHint = useCallback(
    (state: Record<string, unknown>) => {
      if (!game) {
        return null;
      }
      return game.getHint(state);
    },
    [game]
  );

  const getInitialState = useCallback(
    (puzzle: {
      puzzleId: string;
      solution: unknown;
      difficulty: Difficulty;
      config: Record<string, unknown>;
      metadata?: Record<string, unknown>;
    }) => {
      if (!game) {
        throw new Error(`Game type ${gameType} is not registered`);
      }
      return game.getInitialState(puzzle);
    },
    [game, gameType]
  );

  return {
    validateMove,
    processMove,
    checkWin,
    checkLoss,
    getHint,
    getInitialState,
    isAvailable: !!game,
  };
}
