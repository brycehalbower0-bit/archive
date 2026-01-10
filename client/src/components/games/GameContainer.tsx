import { useState, useEffect, useMemo } from "react";
import { useLocation } from "wouter";
import { useAuth } from "@/contexts/AuthContext";
import { useToolSettings } from "@/contexts/ToolSettingsContext";
import { useGameSession, useStartGameSession, useMakeGameMove, useGetGameHint } from "@/hooks/use-game-session";
import { useCompleteGauntletGame, useCurrentGauntlet } from "@/hooks/use-daily-gauntlet";
import { useQueryClient } from "@tanstack/react-query";
import { api } from "@shared/routes";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Loader2, HelpCircle, X, RefreshCw, TrendingUp, TrendingDown } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import type { GameType, Difficulty } from "@shared/schema";
import WordleGame from "./WordleGame";
import CrosswordGame from "./CrosswordGame";
import WordSearchGame from "./WordSearchGame";
import SudokuGame from "./SudokuGame";
import MathPuzzleGame from "./MathPuzzleGame";
import MemoryGame from "./MemoryGame";
import { GameTimer } from "./GameTimer";

interface GameContainerProps {
  gameType: GameType;
  mode: 'daily' | 'practice' | 'gauntlet';
  difficulty?: Difficulty;
  puzzleDate?: string;
  gauntletId?: number;
  gameOrder?: number;
}

