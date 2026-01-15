import { useState } from "react";
import { useLocation } from "wouter";
import { useAuth } from "@/contexts/AuthContext";
import { usePreferences } from "@/contexts/PreferencesContext";
import { cn } from "@/lib/utils";
import { useGameStats } from "@/hooks/use-game-stats";
import { useGameSession, useStartGameSession, useMakeGameMove, useGetGameHint } from "@/hooks/use-game-session";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { ArrowLeft, Play, Trophy, Flame, Target, Settings, ChevronDown, ChevronUp } from "lucide-react";
import MinesweeperGame from "@/components/games/MinesweeperGame";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import type { GameType, Difficulty } from "@shared/schema";

type MinesweeperPreset = 'beginner' | 'intermediate' | 'advanced' | 'master' | 'custom';

interface GameSettings {
  preset: MinesweeperPreset;
  practiceDifficulty: Difficulty; // Base difficulty for compatibility
  hintsEnabled: boolean;
  autoSave: boolean;
  // Grid settings (for custom preset)
  customRows: number;
  customCols: number;
  customMineCount: number | { min: number; max: number; random: true };
  mineCountRandom: boolean;
  mineCountMin: number;
  mineCountMax: number;
  mineCountHidden: boolean;
  // Gameplay settings
  limitedFlags: boolean;
  maxFlags: number; // Maximum flags if limitedFlags is true
  flagPenalty: boolean;
  sequentialReveal: boolean;
  // Logical thinking settings
  hiddenNumbersPercentage: number; // 0-100
  ensureWinnable: boolean;
  requireAdvancedLogic: boolean;
  minLogicalSteps: number; // 0 = no requirement
  noObviousMoves: boolean;
}

