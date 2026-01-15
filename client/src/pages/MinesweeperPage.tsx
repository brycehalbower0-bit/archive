import { useState } from "react";
import { useLocation } from "wouter";
import { useAuth } from "@/contexts/AuthContext";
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

interface GameSettings {
  practiceDifficulty: Difficulty;
  hintsEnabled: boolean;
  autoSave: boolean;
  // Logical thinking settings
  hiddenNumbersPercentage: number; // 0-100
  ensureWinnable: boolean;
  requireAdvancedLogic: boolean;
  minLogicalSteps: number; // 0 = no requirement
  noObviousMoves: boolean;
  limitedFlags: boolean;
  maxFlags: number; // Maximum flags if limitedFlags is true
  flagPenalty: boolean;
  sequentialReveal: boolean;
}

export default function MinesweeperPage() {
  const [, navigate] = useLocation();
  const { user } = useAuth();
  const { data: stats } = useGameStats();
  const { toast } = useToast();
  const [sessionId, setSessionId] = useState<number | null>(null);
  const [showCompletionDialog, setShowCompletionDialog] = useState(false);
  const [lastGameResult, setLastGameResult] = useState<{ won: boolean; attempts: number } | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);

  const gameType: GameType = 'minesweeper';
  const gameStats = stats?.find(s => s.gameType === gameType);
  const gameName = 'Minesweeper';

  const [settings, setSettings] = useState<GameSettings>(() => {
    if (typeof window !== 'undefined') {
      const stored = localStorage.getItem(`gameSettings_${gameType}`);
      if (stored) {
        try {
          return JSON.parse(stored);
        } catch (e) {
          console.error('Failed to load settings:', e);
        }
      }
    }
    return {
      practiceDifficulty: 'medium',
      hintsEnabled: true,
      autoSave: true,
      // Logical thinking settings defaults
      hiddenNumbersPercentage: 0,
      ensureWinnable: false,
      requireAdvancedLogic: false,
      minLogicalSteps: 0,
      noObviousMoves: false,
      limitedFlags: false,
      maxFlags: 10,
      flagPenalty: false,
      sequentialReveal: false,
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
    // Use adaptive difficulty for practice mode, or user-selected difficulty if no practice history
    const difficulty = mode === 'practice' 
      ? practiceScore.currentDifficulty 
      : 'medium';
    const puzzleDate = mode === 'daily' ? new Date().toISOString().split('T')[0] : undefined;
    
    // Prepare custom settings for Minesweeper logical thinking features
    const customSettings: Record<string, unknown> = {
      hiddenNumbersPercentage: settings.hiddenNumbersPercentage,
      ensureWinnable: settings.ensureWinnable,
      requireAdvancedLogic: settings.requireAdvancedLogic,
      minLogicalSteps: settings.minLogicalSteps,
      noObviousMoves: settings.noObviousMoves,
      limitedFlags: settings.limitedFlags,
      maxFlags: settings.maxFlags,
      flagPenalty: settings.flagPenalty,
      sequentialReveal: settings.sequentialReveal,
    };
    
    startGame.mutate({
      gameType,
      mode,
      difficulty,
      puzzleDate,
      customSettings,
    }, {
      onSuccess: (data) => {
        setSessionId(data.id);
      },
    });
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
    <div className="min-h-screen bg-background p-4 sm:p-8">
      <div className="max-w-4xl mx-auto space-y-6">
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
            <Card><CardHeader className="pb-2"><CardTitle className="text-sm font-medium text-muted-foreground">Games Played</CardTitle></CardHeader><CardContent><div className="text-2xl font-bold">{gameStats.totalGames}</div></CardContent></Card>
            <Card><CardHeader className="pb-2"><CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-1"><Flame className="h-4 w-4" />Current Streak</CardTitle></CardHeader><CardContent><div className="text-2xl font-bold">{gameStats.currentStreak}</div></CardContent></Card>
            <Card><CardHeader className="pb-2"><CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-1"><Trophy className="h-4 w-4" />Max Streak</CardTitle></CardHeader><CardContent><div className="text-2xl font-bold">{gameStats.maxStreak}</div></CardContent></Card>
            <Card><CardHeader className="pb-2"><CardTitle className="text-sm font-medium text-muted-foreground">Win Rate</CardTitle></CardHeader><CardContent><div className="text-2xl font-bold">{gameStats.totalGames > 0 ? Math.round((gameStats.gamesWon / gameStats.totalGames) * 100) : 0}%</div></CardContent></Card>
          </div>
        )}

        <Collapsible open={settingsOpen} onOpenChange={setSettingsOpen}>
          <Card>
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
                <div className="space-y-2">
                  <Label htmlFor="practice-difficulty">Practice Difficulty</Label>
                  <Select
                    value={settings.practiceDifficulty}
                    onValueChange={(value) => updateSetting('practiceDifficulty', value as Difficulty)}
                  >
                    <SelectTrigger id="practice-difficulty">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="easy">Easy</SelectItem>
                      <SelectItem value="medium">Medium</SelectItem>
                      <SelectItem value="hard">Hard</SelectItem>
                      <SelectItem value="expert">Expert</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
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

                {/* Logical Thinking Settings */}
                <div className="border-t pt-4 mt-4">
                  <CardTitle className="text-lg mb-4">Logical Thinking Settings</CardTitle>
                  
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
                          max={settings.practiceDifficulty === 'easy' ? 10 : settings.practiceDifficulty === 'medium' ? 40 : 99}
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
              </CardContent>
            </CollapsibleContent>
          </Card>
        </Collapsible>

        {!session && (
          <div className="grid md:grid-cols-2 gap-6">
            <Card>
              <CardHeader><CardTitle className="flex items-center gap-2"><Target className="h-5 w-5" />Daily Puzzle</CardTitle><CardDescription>Play today's unique puzzle.</CardDescription></CardHeader>
              <CardContent><Button className="w-full" size="lg" onClick={() => handleStartGame('daily')} disabled={startGame.isPending}><Play className="h-4 w-4 mr-2" />Play Daily</Button></CardContent>
            </Card>
            <Card>
              <CardHeader><CardTitle className="flex items-center gap-2"><Target className="h-5 w-5" />Practice Mode</CardTitle><CardDescription>Practice with unlimited puzzles.</CardDescription></CardHeader>
              <CardContent><Button className="w-full" size="lg" variant="outline" onClick={() => handleStartGame('practice')} disabled={startGame.isPending}><Play className="h-4 w-4 mr-2" />Start Practice</Button></CardContent>
            </Card>
          </div>
        )}

        {session && (
          <Card>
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
            <CardContent>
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
