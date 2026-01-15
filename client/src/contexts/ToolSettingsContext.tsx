import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { useAuth } from "./AuthContext";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

export type ToolId = 'budget' | 'inventory' | 'calendar' | 'todo' | 'games' | 'stats';

export interface ToolSettings {
  id: number;
  userId: number;
  toolId: string;
  settings: Record<string, unknown>;
  updatedAt: string;
}

interface ToolSettingsContextType {
  settings: Map<ToolId, ToolSettings>;
  isLoading: boolean;
  getSettings: (toolId: ToolId) => ToolSettings | undefined;
  getSetting: <T>(toolId: ToolId, key: string, defaultValue?: T) => T;
  updateSettings: (toolId: ToolId, settings: Record<string, unknown>) => Promise<void>;
  setSetting: <T>(toolId: ToolId, key: string, value: T) => Promise<void>;
  refreshSettings: () => Promise<void>;
}

const ToolSettingsContext = createContext<ToolSettingsContextType | null>(null);

export function ToolSettingsProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const { toast } = useToast();
  const [settings, setSettings] = useState<Map<ToolId, ToolSettings>>(new Map());
  const [isLoading, setIsLoading] = useState(true);

  const fetchAllSettings = async () => {
    if (!user) {
      setIsLoading(false);
      return;
    }

    try {
      const response = await apiRequest("GET", "/api/tool-settings");
      if (!response.ok) {
        throw new Error('Failed to fetch tool settings');
      }
      const allSettings: ToolSettings[] = await response.json();
      const settingsMap = new Map<ToolId, ToolSettings>();
      allSettings.forEach(setting => {
        settingsMap.set(setting.toolId as ToolId, setting);
      });
      
      // Initialize default games settings if they don't exist
      if (!settingsMap.has('games')) {
        try {
          const defaultGamesSettings = {
            hintsEnabled: false, // Global hint toggle (off by default)
            hints: {
              wordle: false,
              crossword: false,
              wordsearch: false,
              sudoku: false,
              mathpuzzle: false,
              memorygame: false,
            },
          };
          const createResponse = await apiRequest("POST", "/api/tool-settings", {
            toolId: 'games',
            settings: defaultGamesSettings,
          });
          if (createResponse.ok) {
            const created: ToolSettings = await createResponse.json();
            settingsMap.set('games', created);
          }
        } catch (err) {
          console.error('Failed to initialize games settings:', err);
        }
      } else {
        // Ensure hints structure exists with defaults
        const gamesSettings = settingsMap.get('games');
        if (gamesSettings) {
          const updatedSettings = { ...gamesSettings.settings };
          if (typeof updatedSettings.hintsEnabled === 'undefined') {
            updatedSettings.hintsEnabled = false;
          }
          if (!updatedSettings.hints || typeof updatedSettings.hints !== 'object') {
            updatedSettings.hints = {
              wordle: false,
              crossword: false,
              wordsearch: false,
              sudoku: false,
              mathpuzzle: false,
              memorygame: false,
              minesweeper: false,
            };
          } else {
            // Ensure all game types exist with defaults
            const gameTypes = ['wordle', 'crossword', 'wordsearch', 'sudoku', 'mathpuzzle', 'memorygame', 'minesweeper'];
            gameTypes.forEach(gameType => {
              if (typeof (updatedSettings.hints as Record<string, unknown>)[gameType] === 'undefined') {
                (updatedSettings.hints as Record<string, unknown>)[gameType] = false;
              }
            });
          }
          // Only update if changes were made
          if (JSON.stringify(gamesSettings.settings) !== JSON.stringify(updatedSettings)) {
            try {
              const updateResponse = await apiRequest("PUT", `/api/tool-settings/games`, {
                settings: updatedSettings,
              });
              if (updateResponse.ok) {
                const updated: ToolSettings = await updateResponse.json();
                settingsMap.set('games', updated);
              }
            } catch (err) {
              console.error('Failed to update games settings with defaults:', err);
            }
          }
        }
      }
      
      setSettings(settingsMap);
    } catch (err) {
      console.error('Failed to fetch tool settings:', err);
      toast({
        title: "Settings Error",
        description: "Failed to load tool settings. Some features may not work correctly.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchAllSettings();
  }, [user]);

  const getSettings = (toolId: ToolId): ToolSettings | undefined => {
    return settings.get(toolId);
  };

  const getSetting = <T,>(toolId: ToolId, key: string, defaultValue?: T): T => {
    const toolSettings = settings.get(toolId);
    if (!toolSettings) return defaultValue as T;
    const value = toolSettings.settings[key] as T | undefined;
    return value ?? (defaultValue as T);
  };

  const updateSettings = async (toolId: ToolId, newSettings: Record<string, unknown>) => {
    if (!user) return;

    try {
      const existing = settings.get(toolId);
      const mergedSettings = existing 
        ? { ...existing.settings, ...newSettings }
        : newSettings;

      let response: Response;
      if (existing) {
        // Update existing settings
        response = await apiRequest(
          "PUT",
          `/api/tool-settings/${toolId}`,
          { settings: mergedSettings }
        );
      } else {
        // Create new settings
        response = await apiRequest(
          "POST",
          "/api/tool-settings",
          { toolId, settings: mergedSettings }
        );
      }

      if (!response.ok) {
        throw new Error('Failed to update tool settings');
      }

      const updated: ToolSettings = await response.json();
      setSettings(prev => {
        const next = new Map(prev);
        next.set(toolId, updated);
        return next;
      });
    } catch (err) {
      console.error('Failed to update tool settings:', err);
      toast({
        title: "Settings Error",
        description: `Failed to update ${toolId} settings. Please try again.`,
        variant: "destructive",
      });
      throw err;
    }
  };

  const setSetting = async <T,>(toolId: ToolId, key: string, value: T) => {
    await updateSettings(toolId, { [key]: value });
  };

  const refreshSettings = async () => {
    await fetchAllSettings();
  };

  return (
    <ToolSettingsContext.Provider
      value={{
        settings,
        isLoading,
        getSettings,
        getSetting,
        updateSettings,
        setSetting,
        refreshSettings,
      }}
    >
      {children}
    </ToolSettingsContext.Provider>
  );
}

export function useToolSettings() {
  const context = useContext(ToolSettingsContext);
  if (!context) {
    throw new Error("useToolSettings must be used within a ToolSettingsProvider");
  }
  return context;
}