export default function MinesweeperPage() {
  const [, navigate] = useLocation();
  const { user } = useAuth();
  const { uiStyle } = usePreferences();
  const { data: stats } = useGameStats();
  const { toast } = useToast();
  const [sessionId, setSessionId] = useState<number | null>(null);
  const [showCompletionDialog, setShowCompletionDialog] = useState(false);
  const [lastGameResult, setLastGameResult] = useState<{ won: boolean; attempts: number } | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);

  const gameType: GameType = 'minesweeper';
  const gameStats = stats?.find(s => s.gameType === gameType);
  const gameName = 'Minesweeper';

  // Preset configurations
  const presetConfigs: Record<MinesweeperPreset, Partial<GameSettings>> = {
    beginner: {
      customRows: 9,
      customCols: 9,
      customMineCount: 10,
      mineCountRandom: false,
      mineCountMin: 10,
      mineCountMax: 10,
      mineCountHidden: false,
      hiddenNumbersPercentage: 0,
      ensureWinnable: false,
      requireAdvancedLogic: false,
      minLogicalSteps: 0,
      noObviousMoves: false,
      limitedFlags: false,
      maxFlags: 10,
      flagPenalty: false,
      sequentialReveal: false,
    },
    intermediate: {
      customRows: 16,
      customCols: 16,
      customMineCount: 40,
      mineCountRandom: false,
      mineCountMin: 40,
      mineCountMax: 40,
      mineCountHidden: false,
      hiddenNumbersPercentage: 10,
      ensureWinnable: true,
      requireAdvancedLogic: false,
      minLogicalSteps: 5,
      noObviousMoves: false,
      limitedFlags: false,
      maxFlags: 40,
      flagPenalty: false,
      sequentialReveal: false,
    },
    advanced: {
      customRows: 16,
      customCols: 30,
      customMineCount: 99,
      mineCountRandom: false,
      mineCountMin: 99,
      mineCountMax: 99,
      mineCountHidden: false,
      hiddenNumbersPercentage: 25,
      ensureWinnable: true,
      requireAdvancedLogic: true,
      minLogicalSteps: 15,
      noObviousMoves: true,
      limitedFlags: true,
      maxFlags: 80,
      flagPenalty: false,
      sequentialReveal: false,
    },
    master: {
      customRows: 20,
      customCols: 30,
      customMineCount: { min: 140, max: 160, random: true },
      mineCountRandom: true,
      mineCountMin: 140,
      mineCountMax: 160,
      mineCountHidden: true,
      hiddenNumbersPercentage: 50,
      ensureWinnable: true,
      requireAdvancedLogic: true,
      minLogicalSteps: 30,
      noObviousMoves: true,
      limitedFlags: true,
      maxFlags: 100,
      flagPenalty: true,
      sequentialReveal: true,
    },
    custom: {
      customRows: 9,
      customCols: 9,
      customMineCount: 10,
      mineCountRandom: false,
      mineCountMin: 10,
      mineCountMax: 10,
      mineCountHidden: false,
      hiddenNumbersPercentage: 0,
      ensureWinnable: false,
      requireAdvancedLogic: false,
      minLogicalSteps: 0,
      noObviousMoves: false,
      limitedFlags: false,
      maxFlags: 10,
      flagPenalty: false,
      sequentialReveal: false,
    },
  };

  const [settings, setSettings] = useState<GameSettings>(() => {
    if (typeof window !== 'undefined') {
      const stored = localStorage.getItem(`gameSettings_${gameType}`);
      if (stored) {
        try {
          const parsed = JSON.parse(stored);
          // Ensure all required fields are present
          return {
            preset: parsed.preset || 'intermediate',
            practiceDifficulty: parsed.practiceDifficulty || 'medium',
            hintsEnabled: parsed.hintsEnabled !== undefined ? parsed.hintsEnabled : true,
            autoSave: parsed.autoSave !== undefined ? parsed.autoSave : true,
            customRows: parsed.customRows || 16,
            customCols: parsed.customCols || 16,
            customMineCount: parsed.customMineCount || 40,
            mineCountRandom: parsed.mineCountRandom || false,
            mineCountMin: parsed.mineCountMin || 40,
            mineCountMax: parsed.mineCountMax || 40,
            mineCountHidden: parsed.mineCountHidden || false,
            limitedFlags: parsed.limitedFlags || false,
            maxFlags: parsed.maxFlags || 40,
            flagPenalty: parsed.flagPenalty || false,
            sequentialReveal: parsed.sequentialReveal || false,
            hiddenNumbersPercentage: parsed.hiddenNumbersPercentage || 0,
            ensureWinnable: parsed.ensureWinnable || false,
            requireAdvancedLogic: parsed.requireAdvancedLogic || false,
            minLogicalSteps: parsed.minLogicalSteps || 0,
            noObviousMoves: parsed.noObviousMoves || false,
          };
        } catch (e) {
          console.error('Failed to load settings:', e);
        }
      }
    }
    return {
      preset: 'intermediate',
      practiceDifficulty: 'medium',
      hintsEnabled: true,
      autoSave: true,
      customRows: 16,
      customCols: 16,
      customMineCount: 40,
      mineCountRandom: false,
      mineCountMin: 40,
      mineCountMax: 40,
      mineCountHidden: false,
      limitedFlags: false,
      maxFlags: 40,
      flagPenalty: false,
      sequentialReveal: false,
      hiddenNumbersPercentage: 0,
      ensureWinnable: false,
      requireAdvancedLogic: false,
      minLogicalSteps: 0,
      noObviousMoves: false,
    };
  });

  // Practice score tracking for adaptive difficulty
  const [practiceScore, setPracticeScore] = useState<{
    wins: number;
    losses: number;
    currentDifficulty: Difficulty;
  }>(() => {
    if (typeof window !== 'undefined') {
      const stored = localStorage.getItem(`practiceScore_${gameType}`);
      if (stored) {
        try {
          const parsed = JSON.parse(stored);
          return {
            wins: parsed.wins || 0,
            losses: parsed.losses || 0,
            currentDifficulty: parsed.currentDifficulty || settings.practiceDifficulty,
          };
        } catch (e) {
          console.error('Failed to load practice score:', e);
        }
      }
    }
    return {
      wins: 0,
      losses: 0,
      currentDifficulty: settings.practiceDifficulty,
    };
  });

  const updateSetting = <K extends keyof GameSettings>(key: K, value: GameSettings[K]) => {
    const newSettings = { ...settings, [key]: value };
    
    // When practiceDifficulty changes and preset is 'custom', update grid size based on classic difficulty
    if (key === 'practiceDifficulty' && settings.preset === 'custom') {
      const difficultyGridMap: Record<Difficulty, { rows: number; cols: number; mines: number }> = {
        easy: { rows: 9, cols: 9, mines: 10 },
        medium: { rows: 16, cols: 16, mines: 40 },
        hard: { rows: 16, cols: 30, mines: 99 },
        expert: { rows: 20, cols: 30, mines: 150 },
      };
      
      const gridConfig = difficultyGridMap[value as Difficulty];
      if (gridConfig) {
        newSettings.customRows = gridConfig.rows;
        newSettings.customCols = gridConfig.cols;
        newSettings.customMineCount = gridConfig.mines;
        newSettings.mineCountMin = gridConfig.mines;
        newSettings.mineCountMax = gridConfig.mines;
      }
    }
    
    setSettings(newSettings);
    localStorage.setItem(`gameSettings_${gameType}`, JSON.stringify(newSettings));
    
    // Reset practice score difficulty if user changes practice difficulty setting
    if (key === 'practiceDifficulty') {
      setPracticeScore(prev => ({
        ...prev,
        currentDifficulty: value as Difficulty,
      }));
      localStorage.setItem(`practiceScore_${gameType}`, JSON.stringify({
        ...practiceScore,
        currentDifficulty: value as Difficulty,
      }));
    }
  };

  const applyPreset = (preset: MinesweeperPreset) => {
    const presetConfig = presetConfigs[preset];
    
    // Map preset to difficulty for practice mode
    const presetDifficultyMap: Record<MinesweeperPreset, Difficulty> = {
      beginner: 'easy',
      intermediate: 'medium',
      advanced: 'hard',
      master: 'expert',
      custom: settings.practiceDifficulty, // Keep current difficulty for custom
    };
    
    const newSettings: GameSettings = {
      ...settings,
      preset,
      practiceDifficulty: presetDifficultyMap[preset],
      ...presetConfig,
    } as GameSettings;
    
    setSettings(newSettings);
    localStorage.setItem(`gameSettings_${gameType}`, JSON.stringify(newSettings));
    
    // Update practice score difficulty to match preset
    if (preset !== 'custom') {
      const updatedScore = {
        ...practiceScore,
        currentDifficulty: presetDifficultyMap[preset],
      };
      setPracticeScore(updatedScore);
      localStorage.setItem(`practiceScore_${gameType}`, JSON.stringify(updatedScore));
    }
    
    toast({
      title: "Preset Applied",
      description: `${preset.charAt(0).toUpperCase() + preset.slice(1)} preset has been applied.`,
    });
  };

  // Adaptive difficulty calculation for practice mode
  const calculateNextDifficulty = (
    currentDifficulty: Difficulty,
    won: boolean,
    recentWins: number,
    recentLosses: number
  ): Difficulty => {
    const totalRecent = recentWins + recentLosses;
    // Use sliding window of last 5 games for adaptation
    const windowSize = 5;
    const winsToConsider = Math.min(recentWins, windowSize);
    const lossesToConsider = Math.min(recentLosses, windowSize);
    const totalInWindow = winsToConsider + lossesToConsider;
    
    if (totalInWindow < 3) return currentDifficulty; // Need at least 3 games in window
    
    const winRate = winsToConsider / totalInWindow;
    const difficultyOrder: Difficulty[] = ['easy', 'medium', 'hard', 'expert'];
    const currentIndex = difficultyOrder.indexOf(currentDifficulty);
    
    // If win rate > 70% and not already at expert, increase difficulty
    if (winRate > 0.7 && currentIndex < difficultyOrder.length - 1) {
      return difficultyOrder[currentIndex + 1];
    }
    // If win rate < 30% and not already at easy, decrease difficulty
    if (winRate < 0.3 && currentIndex > 0) {
      return difficultyOrder[currentIndex - 1];
    }
    
    return currentDifficulty;
  };

  const startGame = useStartGameSession();
  const { data: session, isLoading: sessionLoading } = useGameSession(sessionId);
  const makeMove = useMakeGameMove(gameType);
  const getHint = useGetGameHint();

  const handleStartGame = (mode: 'daily' | 'practice') => {
    if (!user) return;
    
    // Prepare custom settings for Minesweeper
    const customSettings: Record<string, unknown> = {};
    
    if (mode === 'practice') {
      // Practice mode: Use user-selected settings
      // Map preset to difficulty for API compatibility
      let difficulty: Difficulty;
      let rows: number;
      let cols: number;
      let totalMines: number | { min: number; max: number; random: true };
      
      if (settings.preset === 'custom') {
        // Custom preset: use practiceDifficulty or practiceScore.currentDifficulty
        difficulty = settings.practiceDifficulty || practiceScore.currentDifficulty;
        // Use custom grid settings
        rows = settings.customRows;
        cols = settings.customCols;
        totalMines = settings.mineCountRandom 
          ? { min: settings.mineCountMin, max: settings.mineCountMax, random: true }
          : settings.customMineCount;
      } else {
        // Preset selected: use preset's implied difficulty (ignore practiceScore.currentDifficulty)
        const presetDifficultyMap: Record<MinesweeperPreset, Difficulty> = {
          beginner: 'easy',
          intermediate: 'medium',
          advanced: 'hard',
          master: 'expert',
          custom: 'medium', // Shouldn't reach here, but fallback
        };
        difficulty = presetDifficultyMap[settings.preset];
        
        // Use preset grid sizes
        const presetConfig = presetConfigs[settings.preset];
        rows = presetConfig.customRows!;
        cols = presetConfig.customCols!;
        totalMines = typeof presetConfig.customMineCount === 'object' && presetConfig.customMineCount !== null && 'random' in presetConfig.customMineCount
          ? presetConfig.customMineCount as { min: number; max: number; random: true }
          : presetConfig.customMineCount as number;
      }
      
      customSettings.preset = settings.preset;
      customSettings.rows = rows;
      customSettings.cols = cols;
      customSettings.totalMines = totalMines;
      customSettings.mineCountHidden = settings.mineCountHidden;
      customSettings.hiddenNumbersPercentage = settings.hiddenNumbersPercentage;
      customSettings.ensureWinnable = settings.ensureWinnable;
      customSettings.requireAdvancedLogic = settings.requireAdvancedLogic;
      customSettings.minLogicalSteps = settings.minLogicalSteps;
      customSettings.noObviousMoves = settings.noObviousMoves;
      customSettings.limitedFlags = settings.limitedFlags;
      customSettings.maxFlags = settings.maxFlags;
      customSettings.flagPenalty = settings.flagPenalty;
      customSettings.sequentialReveal = settings.sequentialReveal;
      
      startGame.mutate({
        gameType,
        mode,
        difficulty,
        puzzleDate: undefined,
        customSettings,
      }, {
        onSuccess: (data) => {
          setSessionId(data.id);
        },
      });
    } else {
      // Daily mode: Server will randomly select difficulty and grid size
      // Don't send grid settings - let server choose based on random difficulty
      customSettings.hiddenNumbersPercentage = settings.hiddenNumbersPercentage;
      customSettings.ensureWinnable = settings.ensureWinnable;
      customSettings.requireAdvancedLogic = settings.requireAdvancedLogic;
      customSettings.minLogicalSteps = settings.minLogicalSteps;
      customSettings.noObviousMoves = settings.noObviousMoves;
      customSettings.limitedFlags = settings.limitedFlags;
      customSettings.maxFlags = settings.maxFlags;
      customSettings.flagPenalty = settings.flagPenalty;
      customSettings.sequentialReveal = settings.sequentialReveal;
      
      startGame.mutate({
        gameType,
        mode,
        difficulty: 'medium', // Will be overridden by server's random selection
        puzzleDate: new Date().toISOString().split('T')[0],
        customSettings,
      }, {
        onSuccess: (data) => {
          setSessionId(data.id);
        },
      });
    }
    
  };

  const handleMove = async (move: unknown) => {
    if (!sessionId || !session) return;
    makeMove.mutate({ 
      sessionId, 
      move, 
      currentState: session.state,
      currentAttempts: session.attempts,
      currentGuesses: session.guesses,
      currentSession: session,
    }, {
      onSuccess: async (data) => {
        if (data.won || data.lost) {
          setLastGameResult({ won: data.won, attempts: data.session?.attempts || 0 });
          
          // Update practice score and difficulty for practice mode
          if (session.mode === 'practice') {
            const newWins = practiceScore.wins + (data.won ? 1 : 0);
            const newLosses = practiceScore.losses + (data.lost ? 1 : 0);
            const nextDifficulty = calculateNextDifficulty(
              practiceScore.currentDifficulty,
              data.won || false,
              newWins,
              newLosses
            );
            
            const updatedScore = {
              wins: newWins,
              losses: newLosses,
              currentDifficulty: nextDifficulty,
            };
            
            setPracticeScore(updatedScore);
            localStorage.setItem(`practiceScore_${gameType}`, JSON.stringify(updatedScore));
          }
          
          setShowCompletionDialog(true);
        }
      },
    });
  };

  const handleHint = async () => {
    if (!sessionId || !settings.hintsEnabled) return;
    getHint.mutate(sessionId);
  };

  const handleReset = () => {
    setSessionId(null);
    setShowCompletionDialog(false);
    setLastGameResult(null);
  };

  return (
    <div className={cn(
      "min-h-screen bg-background p-4 sm:p-8",
      uiStyle === "notebook" && "notebook-paper-page"
    )}>
      <div className={cn(
        "max-w-4xl mx-auto space-y-6",
        uiStyle === "notebook" && "notebook-ruled notebook-shadow rounded-xl p-6 bg-card"
      )}>
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={() => navigate("/")}>
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div>
            <h1 className="text-4xl font-bold">{gameName}</h1>
            <p className="text-muted-foreground">
              Reveal all cells without mines. Use numbers to find safe cells!
            </p>
          </div>
        </div>

        {gameStats && (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <Card className={cn(uiStyle === "notebook" && "notebook-shadow")}><CardHeader className="pb-2"><CardTitle className="text-sm font-medium text-muted-foreground">Games Played</CardTitle></CardHeader><CardContent><div className="text-2xl font-bold">{gameStats.totalGames}</div></CardContent></Card>
            <Card className={cn(uiStyle === "notebook" && "notebook-shadow")}><CardHeader className="pb-2"><CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-1"><Flame className="h-4 w-4" />Current Streak</CardTitle></CardHeader><CardContent><div className="text-2xl font-bold">{gameStats.currentStreak}</div></CardContent></Card>
            <Card className={cn(uiStyle === "notebook" && "notebook-shadow")}><CardHeader className="pb-2"><CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-1"><Trophy className="h-4 w-4" />Max Streak</CardTitle></CardHeader><CardContent><div className="text-2xl font-bold">{gameStats.maxStreak}</div></CardContent></Card>
            <Card className={cn(uiStyle === "notebook" && "notebook-shadow")}><CardHeader className="pb-2"><CardTitle className="text-sm font-medium text-muted-foreground">Win Rate</CardTitle></CardHeader><CardContent><div className="text-2xl font-bold">{gameStats.totalGames > 0 ? Math.round((gameStats.gamesWon / gameStats.totalGames) * 100) : 0}%</div></CardContent></Card>
          </div>
        )}

        <Collapsible open={settingsOpen} onOpenChange={setSettingsOpen}>
          <Card className={cn(uiStyle === "notebook" && "notebook-shadow notebook-border")}>
            <CollapsibleTrigger className="w-full">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="flex items-center gap-2">
                  <Settings className="h-5 w-5" />
                  Game Settings
                </CardTitle>
                {settingsOpen ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
              </CardHeader>
            </CollapsibleTrigger>
            <CollapsibleContent>
              <CardContent className="space-y-4 pt-0">
                {/* Preset Selector */}
                <div className="space-y-2">
                  <Label htmlFor="preset">Difficulty Preset</Label>
                  <Select
                    value={settings.preset}
                    onValueChange={(value) => applyPreset(value as MinesweeperPreset)}
                  >
                    <SelectTrigger id="preset">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="beginner">Beginner (9x9, 10 mines)</SelectItem>
                      <SelectItem value="intermediate">Intermediate (16x16, 40 mines)</SelectItem>
                      <SelectItem value="advanced">Advanced (16x30, 99 mines)</SelectItem>
                      <SelectItem value="master">Master (20x30, 140-160 mines, hidden)</SelectItem>
                      <SelectItem value="custom">Custom</SelectItem>
                    </SelectContent>
                  </Select>
                  <CardDescription>Select a preset or choose Custom to configure manually</CardDescription>
                </div>

                {/* General Settings */}
                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label htmlFor="hints-enabled">Hints Enabled</Label>
                    <CardDescription>Allow using hints during gameplay</CardDescription>
                  </div>
                  <Switch
                    id="hints-enabled"
                    checked={settings.hintsEnabled}
                    onCheckedChange={(checked) => updateSetting('hintsEnabled', checked)}
                  />
                </div>
                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label htmlFor="auto-save">Auto-Save</Label>
                    <CardDescription>Automatically save game progress</CardDescription>
                  </div>
                  <Switch
                    id="auto-save"
                    checked={settings.autoSave}
                    onCheckedChange={(checked) => updateSetting('autoSave', checked)}
                  />
                </div>

                {/* Grid Settings (only for custom preset) */}
                {settings.preset === 'custom' && (
                  <div className="border-t pt-4 mt-4">
                    <CardTitle className="text-lg mb-4">Grid Settings</CardTitle>
                    <div className="space-y-4">
                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <Label htmlFor="custom-rows">Rows</Label>
                          <input
                            type="number"
                            id="custom-rows"
                            min="5"
                            max="50"
                            value={settings.customRows}
                            onChange={(e) => updateSetting('customRows', parseInt(e.target.value) || 9)}
                            className="w-full px-3 py-2 border rounded-md"
                          />
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="custom-cols">Columns</Label>
                          <input
                            type="number"
                            id="custom-cols"
                            min="5"
                            max="50"
                            value={settings.customCols}
                            onChange={(e) => updateSetting('customCols', parseInt(e.target.value) || 9)}
                            className="w-full px-3 py-2 border rounded-md"
                          />
                        </div>
                      </div>
                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <Label htmlFor="mine-count-random">Random Mine Count</Label>
                          <Switch
                            id="mine-count-random"
                            checked={settings.mineCountRandom}
                            onCheckedChange={(checked) => updateSetting('mineCountRandom', checked)}
                          />
                        </div>
                        {!settings.mineCountRandom ? (
                          <div className="space-y-2">
                            <Label htmlFor="custom-mine-count">Mine Count</Label>
                            <input
                              type="number"
                              id="custom-mine-count"
                              min="1"
                              max={settings.customRows * settings.customCols - 1}
                              value={typeof settings.customMineCount === 'number' ? settings.customMineCount : 10}
                              onChange={(e) => {
                                const value = parseInt(e.target.value) || 10;
                                updateSetting('customMineCount', value);
                                updateSetting('mineCountMin', value);
                                updateSetting('mineCountMax', value);
                              }}
                              className="w-full px-3 py-2 border rounded-md"
                            />
                          </div>
                        ) : (
                          <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-2">
                              <Label htmlFor="mine-count-min">Min Mines</Label>
                              <input
                                type="number"
                                id="mine-count-min"
                                min="1"
                                max={settings.customRows * settings.customCols - 1}
                                value={settings.mineCountMin}
                                onChange={(e) => {
                                  const value = parseInt(e.target.value) || 1;
                                  updateSetting('mineCountMin', value);
                                  updateSetting('customMineCount', { min: value, max: settings.mineCountMax, random: true });
                                }}
                                className="w-full px-3 py-2 border rounded-md"
                              />
                            </div>
                            <div className="space-y-2">
                              <Label htmlFor="mine-count-max">Max Mines</Label>
                              <input
                                type="number"
                                id="mine-count-max"
                                min="1"
                                max={settings.customRows * settings.customCols - 1}
                                value={settings.mineCountMax}
                                onChange={(e) => {
                                  const value = parseInt(e.target.value) || 1;
                                  updateSetting('mineCountMax', value);
                                  updateSetting('customMineCount', { min: settings.mineCountMin, max: value, random: true });
                                }}
                                className="w-full px-3 py-2 border rounded-md"
                              />
                            </div>
                          </div>
                        )}
                        <div className="flex items-center justify-between">
                          <div className="space-y-0.5">
                            <Label htmlFor="mine-count-hidden">Hide Mine Count</Label>
                            <CardDescription>Hide the mine count from display</CardDescription>
                          </div>
                          <Switch
                            id="mine-count-hidden"
                            checked={settings.mineCountHidden}
                            onCheckedChange={(checked) => updateSetting('mineCountHidden', checked)}
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* Gameplay Settings */}
                <div className="border-t pt-4 mt-4">
                  <CardTitle className="text-lg mb-4">Gameplay Settings</CardTitle>
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <div className="space-y-0.5">
                        <Label htmlFor="limited-flags">Limited Flags</Label>
                        <CardDescription>Limit the number of flags you can place</CardDescription>
                      </div>
                      <Switch
                        id="limited-flags"
                        checked={settings.limitedFlags}
                        onCheckedChange={(checked) => updateSetting('limitedFlags', checked)}
                      />
                    </div>

                    {settings.limitedFlags && (
                      <div className="space-y-2">
                        <Label htmlFor="max-flags">Maximum Flags</Label>
                        <input
                          type="number"
                          id="max-flags"
                          min="1"
                          max={settings.customRows * settings.customCols}
                          value={settings.maxFlags}
                          onChange={(e) => updateSetting('maxFlags', parseInt(e.target.value) || 10)}
                          className="w-full px-3 py-2 border rounded-md"
                        />
                      </div>
                    )}

                    <div className="flex items-center justify-between">
                      <div className="space-y-0.5">
                        <Label htmlFor="flag-penalty">Flag Penalty</Label>
                        <CardDescription>Lose game if you flag incorrectly</CardDescription>
                      </div>
                      <Switch
                        id="flag-penalty"
                        checked={settings.flagPenalty}
                        onCheckedChange={(checked) => updateSetting('flagPenalty', checked)}
                      />
                    </div>

                    <div className="flex items-center justify-between">
                      <div className="space-y-0.5">
                        <Label htmlFor="sequential-reveal">Sequential Reveal</Label>
                        <CardDescription>Only reveal cells adjacent to revealed cells</CardDescription>
                      </div>
                      <Switch
                        id="sequential-reveal"
                        checked={settings.sequentialReveal}
                        onCheckedChange={(checked) => updateSetting('sequentialReveal', checked)}
                      />
                    </div>
                  </div>
                </div>

                {/* Logic Settings */}
                <div className="border-t pt-4 mt-4">
                  <CardTitle className="text-lg mb-4">Logic Settings</CardTitle>
                  
                  <div className="space-y-4">
                    <div className="space-y-2">
                      <Label htmlFor="hidden-numbers">Hidden Numbers Percentage</Label>
                      <div className="flex items-center gap-4">
                        <input
                          type="range"
                          id="hidden-numbers"
                          min="0"
                          max="100"
                          value={settings.hiddenNumbersPercentage}
                          onChange={(e) => updateSetting('hiddenNumbersPercentage', parseInt(e.target.value))}
                          className="flex-1"
                        />
                        <span className="text-sm font-medium w-12">{settings.hiddenNumbersPercentage}%</span>
                      </div>
                      <CardDescription>Percentage of number tiles that show "??" instead of numbers</CardDescription>
                    </div>

                    <div className="flex items-center justify-between">
                      <div className="space-y-0.5">
                        <Label htmlFor="ensure-winnable">Ensure Winnable</Label>
                        <CardDescription>Guarantee puzzle can be solved with pure logic</CardDescription>
                      </div>
                      <Switch
                        id="ensure-winnable"
                        checked={settings.ensureWinnable}
                        onCheckedChange={(checked) => updateSetting('ensureWinnable', checked)}
                      />
                    </div>

                    <div className="flex items-center justify-between">
                      <div className="space-y-0.5">
                        <Label htmlFor="require-advanced">Require Advanced Logic</Label>
                        <CardDescription>Force puzzles requiring advanced patterns</CardDescription>
                      </div>
                      <Switch
                        id="require-advanced"
                        checked={settings.requireAdvancedLogic}
                        onCheckedChange={(checked) => updateSetting('requireAdvancedLogic', checked)}
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="min-logical-steps">Minimum Logical Steps</Label>
                      <input
                        type="number"
                        id="min-logical-steps"
                        min="0"
                        max="1000"
                        value={settings.minLogicalSteps}
                        onChange={(e) => updateSetting('minLogicalSteps', parseInt(e.target.value) || 0)}
                        className="w-full px-3 py-2 border rounded-md"
                      />
                      <CardDescription>Minimum deduction steps required (0 = no requirement)</CardDescription>
                    </div>

                    <div className="flex items-center justify-between">
                      <div className="space-y-0.5">
                        <Label htmlFor="no-obvious">No Obvious Moves</Label>
                        <CardDescription>Remove immediately solvable cells</CardDescription>
                      </div>
                      <Switch
                        id="no-obvious"
                        checked={settings.noObviousMoves}
                        onCheckedChange={(checked) => updateSetting('noObviousMoves', checked)}
                      />
                    </div>
                  </div>
                </div>
              </CardContent>
            </CollapsibleContent>
          </Card>
        </Collapsible>

        {!session && (
          <div className="grid md:grid-cols-2 gap-6">
            <Card className={cn(
              uiStyle === "notebook" && "notebook-shadow notebook-border"
            )}>
              <CardHeader><CardTitle className="flex items-center gap-2"><Target className="h-5 w-5" />Daily Puzzle</CardTitle><CardDescription>Play today's unique puzzle.</CardDescription></CardHeader>
              <CardContent><Button className="w-full" size="lg" onClick={() => handleStartGame('daily')} disabled={startGame.isPending}><Play className="h-4 w-4 mr-2" />Play Daily</Button></CardContent>
            </Card>
            <Card className={cn(
              uiStyle === "notebook" && "notebook-shadow notebook-border"
            )}>
              <CardHeader><CardTitle className="flex items-center gap-2"><Target className="h-5 w-5" />Practice Mode</CardTitle><CardDescription>Practice with unlimited puzzles.</CardDescription></CardHeader>
              <CardContent><Button className="w-full" size="lg" variant="outline" onClick={() => handleStartGame('practice')} disabled={startGame.isPending}><Play className="h-4 w-4 mr-2" />Start Practice</Button></CardContent>
            </Card>
          </div>
        )}

        {session && (
          <Card className={cn(
            uiStyle === "notebook" && "notebook-shadow notebook-border"
          )}>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle>
                  {session.mode === 'daily' ? 'Daily Puzzle' : 'Practice Mode'}
                  {session.difficulty && session.mode === 'practice' && (
                    <Badge variant="outline" className="ml-2 capitalize">{session.difficulty}</Badge>
                  )}
                </CardTitle>
                {!session.completed && (
                  <Button variant="outline" size="sm" onClick={handleReset}>
                    Exit Game
                  </Button>
                )}
              </div>
            </CardHeader>
            <CardContent className={cn(
              uiStyle === "notebook" && "relative z-10"
            )}>
              <MinesweeperGame 
                session={session} 
                onMove={handleMove}
                onHint={settings.hintsEnabled ? handleHint : undefined}
                disabled={session.completed}
              />
            </CardContent>
          </Card>
        )}

        <Dialog open={showCompletionDialog} onOpenChange={setShowCompletionDialog}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{lastGameResult?.won ? 'Congratulations!' : 'Game Over'}</DialogTitle>
              <DialogDescription>
                {lastGameResult?.won 
                  ? `You cleared the minefield!`
                  : 'You hit a mine! Better luck next time!'}
              </DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <Button variant="outline" onClick={handleReset}>New Game</Button>
              <Button onClick={() => { setShowCompletionDialog(false); handleReset(); }}>Done</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}
