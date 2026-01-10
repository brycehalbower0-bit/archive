import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { useAuth } from "@/contexts/AuthContext";
import { useGameSession, useStartGameSession, useMakeGameMove, useGetGameHint } from "@/hooks/use-game-session";
import { useCompleteGauntletGame, useCurrentGauntlet } from "@/hooks/use-daily-gauntlet";
import { useQueryClient } from "@tanstack/react-query";
import { api } from "@shared/routes";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Loader2, HelpCircle, X } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import type { GameType, Difficulty } from "@shared/schema";
import WordleGame from "./WordleGame";
import CrosswordGame from "./CrosswordGame";
import WordSearchGame from "./WordSearchGame";
import SudokuGame from "./SudokuGame";
import MathPuzzleGame from "./MathPuzzleGame";
import MemoryGame from "./MemoryGame";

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
  const [sessionId, setSessionId] = useState<number | null>(null);
  const [showHintDialog, setShowHintDialog] = useState(false);
  const [hint, setHint] = useState<unknown>(null);
  
  const queryClient = useQueryClient();
  const startGame = useStartGameSession();
  const { data: session, isLoading: sessionLoading } = useGameSession(sessionId);
  const makeMove = useMakeGameMove();
  const getHint = useGetGameHint();
  const completeGauntletGame = useCompleteGauntletGame();

  // Get gauntlet puzzle ID if in gauntlet mode
  const { data: gauntlet, isLoading: gauntletLoading } = useCurrentGauntlet();
  const gauntletPuzzleId = mode === 'gauntlet' && gauntletId !== undefined && gameOrder !== undefined && gauntlet
    ? gauntlet.games.find(g => g.order === gameOrder)?.puzzleId
    : undefined;

  // Start game session on mount
  useEffect(() => {
    // For gauntlet mode, wait for gauntlet to load
    if (mode === 'gauntlet' && gauntletLoading) {
      return;
    }

    if (user && !sessionId && !startGame.isPending && !startGame.isSuccess) {
      const date = mode === 'daily' ? (puzzleDate || new Date().toISOString().split('T')[0]) : undefined;
      const puzzleId = mode === 'gauntlet' ? gauntletPuzzleId : undefined;
      
      startGame.mutate({
        gameType,
        mode,
        difficulty,
        puzzleDate: date,
        puzzleId,
      }, {
        onSuccess: (data) => {
          setSessionId(data.id);
        },
      });
    }
  }, [user, gameType, mode, difficulty, puzzleDate, gauntletPuzzleId, gauntletLoading]);

  const handleMove = async (move: unknown) => {
    if (!sessionId) return;
    
    makeMove.mutate({ sessionId, move }, {
      onSuccess: async (data) => {
        if (data.won || data.lost) {
          // If in gauntlet mode, update gauntlet completion
          if (mode === 'gauntlet' && gauntletId !== undefined && gameOrder !== undefined) {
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
            });
          } else {
            // Navigate back to games page
            setTimeout(() => {
              navigate("/games");
            }, 2000);
          }
        }
      },
    });
  };

  const handleHint = async () => {
    if (!sessionId) return;
    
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
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={handleHint}
              disabled={session.completed || getHint.isPending}
            >
              <HelpCircle className="h-4 w-4 mr-2" />
              Hint
            </Button>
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
      </div>
    </div>
  );
}