export default function GameContainer({ 
  gameType, 
  mode, 
  difficulty = 'medium',
  puzzleDate,
  gauntletId,
  gameOrder
}: GameContainerProps) {
  const { user } = useAuth();
  const { toast } = useToast();
  const [, navigate] = useLocation();
  const { getSetting } = useToolSettings();
  const [sessionId, setSessionId] = useState<number | null>(null);
  const [showHintDialog, setShowHintDialog] = useState(false);
  const [hint, setHint] = useState<unknown>(null);
  const [practiceScore, setPracticeScore] = useState({ wins: 0, losses: 0, currentDifficulty: difficulty });
  const [showCompletionDialog, setShowCompletionDialog] = useState(false);
  const [lastGameResult, setLastGameResult] = useState<{ won: boolean; attempts: number } | null>(null);
  
  const queryClient = useQueryClient();
  const startGame = useStartGameSession();
  const { data: session, isLoading: sessionLoading } = useGameSession(sessionId);
  const makeMove = useMakeGameMove();
  const getHint = useGetGameHint();
  const completeGauntletGame = useCompleteGauntletGame();

  // Check if hints are enabled for this game type (default: false)
  const hintsEnabled = useMemo(() => {
    const gameHints = getSetting<Record<string, boolean>>('games', 'hints', {});
    const globalHintsEnabled = getSetting<boolean>('games', 'hintsEnabled', false);
    
    // Check if this specific game has a per-game setting
    if (gameHints && typeof gameHints[gameType] === 'boolean') {
      return gameHints[gameType];
    }
    
    // Otherwise use global setting (default: false)
    return globalHintsEnabled ?? false;
  }, [getSetting, gameType]);

  // Get gauntlet puzzle ID if in gauntlet mode
  const { data: gauntlet, isLoading: gauntletLoading } = useCurrentGauntlet();
  const gauntletPuzzleId = mode === 'gauntlet' && gauntletId !== undefined && gameOrder !== undefined && gauntlet
    ? gauntlet.games.find(g => g.order === gameOrder)?.puzzleId
    : undefined;

  // Initialize practice score from URL difficulty (only on mount or when difficulty changes externally)
  useEffect(() => {
    if (mode === 'practice') {
      setPracticeScore(prev => ({ ...prev, currentDifficulty: difficulty }));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, difficulty]); // Only depend on mode and difficulty, not practiceScore to avoid infinite loop

  // Start game session on mount
  useEffect(() => {
    // For gauntlet mode, wait for gauntlet to load
    if (mode === 'gauntlet' && gauntletLoading) {
      return;
    }

    // Don't start new game if completion dialog is showing (user might click "Next Game")
    if (showCompletionDialog) {
      return;
    }

    // In practice mode, use the adaptive difficulty from practiceScore
    const effectiveDifficulty = mode === 'practice' ? practiceScore.currentDifficulty : difficulty;

    if (user && !sessionId && !startGame.isPending && !startGame.isSuccess) {
      const date = mode === 'daily' ? (puzzleDate || new Date().toISOString().split('T')[0]) : undefined;
      const puzzleId = mode === 'gauntlet' ? gauntletPuzzleId : undefined;
      
      startGame.mutate({
        gameType,
        mode,
        difficulty: effectiveDifficulty,
        puzzleDate: date,
        puzzleId,
      }, {
        onSuccess: (data) => {
          setSessionId(data.id);
        },
      });
    }
  }, [user, gameType, mode, difficulty, puzzleDate, gauntletPuzzleId, gauntletLoading, practiceScore.currentDifficulty, sessionId, startGame.isPending, startGame.isSuccess, showCompletionDialog]);

  // Adaptive difficulty calculation for practice mode
  const calculateNextDifficulty = (currentDifficulty: Difficulty, won: boolean, recentWins: number, recentLosses: number): Difficulty => {
    if (mode !== 'practice') return currentDifficulty;
    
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

  const handleMove = async (move: unknown) => {
    if (!sessionId) return;
    
    makeMove.mutate({ sessionId, move }, {
      onSuccess: async (data) => {
        if (data.won || data.lost) {
          // If in practice mode, show completion dialog and allow next game
          if (mode === 'practice') {
            setLastGameResult({ won: data.won, attempts: data.session.attempts });
            const newWins = data.won ? practiceScore.wins + 1 : practiceScore.wins;
            const newLosses = data.lost ? practiceScore.losses + 1 : practiceScore.losses;
            const nextDifficulty = calculateNextDifficulty(
              practiceScore.currentDifficulty,
              data.won,
              newWins,
              newLosses
            );
            setPracticeScore({ wins: newWins, losses: newLosses, currentDifficulty: nextDifficulty });
            setShowCompletionDialog(true);
          } else if (mode === 'gauntlet' && gauntletId !== undefined && gameOrder !== undefined) {
            // If in gauntlet mode, update gauntlet completion
            completeGauntletGame.mutate({
              gauntletId,
              gameOrder,
              won: data.won,
              attempts: data.session.attempts,
            }, {
              onSuccess: () => {
                // Navigate back to gauntlet page
                setTimeout(() => {
                  navigate("/games/gauntlet");
                }, 2000);
              },
              onError: (error) => {
                toast({
                  title: "Error",
                  description: error instanceof Error ? error.message : "Failed to update gauntlet",
                  variant: "destructive",
                });
              },
            });
          } else {
            // Daily mode: Navigate back to games page
            setTimeout(() => {
              navigate("/games");
            }, 2000);
          }
        }
      },
      onError: (error) => {
        toast({
          title: "Move Failed",
          description: error instanceof Error ? error.message : "Failed to make move",
          variant: "destructive",
        });
      },
    });
  };

  const handleNextPracticeGame = () => {
    setShowCompletionDialog(false);
    setLastGameResult(null);
    setSessionId(null); // Reset session ID to trigger new game generation
    
    // Update URL with new difficulty and trigger re-render
    const nextDifficulty = practiceScore.currentDifficulty;
    const newUrl = `/games/${gameType}?mode=practice&difficulty=${nextDifficulty}`;
    navigate(newUrl, { replace: true });
    
    // Small delay to ensure state is reset before starting new game
    setTimeout(() => {
      // The useEffect will pick up the change and start a new game
      queryClient.invalidateQueries({ queryKey: [api.games.sessions.get.path] });
    }, 100);
  };

  const handleExitPractice = () => {
    setShowCompletionDialog(false);
    navigate("/games");
  };

  const handleHint = async () => {
    if (!sessionId || !hintsEnabled) return;
    
    getHint.mutate(sessionId, {
      onSuccess: (data) => {
        setHint(data.hint);
        setShowHintDialog(true);
      },
    });
  };

  const renderGame = () => {
    if (!session) return null;

    const commonProps = {
      session,
      onMove: handleMove,
      onHint: handleHint,
      disabled: session.completed,
    };

    switch (gameType) {
      case 'wordle':
        return <WordleGame {...commonProps} />;
      case 'crossword':
        return <CrosswordGame {...commonProps} />;
      case 'wordsearch':
        return <WordSearchGame {...commonProps} />;
      case 'sudoku':
        return <SudokuGame {...commonProps} />;
      case 'mathpuzzle':
        return <MathPuzzleGame {...commonProps} />;
      case 'memorygame':
        return <MemoryGame {...commonProps} />;
      default:
        return <div>Game not implemented</div>;
    }
  };

  if (sessionLoading || startGame.isPending || !session || (mode === 'gauntlet' && gauntletLoading)) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background p-4 sm:p-8">
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold">{gameType.charAt(0).toUpperCase() + gameType.slice(1)}</h1>
            <p className="text-muted-foreground">
              {mode === 'daily' ? 'Daily Puzzle' : mode === 'practice' ? 'Practice Mode' : 'Daily Gauntlet'}
            </p>
          </div>
          <div className="flex items-center gap-3">
            {session && <GameTimer session={session} />}
            <div className="flex gap-2">
              {hintsEnabled && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleHint}
                  disabled={session.completed || getHint.isPending}
                >
                  <HelpCircle className="h-4 w-4 mr-2" />
                  Hint
                </Button>
              )}
              <Button
                variant="outline"
                size="sm"
                onClick={() => navigate("/games")}
              >
                <X className="h-4 w-4 mr-2" />
                Exit
              </Button>
            </div>
          </div>
        </div>

        {/* Game Component */}
        {renderGame()}

        {/* Hint Dialog */}
        <Dialog open={showHintDialog} onOpenChange={setShowHintDialog}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Hint</DialogTitle>
              <DialogDescription>
                {typeof hint === 'string' ? hint : JSON.stringify(hint)}
              </DialogDescription>
            </DialogHeader>
          </DialogContent>
        </Dialog>

        {/* Practice Mode Completion Dialog */}
        {mode === 'practice' && (
          <Dialog open={showCompletionDialog} onOpenChange={setShowCompletionDialog}>
            <DialogContent>
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2">
                  {lastGameResult?.won ? (
                    <>
                      <TrendingUp className="h-5 w-5 text-green-500" />
                      Practice Game Completed!
                    </>
                  ) : (
                    <>
                      <TrendingDown className="h-5 w-5 text-orange-500" />
                      Practice Game Finished
                    </>
                  )}
                </DialogTitle>
                <DialogDescription>
                  {lastGameResult?.won 
                    ? `Great job! You completed this practice game in ${lastGameResult.attempts} attempt${lastGameResult.attempts !== 1 ? 's' : ''}.`
                    : 'Keep practicing! You\'ll get it next time.'}
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-4 py-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="p-3 rounded-lg border bg-muted/30">
                    <div className="text-sm text-muted-foreground">Practice Score</div>
                    <div className="text-2xl font-bold">{practiceScore.wins}W / {practiceScore.losses}L</div>
                  </div>
                  <div className="p-3 rounded-lg border bg-muted/30">
                    <div className="text-sm text-muted-foreground">Next Difficulty</div>
                    <div className="text-2xl font-bold capitalize flex items-center gap-2">
                      {practiceScore.currentDifficulty}
                      {(() => {
                        const difficultyOrder: Difficulty[] = ['easy', 'medium', 'hard', 'expert'];
                        const currentIdx = difficultyOrder.indexOf(difficulty);
                        const nextIdx = difficultyOrder.indexOf(practiceScore.currentDifficulty);
                        if (nextIdx > currentIdx) {
                          return <TrendingUp className="h-4 w-4 text-green-500" />;
                        } else if (nextIdx < currentIdx) {
                          return <TrendingDown className="h-4 w-4 text-orange-500" />;
                        }
                        return null;
                      })()}
                    </div>
                  </div>
                </div>
                {(() => {
                  const difficultyOrder: Difficulty[] = ['easy', 'medium', 'hard', 'expert'];
                  const currentIdx = difficultyOrder.indexOf(difficulty);
                  const nextIdx = difficultyOrder.indexOf(practiceScore.currentDifficulty);
                  if (nextIdx > currentIdx) {
                    return (
                      <div className="text-sm text-muted-foreground p-2 rounded bg-green-500/10 border border-green-500/20">
                        Difficulty increased based on your performance!
                      </div>
                    );
                  } else if (nextIdx < currentIdx) {
                    return (
                      <div className="text-sm text-muted-foreground p-2 rounded bg-orange-500/10 border border-orange-500/20">
                        Difficulty adjusted to help you improve.
                      </div>
                    );
                  }
                  return null;
                })()}
              </div>
              <DialogFooter className="flex gap-2">
                <Button variant="outline" onClick={handleExitPractice}>
                  Exit Practice
                </Button>
                <Button onClick={handleNextPracticeGame} className="flex items-center gap-2">
                  <RefreshCw className="h-4 w-4" />
                  Next Game
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        )}
      </div>
    </div>
  );
}
