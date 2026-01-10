import { useState, useEffect, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import type { GameSession } from "@shared/schema";
import { CheckCircle2, XCircle } from "lucide-react";

type LetterFeedback = 'correct' | 'wrong-position' | 'wrong';

interface WordleState {
  word: string;
  guesses: string[];
  feedback: LetterFeedback[][];
  maxAttempts: number;
  wordLength: number;
}

interface WordleMove {
  word: string;
}

interface WordleGameProps {
  session: GameSession;
  onMove: (move: unknown) => void;
  onHint?: () => void;
  disabled?: boolean;
}

const KEYBOARD_LAYOUT = [
  ['Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P'],
  ['A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L'],
  ['ENTER', 'Z', 'X', 'C', 'V', 'B', 'N', 'M', 'BACKSPACE'],
];

export default function WordleGame({ session, onMove, onHint, disabled }: WordleGameProps) {
  const rawState = session.state as any;
  const state: WordleState = {
    word: rawState.word || '',
    guesses: Array.isArray(rawState.guesses) ? rawState.guesses.map((g: unknown) => typeof g === 'string' ? g : String(g)) : [],
    feedback: Array.isArray(rawState.feedback) ? rawState.feedback : [],
    maxAttempts: rawState.maxAttempts || 6,
    wordLength: rawState.wordLength || 5,
  };
  const [currentGuess, setCurrentGuess] = useState('');
  const [usedLetters, setUsedLetters] = useState<Map<string, LetterFeedback>>(new Map());

  // Update used letters from feedback
  useEffect(() => {
    const letters = new Map<string, LetterFeedback>();
    if (state.feedback && state.guesses) {
      state.guesses.forEach((guess, guessIndex) => {
        const feedbackRow = state.feedback[guessIndex];
        if (feedbackRow) {
          const guessStr = typeof guess === 'string' ? guess : String(guess);
          guessStr.split('').forEach((letter, i) => {
            const currentFeedback = letters.get(letter);
            const newFeedback = feedbackRow[i];
            // Keep the best feedback (correct > wrong-position > wrong)
            if (!currentFeedback || 
                (newFeedback === 'correct') ||
                (newFeedback === 'wrong-position' && currentFeedback === 'wrong')) {
              letters.set(letter, newFeedback);
            }
          });
        }
      });
    }
    setUsedLetters(letters);
  }, [state.feedback, state.guesses]);

  const handleKeyPress = useCallback((key: string) => {
    if (disabled || session.completed) return;

    if (key === 'ENTER') {
      if (currentGuess.length === state.wordLength) {
        onMove({ word: currentGuess } as WordleMove);
        setCurrentGuess('');
      }
    } else if (key === 'BACKSPACE') {
      setCurrentGuess(prev => prev.slice(0, -1));
    } else if (currentGuess.length < state.wordLength) {
      setCurrentGuess(prev => prev + key.toUpperCase());
    }
  }, [currentGuess, state.wordLength, onMove, disabled, session.completed]);

  // Keyboard event handler
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Enter' && currentGuess.length === state.wordLength) {
        handleKeyPress('ENTER');
      } else if (e.key === 'Backspace') {
        handleKeyPress('BACKSPACE');
      } else if (/^[a-zA-Z]$/.test(e.key)) {
        handleKeyPress(e.key.toUpperCase());
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [currentGuess, state.wordLength, handleKeyPress]);

  const getLetterColor = (letter: string): string => {
    const feedback = usedLetters.get(letter);
    switch (feedback) {
      case 'correct':
        return 'bg-green-500 text-white';
      case 'wrong-position':
        return 'bg-yellow-500 text-white';
      case 'wrong':
        return 'bg-gray-500 text-white';
      default:
        return 'bg-muted';
    }
  };

  const getTileColor = (feedback: LetterFeedback): string => {
    switch (feedback) {
      case 'correct':
        return 'bg-green-500 text-white border-green-600';
      case 'wrong-position':
        return 'bg-yellow-500 text-white border-yellow-600';
      case 'wrong':
        return 'bg-gray-500 text-white border-gray-600';
      default:
        return 'bg-background border-border';
    }
  };

  return (
    <div className="space-y-6">
      {/* Game Grid */}
      <div className="flex flex-col items-center gap-2">
        {Array.from({ length: state.maxAttempts }).map((_, rowIndex) => {
          const guess = state.guesses?.[rowIndex] as string | undefined;
          const feedback = state.feedback?.[rowIndex] as LetterFeedback[] | undefined;
          const isCurrentRow = rowIndex === state.guesses?.length;
          const rowValue = isCurrentRow ? currentGuess : guess || '';

          return (
            <div key={rowIndex} className="flex gap-2">
              {Array.from({ length: state.wordLength }).map((_, colIndex) => {
                const letter = rowValue[colIndex] || '';
                const tileFeedback = feedback?.[colIndex];
                const isEmpty = !letter && !isCurrentRow;
                
                return (
                  <div
                    key={colIndex}
                    className={`
                      w-14 h-14 border-2 rounded-md flex items-center justify-center text-2xl font-bold
                      ${isEmpty ? 'border-muted bg-muted/50' : tileFeedback ? getTileColor(tileFeedback) : 'border-border bg-background'}
                      transition-all duration-300
                    `}
                  >
                    {letter}
                  </div>
                );
              })}
            </div>
          );
        })}
      </div>

      {/* Status Message */}
      {session.completed && (
        <div className="flex items-center justify-center gap-2">
          {session.won ? (
            <>
              <CheckCircle2 className="h-5 w-5 text-green-500" />
              <p className="text-lg font-semibold text-green-500">
                Congratulations! You won in {session.attempts} attempt{session.attempts !== 1 ? 's' : ''}!
              </p>
            </>
          ) : (
            <>
              <XCircle className="h-5 w-5 text-red-500" />
              <p className="text-lg font-semibold text-red-500">
                Game Over! The word was: {state.word}
              </p>
            </>
          )}
        </div>
      )}

      {/* Virtual Keyboard */}
      {!session.completed && (
        <Card className="p-4">
          <div className="flex flex-col gap-2">
            {KEYBOARD_LAYOUT.map((row, rowIndex) => (
              <div key={rowIndex} className="flex gap-1 justify-center">
                {row.map((key) => {
                  const isSpecial = key === 'ENTER' || key === 'BACKSPACE';
                  return (
                    <Button
                      key={key}
                      variant={isSpecial ? 'default' : 'outline'}
                      size="sm"
                      onClick={() => handleKeyPress(key)}
                      disabled={disabled}
                      className={`
                        min-w-[40px] h-10
                        ${key.length === 1 && usedLetters.has(key) ? getLetterColor(key) : ''}
                      `}
                    >
                      {key === 'BACKSPACE' ? '⌫' : key}
                    </Button>
                  );
                })}
              </div>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
}
