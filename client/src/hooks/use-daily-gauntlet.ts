import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api, buildUrl } from "@shared/routes";
import { useToast } from "./use-toast";
import { apiRequest } from "@/lib/queryClient";

export function useDailyGauntlet(date?: string) {
  return useQuery({
    queryKey: [api.games.gauntlet.get.path, date],
    queryFn: async () => {
      try {
        const targetDate = date || new Date().toISOString().split('T')[0];
        const url = buildUrl(api.games.gauntlet.get.path, { date: targetDate });
        const res = await fetch(url, { 
          credentials: "include",
          cache: "no-store",
        });
        
        if (!res.ok) {
          let errorMessage = "Failed to fetch daily gauntlet";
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

export function useCurrentGauntlet() {
  return useQuery({
    queryKey: [api.games.gauntlet.current.path],
    queryFn: async () => {
      try {
        const res = await fetch(api.games.gauntlet.current.path, { 
          credentials: "include",
          cache: "no-store",
        });
        
        if (!res.ok) {
          let errorMessage = "Failed to fetch current gauntlet";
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

export function useUpdateGauntlet() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async ({ gauntletId, updates }: { gauntletId: number; updates: any }) => {
      const url = buildUrl(api.games.gauntlet.update.path, { id: gauntletId });
      const res = await apiRequest("PUT", url, updates);
      // apiRequest already throws on error, so res.ok is always true here
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.games.gauntlet.current.path] });
      queryClient.invalidateQueries({ queryKey: [api.games.gauntlet.get.path] });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to update gauntlet",
        variant: "destructive",
      });
    },
  });
}

export function useCompleteGauntletGame() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async ({ gauntletId, gameOrder, won, attempts }: {
      gauntletId: number;
      gameOrder: number;
      won: boolean;
      attempts: number;
    }) => {
      const url = buildUrl(api.games.gauntlet.completeGame.path, { id: gauntletId });
      const res = await apiRequest("POST", url, { gameOrder, won, attempts });
      // apiRequest already throws on error, so res.ok is always true here
      return res.json();
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: [api.games.gauntlet.current.path] });
      queryClient.invalidateQueries({ queryKey: [api.games.gauntlet.get.path] });
      queryClient.invalidateQueries({ queryKey: [api.games.stats.list.path] });
      
      if (data.completed) {
        toast({ title: "Congratulations!", description: "You completed the daily gauntlet!" });
      } else if (data.gamesCompleted > 0) {
        toast({ title: "Progress!", description: `Completed ${data.gamesCompleted} of 4 games.` });
      }
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to complete game",
        variant: "destructive",
      });
    },
  });
}
