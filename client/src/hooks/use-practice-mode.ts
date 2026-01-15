import { useCallback } from "react";
import { useStartGameSession } from "./use-game-session";
import { useQueryClient } from "@tanstack/react-query";
import { api } from "@shared/routes";
import type { GameType, Difficulty } from "@shared/schema";

/**
 * Hook for managing practice mode games.
 * Handles practice puzzle requests from the server and practice session creation,
 * ensuring separation from daily stats.
 */
export function usePracticeMode(gameType: GameType) {
  const queryClient = useQueryClient();
  const startGame = useStartGameSession();

  /**
   * Request a practice puzzle from the server.
   * Practice puzzles are randomly generated and don't affect daily streaks.
   */
  const requestPracticePuzzle = useCallback(
    async (difficulty: Difficulty) => {
      // The server generates a random puzzle for practice mode
      // We start a practice session which triggers puzzle generation
      const session = await startGame.mutateAsync({
        gameType,
        mode: 'practice',
        difficulty,
      });
      return session;
    },
    [gameType, startGame]
  );

  /**
   * Start a new practice game session.
   * Creates a practice session with a server-generated random puzzle.
   */
  const startPracticeSession = useCallback(
    async (difficulty: Difficulty) => {
      return requestPracticePuzzle(difficulty);
    },
    [requestPracticePuzzle]
  );

  /**
   * Get practice configuration (difficulty settings).
   */
  const getPracticeConfig = useCallback(async () => {
    try {
      const url = api.games.practiceConfig.path.replace(':gameType', gameType);
      const res = await fetch(url, { 
        credentials: 'include',
        cache: "no-store",
      });
      
      if (!res.ok) {
        let errorMessage = 'Failed to fetch practice config';
        try {
          const errorData = await res.json();
          errorMessage = errorData.message || errorMessage;
        } catch {
          // If JSON parsing fails, use default message
        }
        throw new Error(errorMessage);
      }
      return res.json();
    } catch (error) {
      if (error instanceof TypeError && error.message.includes("fetch")) {
        throw new Error("Network error: Unable to connect to server");
      }
      throw error;
    }
  }, [gameType]);

  return {
    requestPracticePuzzle,
    startPracticeSession,
    getPracticeConfig,
    isLoading: startGame.isPending,
  };
}
