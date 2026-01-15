import { useQuery } from "@tanstack/react-query";
import { api, buildUrl } from "@shared/routes";
import type { GameType } from "@shared/schema";

export function useGameStats() {
  return useQuery({
    queryKey: [api.games.stats.list.path],
    queryFn: async () => {
      try {
        const res = await fetch(api.games.stats.list.path, { 
          credentials: "include",
          cache: "no-store",
        });
        
        if (!res.ok) {
          let errorMessage = "Failed to fetch game statistics";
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

export function useGameStatsByType(gameType: GameType | null) {
  return useQuery({
    queryKey: [api.games.stats.get.path, gameType],
    queryFn: async () => {
      if (!gameType) return null;
      try {
        const url = buildUrl(api.games.stats.get.path, { gameType });
        const res = await fetch(url, { 
          credentials: "include",
          cache: "no-store",
        });
        
        if (res.status === 404) {
          return null; // Stats not found for this game type yet
        }
        
        if (!res.ok) {
          let errorMessage = "Failed to fetch game statistics";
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
    enabled: !!gameType,
  });
}
