import { useState, useEffect, useMemo } from "react";
import { useLocation } from "wouter";
import { motion } from "framer-motion";
import { useAuth } from "@/contexts/AuthContext";
import { useToolSettings } from "@/contexts/ToolSettingsContext";
import { useGameSession, useStartGameSession, useMakeGameMove, useGetGameHint } from "@/hooks/use-game-session";
import { useCompleteGauntletGame, useCurrentGauntlet } from "@/hooks/use-daily-gauntlet";
import { useWebSocket } from "@/hooks/use-websocket";
import { useQueryClient } from "@tanstack/react-query";
import { api } from "@shared/routes";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Loader2, HelpCircle, X, RefreshCw, TrendingUp, TrendingDown } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import type { GameType, Difficulty } from "@shared/schema";
import { smoothSpring } from "@/lib/motion-presets";
import WordleGame from "./WordleGame";
import CrosswordGame from "./CrosswordGame";
import WordSearchGame from "./WordSearchGame";
import SudokuGame from "./SudokuGame";
import MathPuzzleGame from "./MathPuzzleGame";
import MemoryGame from "./MemoryGame";
import MinesweeperGame from "./MinesweeperGame";
import { GameTimer } from "./GameTimer";
import { BlobBackground } from "@/components/ui/organic-shapes";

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
  
  // Initialize practice score lazily using a function (loaded from localStorage)
  const [practiceScore, setPracticeScore] = useState(() => {
    if (mode === 'practice' && typeof window !== 'undefined') {
      try {
        const stored = localStorage.getItem(`practiceScore_${gameType}`);
        if (stored) {
          const parsed = JSON.parse(stored);
          const validDifficulties: Difficulty[] = ['easy', 'medium', 'hard', 'expert'];
          const validDifficulty = validDifficulties.includes(parsed.currentDifficulty) 
            ? parsed.currentDifficulty 
            : difficulty;
          return { 
            wins: typeof parsed.wins === 'number' ? parsed.wins : 0,
            losses: typeof parsed.losses === 'number' ? parsed.losses : 0,
            currentDifficulty: validDifficulty
          };
        }
      } catch (e) {
        console.error('Failed to load practice score:', e);
      }
    }
    return { wins: 0, losses: 0, currentDifficulty: difficulty };
  });
  const [showCompletionDialog, setShowCompletionDialog] = useState(false);
  const [lastGameResult, setLastGameResult] = useState<{ won: boolean; attempts: number } | null>(null);
  const [isTransitioning, setIsTransitioning] = useState(false);
  
  const queryClient = useQueryClient();
  const startGame = useStartGameSession();
  const { data: session, isLoading: sessionLoading, refetch: refetchSession } = useGameSession(sessionId);
  const makeMove = useMakeGameMove(gameType);
  const getHint = useGetGameHint();
  const completeGauntletGame = useCompleteGauntletGame();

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

  // WebSocket connection for real-time game updates
  const { isConnected: wsConnected } = useWebSocket({
    sessionId,
    enabled: !!sessionId && !!user && !session?.completed,
    onGameStateUpdate: (data) => {
      // Update session when game state changes via WebSocket
      if (data?.session) {
        queryClient.setQueryData(
          [api.games.sessions.get.path, sessionId],
          data.session
        );
        // Refetch to ensure consistency
        refetchSession();
      }
    },
    onGameCompleted: (data) => {
      // Handle game completion from WebSocket
      if (sessionId && data) {
        refetchSession().then(() => {
          // Trigger completion dialog for practice mode
          if (mode === 'practice' && data.won) {
            setLastGameResult({ won: data.won, attempts: data.attempts });
            const newWins = practiceScore.wins + 1;
            const newLosses = practiceScore.losses;
            const nextDifficulty = calculateNextDifficulty(
              practiceScore.currentDifficulty,
              data.won,
              newWins,
              newLosses
            );
            setPracticeScore({ wins: newWins, losses: newLosses, currentDifficulty: nextDifficulty });
            setShowCompletionDialog(true);
          }
        });
      }
    },
    onHintReceived: (hint) => {
      // Receive hint via WebSocket
      if (hint) {
        setHint(hint);
        setShowHintDialog(true);
      }
    },
    onError: (error) => {
      console.error('[GameContainer] WebSocket error:', error);
      // Don't show error toast - WebSocket is optional enhancement
    },
  });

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
    ? gauntlet.games.find((g: { order: number; puzzleId: string }) => g.order === gameOrder)?.puzzleId
    : undefined;

  // Reload practice score when mode/gameType changes (but not on initial mount)
  useEffect(() => {
    if (mode === 'practice' && typeof window !== 'undefined') {
      try {
        const stored = localStorage.getItem(`practiceScore_${gameType}`);
        if (stored) {
          const parsed = JSON.parse(stored);
          const validDifficulties: Difficulty[] = ['easy', 'medium', 'hard', 'expert'];
          const validDifficulty = validDifficulties.includes(parsed.currentDifficulty) 
            ? parsed.currentDifficulty 
            : difficulty;
          setPracticeScore(prev => ({
            wins: typeof parsed.wins === 'number' ? parsed.wins : prev.wins,
            losses: typeof parsed.losses === 'number' ? parsed.losses : prev.losses,
            currentDifficulty: validDifficulty
          }));
        }
      } catch (e) {
        console.error('Failed to load practice score:', e);
      }
    }
  }, [mode, gameType, difficulty]); // Reload when switching game type or mode
  
  // Save practice score to localStorage whenever it changes
  useEffect(() => {
    if (mode === 'practice' && typeof window !== 'undefined') {
      try {
        localStorage.setItem(`practiceScore_${gameType}`, JSON.stringify(practiceScore));
      } catch (e) {
        console.error('Failed to save practice score:', e);
      }
    }
  }, [practiceScore, mode, gameType]);

  // Start game session on mount
  useEffect(() => {
    // For gauntlet mode, wait for gauntlet to load
    if (mode === 'gauntlet' && gauntletLoading) {
      return;
    }

    // Don't start new game if completion dialog is showing or transitioning
    if (showCompletionDialog || isTransitioning) {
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
        setIsTransitioning(false);
        // Close completion dialog when new game successfully starts
        if (mode === 'practice' && showCompletionDialog) {
          setShowCompletionDialog(false);
          setLastGameResult(null);
        }
      },
      });
    }
  }, [user, gameType, mode, difficulty, puzzleDate, gauntletPuzzleId, gauntletLoading, practiceScore.currentDifficulty, sessionId, startGame.isPending, startGame.isSuccess, showCompletionDialog, isTransitioning]);

  const handleMove = async (move: unknown) => {
    if (!sessionId || !session) return;
    
    makeMove.mutate({ 
      sessionId, 
      move, 
      currentState: session.state,
      currentAttempts: session.attempts,
      currentGuesses: session.guesses,
    }, {
      onSuccess: async (data) => {
        if ((data.won ?? false) || (data.lost ?? false)) {
          // If in practice mode, show completion dialog and allow next game
          if (mode === 'practice') {
            const won = data.won ?? false;
            const attempts = data.session?.attempts ?? 0;
            setLastGameResult({ won, attempts });
            const newWins = won ? practiceScore.wins + 1 : practiceScore.wins;
            const newLosses = (data.lost ?? false) ? practiceScore.losses + 1 : practiceScore.losses;
            const nextDifficulty = calculateNextDifficulty(
              practiceScore.currentDifficulty,
              won,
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
              won: data.won ?? false,
              attempts: data.session?.attempts ?? 0,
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
    // Keep dialog open during transition, just show loading state
    setIsTransitioning(true);
    
    // Reset session ID and clear query cache to trigger new game generation
    setSessionId(null);
    queryClient.removeQueries({ queryKey: [api.games.sessions.get.path] });
    
    // Don't close dialog immediately - wait for new game to start
    // The dialog will close automatically when the new game is ready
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
      case 'minesweeper':
        return <MinesweeperGame {...commonProps} />;
      default:
        return <div>Game not implemented</div>;
    }
  };

  if (sessionLoading || startGame.isPending || !session || (mode === 'gauntlet' && gauntletLoading) || isTransitioning) {
    return (
      <div className="min-h-screen flex items-center justify-center texture-paper texture-noise relative overflow-hidden">
        <BlobBackground
          width={400}
          height={400}
          color="hsl(var(--primary))"
          opacity={0.03}
          className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2"
        />
        <div className="text-center space-y-4 relative z-10">
          <motion.div
            animate={{ rotate: 360 }}
            transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
          >
            <Loader2 className="h-8 w-8 text-primary mx-auto" />
          </motion.div>
          {isTransitioning && mode === 'practice' && (
            <motion.p
              className="text-muted-foreground"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.2 }}
            >
              Starting next practice game...
            </motion.p>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background p-4 sm:p-8 texture-noise relative overflow-hidden">
      <BlobBackground
        width={500}
        height={500}
        color="hsl(var(--primary))"
        opacity={0.02}
        className="absolute top-0 right-0 -translate-y-1/2 translate-x-1/2"
      />
      <BlobBackground
        width={400}
        height={400}
        color="hsl(var(--primary))"
        opacity={0.015}
        className="absolute bottom-0 left-0 translate-y-1/2 -translate-x-1/2"
      />
      <div className="max-w-6xl mx-auto space-y-6 relative z-10">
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
        <div className="texture-paper rounded-2xl p-4 sm:p-6">
          {renderGame()}
        </div>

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
          <Dialog open={showCompletionDialog} onOpenChange={(open) => {
            // Prevent closing during transition
            if (!isTransitioning) {
              setShowCompletionDialog(open);
            }
          }}>
            <DialogContent className="sm:max-w-md">
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2">
                  {isTransitioning ? (
                    <>
                      <Loader2 className="h-5 w-5 animate-spin text-primary" />
                      Starting Next Game...
                    </>
                  ) : lastGameResult?.won ? (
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
                  {isTransitioning ? (
                    `Preparing ${gameType.charAt(0).toUpperCase() + gameType.slice(1)} at ${practiceScore.currentDifficulty} difficulty...`
                  ) : lastGameResult?.won ? (
                    `Great job! You completed this practice game in ${lastGameResult.attempts} attempt${lastGameResult.attempts !== 1 ? 's' : ''}.`
                  ) : (
                    'Keep practicing! You\'ll get it next time.'
                  )}
                </DialogDescription>
              </DialogHeader>
              {!isTransitioning && (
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
              )}
              {isTransitioning && (
                <div className="py-8 flex flex-col items-center justify-center space-y-4">
                  <Loader2 className="h-12 w-12 animate-spin text-primary" />
                  <div className="text-center space-y-2">
                    <p className="font-medium">Loading next game...</p>
                    <p className="text-sm text-muted-foreground capitalize">
                      {gameType} • {practiceScore.currentDifficulty} difficulty
                    </p>
                  </div>
                </div>
              )}
              <DialogFooter className="flex gap-2">
                <Button 
                  variant="outline" 
                  onClick={handleExitPractice}
                  disabled={isTransitioning}
                >
                  Exit Practice
                </Button>
                <Button 
                  onClick={handleNextPracticeGame} 
                  className="flex items-center gap-2"
                  disabled={isTransitioning || startGame.isPending}
                >
                  {isTransitioning ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Starting...
                    </>
                  ) : (
                    <>
                      <RefreshCw className="h-4 w-4" />
                      Next Game
                    </>
                  )}
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        )}
      </div>
    </div>
  );
}
