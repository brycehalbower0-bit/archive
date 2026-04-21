import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { useAuth } from "@/contexts/AuthContext";
import { usePreferences } from "@/contexts/PreferencesContext";
import { useGameStats } from "@/hooks/use-game-stats";
import { useGameSession, useStartGameSession, useMakeGameMove, useGetGameHint } from "@/hooks/use-game-session";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { ArrowLeft, Play, Trophy, Flame, CalendarDays, BookOpen, Settings, ChevronDown, ChevronUp } from "lucide-react";
import WordleGame from "@/components/games/WordleGame";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { useQueryClient } from "@tanstack/react-query";
import { api } from "@shared/routes";
import { cn } from "@/lib/utils";
import type { GameType, Difficulty } from "@shared/schema";
import "./WordlePage.css";

interface GameSettings {
  practiceDifficulty: Difficulty;
  hintsEnabled: boolean;
  autoSave: boolean;
}

import { useDocumentTitle } from "@/hooks/useDocumentTitle";

export default function WordlePage() {
  useDocumentTitle("Wordle");
  const [, navigate] = useLocation();
  const { user } = useAuth();
  const { data: stats } = useGameStats();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { uiStyle } = usePreferences();
  const [sessionId, setSessionId] = useState<number | null>(null);
  const [showCompletionDialog, setShowCompletionDialog] = useState(false);
  const [lastGameResult, setLastGameResult] = useState<{ won: boolean; attempts: number } | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);

  const gameType: GameType = 'wordle';
  const gameStats = stats?.find((s: any) => s.gameType === gameType);
  const gameName = 'Wordle';

  // Load settings from localStorage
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
    };
  });

  // Save settings to localStorage
  const updateSetting = <K extends keyof GameSettings>(key: K, value: GameSettings[K]) => {
    const newSettings = { ...settings, [key]: value };
    setSettings(newSettings);
    localStorage.setItem(`gameSettings_${gameType}`, JSON.stringify(newSettings));
  };

  const startGame = useStartGameSession();
  const { data: session, isLoading: sessionLoading } = useGameSession(sessionId);
  const makeMove = useMakeGameMove(gameType);
  const getHint = useGetGameHint();

  // Start game session
  const handleStartGame = (mode: 'daily' | 'practice') => {
    if (!user) return;
    
    const difficulty = mode === 'practice' ? settings.practiceDifficulty : 'medium';
    const puzzleDate = mode === 'daily' ? new Date().toISOString().split('T')[0] : undefined;
    
    startGame.mutate({
      gameType,
      mode,
      difficulty,
      puzzleDate,
    }, {
      onSuccess: (data) => {
        setSessionId(data.id);
      },
    });
  };

  // Handle move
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
          setShowCompletionDialog(true);
        }
      },
    });
  };

  // Handle hint
  const handleHint = async () => {
    if (!sessionId || !settings.hintsEnabled) return;
    getHint.mutate(sessionId);
  };

  // Reset game
  const handleReset = () => {
    setSessionId(null);
    setShowCompletionDialog(false);
    setLastGameResult(null);
  };

  return (
    <div className="wordle-page">
      <div className="wordle-page__inner">
        {/* Header */}
        <div className="wordle-page__header">
          <Button variant="ghost" size="icon" onClick={() => navigate("/")}>
            <ArrowLeft className="icon-xs" />
          </Button>
          <div>
            <h1 className="wordle-page__title">{gameName}</h1>
            <p className="wordle-page__subtitle">
              Guess the hidden word! Each guess reveals which letters are correct, in the wrong position, or not in the word.
            </p>
          </div>
        </div>

        {/* Stats */}
        {gameStats && (
          <div className="wordle-page__stats-grid">
            <Card className={cn(uiStyle === "notebook" && "nb-pasted")}>
              <CardHeader className="card-header-tight">
                <CardTitle className="wordle-page__stat-label">Games Played</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="wordle-page__stat-value">{gameStats.totalGames}</div>
              </CardContent>
            </Card>
            <Card className={cn(uiStyle === "notebook" && "nb-pasted")}>
              <CardHeader className="card-header-tight">
                <CardTitle className="wordle-page__stat-label">
                  <Flame className="icon-xs" />
                  Current Streak
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="wordle-page__stat-value">{gameStats.currentStreak}</div>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="card-header-tight">
                <CardTitle className="wordle-page__stat-label">
                  <Trophy className="icon-xs" />
                  Max Streak
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="wordle-page__stat-value">{gameStats.maxStreak}</div>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="card-header-tight">
                <CardTitle className="wordle-page__stat-label">Win Rate</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="wordle-page__stat-value">
                  {gameStats.totalGames > 0
                    ? Math.round((gameStats.gamesWon / gameStats.totalGames) * 100)
                    : 0}%
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Settings Panel */}
        <Collapsible open={settingsOpen} onOpenChange={setSettingsOpen}>
          <Card className={cn(uiStyle === "notebook" && "nb-pasted")}>
            <CollapsibleTrigger className="wordle-page__settings-trigger">
              <CardHeader className="wordle-page__settings-trigger">
                <CardTitle className="wordle-page__settings-title">
                  <Settings className="icon-sm" />
                  Game Settings
                </CardTitle>
                {settingsOpen ? <ChevronUp className="icon-xs" /> : <ChevronDown className="icon-xs" />}
              </CardHeader>
            </CollapsibleTrigger>
            <CollapsibleContent>
              <CardContent className="wordle-page__settings-content" style={{paddingTop: 0}}>
                <div className="wordle-page__settings-row">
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
                <div className="wordle-page__settings-toggle-row">
                  <div className="wordle-page__settings-toggle-labels">
                    <Label htmlFor="hints-enabled">Hints Enabled</Label>
                    <CardDescription>
                      Allow using hints during gameplay
                    </CardDescription>
                  </div>
                  <Switch
                    id="hints-enabled"
                    checked={settings.hintsEnabled}
                    onCheckedChange={(checked) => updateSetting('hintsEnabled', checked)}
                  />
                </div>
                <div className="wordle-page__settings-toggle-row">
                  <div className="wordle-page__settings-toggle-labels">
                    <Label htmlFor="auto-save">Auto-Save</Label>
                    <CardDescription>
                      Automatically save game progress
                    </CardDescription>
                  </div>
                  <Switch
                    id="auto-save"
                    checked={settings.autoSave}
                    onCheckedChange={(checked) => updateSetting('autoSave', checked)}
                  />
                </div>
              </CardContent>
            </CollapsibleContent>
          </Card>
        </Collapsible>

        {/* Play Options */}
        {!session && (
          <div className="wordle-page__play-grid">
            {/* Daily Mode */}
            <Card className={cn(uiStyle === "notebook" && "nb-pasted nb-photo-corner")}>
              <CardHeader>
                <CardTitle className="wordle-page__play-card-title">
                  <CalendarDays className="icon-sm" />
                  Daily Puzzle
                </CardTitle>
                <CardDescription>
                  Play today's unique puzzle. One puzzle per day!
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Button
                  className="wordle-page__play-button"
                  size="lg"
                  onClick={() => handleStartGame('daily')}
                  disabled={startGame.isPending}
                >
                  <Play className="icon-xs" />
                  Play Daily
                </Button>
              </CardContent>
            </Card>

            {/* Practice Mode */}
            <Card className={cn(uiStyle === "notebook" && "nb-pasted nb-photo-corner")}>
              <CardHeader>
                <CardTitle className="wordle-page__play-card-title">
                  <BookOpen className="icon-sm" />
                  Practice Mode
                </CardTitle>
                <CardDescription>
                  Practice with unlimited random puzzles.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Button
                  className="wordle-page__play-button"
                  size="lg"
                  variant="outline"
                  onClick={() => handleStartGame('practice')}
                  disabled={startGame.isPending}
                >
                  <Play className="icon-xs" />
                  Start Practice
                </Button>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Game Component */}
        {session && (
          <Card className={cn(uiStyle === "notebook" && "nb-pasted")}>
            <CardHeader>
              <div className="wordle-page__game-header">
                <CardTitle>
                  {session.mode === 'daily' ? 'Daily Puzzle' : 'Practice Mode'}
                  {session.difficulty && session.mode === 'practice' && (
                    <Badge variant="outline" className="wordle-page__badge capitalize">{session.difficulty}</Badge>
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
              <WordleGame 
                session={session} 
                onMove={handleMove}
                onHint={settings.hintsEnabled ? handleHint : undefined}
                disabled={session.completed}
              />
            </CardContent>
          </Card>
        )}

        {/* Completion Dialog */}
        <Dialog open={showCompletionDialog} onOpenChange={setShowCompletionDialog}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>
                {lastGameResult?.won ? 'Congratulations!' : 'Game Over'}
              </DialogTitle>
              <DialogDescription>
                {lastGameResult?.won 
                  ? `You solved it in ${lastGameResult.attempts} attempt${lastGameResult.attempts !== 1 ? 's' : ''}!`
                  : 'Better luck next time!'}
              </DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <Button variant="outline" onClick={handleReset}>
                New Game
              </Button>
              <Button onClick={() => {
                setShowCompletionDialog(false);
                handleReset();
              }}>
                Done
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}

