import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api, buildUrl } from "@shared/routes";
import { useToast } from "./use-toast";
import { apiRequest } from "@/lib/queryClient";
import { useGameLogic } from "./use-game-logic";
import { useDebouncedSync } from "./use-debounced-sync";
import type { GameType, GameMode, Difficulty, GameSession } from "@shared/schema";

export function useGameSessions(filters?: { gameType?: GameType; mode?: GameMode; puzzleDate?: string }) {
  return useQuery({
    queryKey: [api.games.sessions.list.path, filters],
    queryFn: async () => {
      try {
        const params = new URLSearchParams();
        if (filters?.gameType) params.append('gameType', filters.gameType);
        if (filters?.mode) params.append('mode', filters.mode);
        if (filters?.puzzleDate) params.append('puzzleDate', filters.puzzleDate);
        
        const url = params.toString() 
          ? `${api.games.sessions.list.path}?${params.toString()}`
          : api.games.sessions.list.path;
        
        const res = await fetch(url, { 
          credentials: "include",
          cache: "no-store",
        });
        
        if (!res.ok) {
          let errorMessage = "Failed to fetch game sessions";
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
    },
  });
}

export function useGameSession(sessionId: number | null) {
  return useQuery({
    queryKey: [api.games.sessions.get.path, sessionId],
    queryFn: async () => {
      if (!sessionId) return null;
      try {
        const url = buildUrl(api.games.sessions.get.path, { sessionId });
        const res = await fetch(url, { 
          credentials: "include",
          cache: "no-store",
        });
        
        if (!res.ok) {
          let errorMessage = "Failed to fetch game session";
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
    },
    enabled: !!sessionId,
  });
}

export function useStartGameSession() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async ({ gameType, mode, difficulty, puzzleDate, puzzleId, customSettings }: {
      gameType: GameType;
      mode: GameMode;
      difficulty: Difficulty;
      puzzleDate?: string;
      puzzleId?: string;
      customSettings?: Record<string, unknown>;
    }) => {
      const url = buildUrl(api.games.sessions.start.path, { gameType });
      const res = await apiRequest("POST", url, { mode, difficulty, puzzleDate, puzzleId, customSettings });
      // apiRequest already throws on error, so res.ok is always true here
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.games.sessions.list.path] });
      toast({ title: "Game started", description: "Good luck!" });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to start game",
        variant: "destructive",
      });
    },
  });
}

export function useMakeGameMove(gameType: GameType) {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { validateMove, processMove } = useGameLogic(gameType);
  const { queueSync, flushSync } = useDebouncedSync();

  return useMutation({
    mutationFn: async ({ sessionId, move, currentState, currentAttempts, currentGuesses, currentSession }: { 
      sessionId: number; 
      move: unknown;
      currentState: Record<string, unknown>;
      currentAttempts?: number;
      currentGuesses?: unknown[];
      currentSession?: GameSession;
    }) => {
      // Special handling for Minesweeper practice mode first click
      // Mines need to be generated server-side before processing the reveal
      const isMinesweeper = gameType === 'minesweeper';
      const isPracticeMode = currentSession?.mode === 'practice';
      const isFirstClick = (currentState as any)?.firstClick === true;
      const isRevealMove = (move as any)?.type === 'reveal';
      
      if (isMinesweeper && isPracticeMode && isFirstClick && isRevealMove) {
        // For practice mode first click, send move to server first to generate mines
        const url = buildUrl(api.games.sessions.update.path, { sessionId });
        const res = await apiRequest("PUT", url, { move });
        // apiRequest already throws on error, so res.ok is always true here
        const serverResult = await res.json();
        
        // Update cache with server response
        if (serverResult.session) {
          queryClient.setQueryData(
            [api.games.sessions.get.path, sessionId],
            serverResult.session
          );
        }
        
        return {
          session: serverResult.session,
          feedback: serverResult.feedback,
          won: serverResult.won || false,
          lost: serverResult.lost || false,
        };
      }
      
      // Validate move client-side first
      const validation = await validateMove(currentState, move);
      if (!validation.valid) {
        throw new Error(validation.error || "Invalid move");
      }

      // Process move client-side
      const result = processMove(currentState, move);
      
      // Calculate guesses - check if guesses are in state (Wordle) or separate
      const stateGuesses = (currentState.guesses as unknown[]) || [];
      const guesses = currentGuesses || stateGuesses;
      const updatedGuesses = [...guesses, move];
      
      // Calculate attempts
      const attempts = (currentAttempts ?? 0) + 1;
      const completed = result.won || result.lost || false;
      const won = result.won || false;
      const completedAt = (result.won || result.lost) ? new Date().toISOString() : null;

      // OPTIMISTIC UPDATE: Update cache immediately before API call
      if (currentSession) {
        const optimisticSession: GameSession = {
          ...currentSession,
          state: result.newState,
          guesses: updatedGuesses,
          attempts,
          completed,
          won,
          completedAt,
        };
        
        queryClient.setQueryData(
          [api.games.sessions.get.path, sessionId],
          optimisticSession
        );
      }

      // Queue sync to server (debounced, fire-and-forget)
      queueSync({
        sessionId,
        state: result.newState,
        guesses: updatedGuesses,
        attempts,
        completed,
        won,
        completedAt,
        timestamp: Date.now(),
      });

      // If game is completed, flush sync immediately
      if (completed) {
        flushSync();
      }

      // Return optimistic result immediately (don't wait for server)
      return {
        session: currentSession ? {
          ...currentSession,
          state: result.newState,
          guesses: updatedGuesses,
          attempts,
          completed,
          won,
          completedAt,
        } : currentSession,
        feedback: result.feedback,
        won: result.won,
        lost: result.lost,
      };
    },
    onSuccess: (data) => {
      // Invalidate queries in background to sync with server eventually
      queryClient.invalidateQueries({ queryKey: [api.games.sessions.list.path] });
      
      if (data.won) {
        toast({ title: "Congratulations!", description: "You won!" });
      } else if (data.lost) {
        toast({ title: "Game Over", description: "Better luck next time!", variant: "destructive" });
      }
    },
    onError: (error: any) => {
      // Revert optimistic update on error
      queryClient.invalidateQueries({ queryKey: [api.games.sessions.get.path] });
      toast({
        title: "Invalid Move",
        description: error.message || "Invalid move",
        variant: "destructive",
      });
    },
  });
}

export function useGetGameHint() {
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (sessionId: number) => {
      const url = buildUrl(api.games.sessions.hint.path, { sessionId });
      const res = await apiRequest("POST", url, {});
      // apiRequest already throws on error, so res.ok is always true here
      return res.json();
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to get hint",
        variant: "destructive",
      });
    },
  });
}
