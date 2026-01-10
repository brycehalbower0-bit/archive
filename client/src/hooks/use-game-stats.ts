import { useQuery } from "@tanstack/react-query";
import { api, buildUrl } from "@shared/routes";
import type { GameType } from "@shared/schema";

export function useGameStats() {
  return useQuery({
    queryKey: [api.games.stats.list.path],
    queryFn: async () => {
      const res = await fetch(api.games.stats.list.path, { credentials: "include" });
      if (!res.ok) {
        throw new Error("Failed to fetch game statistics");
      }
      return res.json();
    },
  });
}

export function useGameStatsByType(gameType: GameType | null) {
  return useQuery({
    queryKey: [api.games.stats.get.path, gameType],
    queryFn: async () => {
      if (!gameType) return null;
      const url = buildUrl(api.games.stats.get.path, { gameType });
      const res = await fetch(url, { credentials: "include" });
      if (!res.ok) {
        if (res.status === 404) {
          return null; // Stats not found for this game type yet
        }
        throw new Error("Failed to fetch game statistics");
      }
      return res.json();
    },
    enabled: !!gameType,
  });
}
