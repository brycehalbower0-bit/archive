import "./MemoryGamePage.css";
import { useState } from "react";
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
import { ArrowLeft, Play, Trophy, Flame, Target, Settings, ChevronDown, ChevronUp } from "lucide-react";
import MemoryGame from "@/components/games/MemoryGame";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import type { GameType, Difficulty } from "@shared/schema";

interface GameSettings {
  practiceDifficulty: Difficulty;
  hintsEnabled: boolean;
  autoSave: boolean;
}

import { useDocumentTitle } from "@/hooks/useDocumentTitle";

export default function MemoryGamePage() {
  useDocumentTitle("Memory Game");
  const [, navigate] = useLocation();
  const { user } = useAuth();
  const { data: stats } = useGameStats();
  const { toast } = useToast();
  const { uiStyle } = usePreferences();
  const [sessionId, setSessionId] = useState<number | null>(null);
  const [showCompletionDialog, setShowCompletionDialog] = useState(false);
  const [lastGameResult, setLastGameResult] = useState<{ won: boolean; attempts: number } | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);

  const gameType: GameType = 'memorygame';
  const gameStats = stats?.find((s: any) => s.gameType === gameType);
  const gameName = 'Memory Game';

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

  const updateSetting = <K extends keyof GameSettings>(key: K, value: GameSettings[K]) => {
    const newSettings = { ...settings, [key]: value };
    setSettings(newSettings);
    localStorage.setItem(`gameSettings_${gameType}`, JSON.stringify(newSettings));
  };

  const startGame = useStartGameSession();
  const { data: session, isLoading: sessionLoading } = useGameSession(sessionId);
  const makeMove = useMakeGameMove(gameType);
  const getHint = useGetGameHint();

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
    <div className="game-page">
      <div className="game-page__inner">
        <div className="game-page__header">
          <Button variant="ghost" size="icon" onClick={() => navigate("/")}>
            <ArrowLeft className="game-page__back-icon" />
          </Button>
          <div>
            <h1 className="game-page__title">{gameName}</h1>
            <p className="game-page__subtitle">
              Remember and repeat the sequence. Test your memory!
            </p>
          </div>
        </div>

        {gameStats && (
          <div className="game-page__stats-grid">
            <Card>
              <CardHeader className="game-page__stat-card-header">
                <CardTitle className="game-page__stat-label">Games Played</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="game-page__stat-value">{gameStats.totalGames}</div>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="game-page__stat-card-header">
                <CardTitle className="game-page__stat-label">
                  <Flame className="game-page__stat-icon" />
                  Current Streak
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="game-page__stat-value">{gameStats.currentStreak}</div>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="game-page__stat-card-header">
                <CardTitle className="game-page__stat-label">
                  <Trophy className="game-page__stat-icon" />
                  Max Streak
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="game-page__stat-value">{gameStats.maxStreak}</div>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="game-page__stat-card-header">
                <CardTitle className="game-page__stat-label">Win Rate</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="game-page__stat-value">
                  {gameStats.totalGames > 0 ? Math.round((gameStats.gamesWon / gameStats.totalGames) * 100) : 0}%
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        <Collapsible open={settingsOpen} onOpenChange={setSettingsOpen}>
          <Card>
            <CollapsibleTrigger className="game-page__settings-trigger">
              <CardHeader className="game-page__settings-header">
                <CardTitle className="game-page__settings-title">
                  <Settings className="game-page__settings-icon" />
                  Game Settings
                </CardTitle>
                {settingsOpen ? <ChevronUp className="game-page__chevron-icon" /> : <ChevronDown className="game-page__chevron-icon" />}
              </CardHeader>
            </CollapsibleTrigger>
            <CollapsibleContent>
              <CardContent className="game-page__settings-body">
                <div className="game-page__setting-row">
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
                <div className="game-page__setting-toggle">
                  <div className="game-page__setting-toggle-info">
                    <Label htmlFor="hints-enabled">Hints Enabled</Label>
                    <CardDescription>Allow using hints during gameplay</CardDescription>
                  </div>
                  <Switch
                    id="hints-enabled"
                    checked={settings.hintsEnabled}
                    onCheckedChange={(checked) => updateSetting('hintsEnabled', checked)}
                  />
                </div>
                <div className="game-page__setting-toggle">
                  <div className="game-page__setting-toggle-info">
                    <Label htmlFor="auto-save">Auto-Save</Label>
                    <CardDescription>Automatically save game progress</CardDescription>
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

        {!session && (
          <div className="game-page__start-grid">
            <Card>
              <CardHeader>
                <CardTitle className="game-page__start-card-title">
                  <Target className="game-page__settings-icon" />
                  Daily Puzzle
                </CardTitle>
                <CardDescription>Play today's unique puzzle.</CardDescription>
              </CardHeader>
              <CardContent>
                <Button className="game-page__start-button" size="lg" onClick={() => handleStartGame('daily')} disabled={startGame.isPending}>
                  <Play className="game-page__play-icon" />
                  Play Daily
                </Button>
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle className="game-page__start-card-title">
                  <Target className="game-page__settings-icon" />
                  Practice Mode
                </CardTitle>
                <CardDescription>Practice with unlimited puzzles.</CardDescription>
              </CardHeader>
              <CardContent>
                <Button className="game-page__start-button" size="lg" variant="outline" onClick={() => handleStartGame('practice')} disabled={startGame.isPending}>
                  <Play className="game-page__play-icon" />
                  Start Practice
                </Button>
              </CardContent>
            </Card>
          </div>
        )}

        {session && (
          <Card>
            <CardHeader>
              <div className="game-page__play-header">
                <CardTitle>
                  {session.mode === 'daily' ? 'Daily Puzzle' : 'Practice Mode'}
                  {session.difficulty && session.mode === 'practice' && (
                    <Badge variant="outline" className="game-page__badge--ml">{session.difficulty}</Badge>
                  )}
                </CardTitle>
                {!session.completed && (
                  <Button variant="outline" size="sm" onClick={handleReset}>
                    Exit Game
                  </Button>
                )}
              </div>
            </CardHeader>
            <CardContent className={cn(uiStyle === "notebook" && "game-page__content--notebook-z")}>
              <MemoryGame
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
                  ? `You remembered the sequence!`
                  : 'Better luck next time!'}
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
