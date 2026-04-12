import { useState, useEffect, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import type { GameSession } from "@shared/schema";
import { BookOpen } from "lucide-react";
import { CompletionIndicator } from "./CompletionIndicator";
import { apiRequest } from "@/lib/queryClient";
import { api } from "@shared/routes";
import "./WordleGame.css";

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
  const [wordDefinition, setWordDefinition] = useState<{ word: string; phonetic?: string; meanings: Array<{ partOfSpeech: string; definitions: Array<{ definition: string; example?: string }>; synonyms?: string[] }> } | null>(null);
  const [loadingDefinition, setLoadingDefinition] = useState(false);
  const [showDefinition, setShowDefinition] = useState(false);

  // Fetch word definition when game completes
  useEffect(() => {
    if (session.completed && state.word && !wordDefinition && !loadingDefinition) {
      setLoadingDefinition(true);
      const fetchDefinition = async () => {
        try {
          const url = api.games.wordDefinition.path.replace(':word', state.word.toLowerCase());
          const res = await apiRequest('GET', url);
          if (res.ok) {
            const def = await res.json();
            setWordDefinition(def);
          }
        } catch (error) {
          console.error('Failed to fetch word definition:', error);
        } finally {
          setLoadingDefinition(false);
        }
      };
      fetchDefinition();
    }
  }, [session.completed, state.word, wordDefinition, loadingDefinition]);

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

  const getKeyClass = (letter: string): string => {
    const feedback = usedLetters.get(letter);
    switch (feedback) {
      case 'correct': return 'wordle-key--correct';
      case 'wrong-position': return 'wordle-key--wrong-position';
      case 'wrong': return 'wordle-key--wrong';
      default: return 'wordle-key--muted';
    }
  };

  const getTileClass = (feedback: LetterFeedback): string => {
    switch (feedback) {
      case 'correct': return 'wordle-tile--correct';
      case 'wrong-position': return 'wordle-tile--wrong-position';
      case 'wrong': return 'wordle-tile--wrong';
      default: return '';
    }
  };

  return (
    <div className="wordle-game">
      {/* Game Grid */}
      <div className="wordle-grid">
        {Array.from({ length: state.maxAttempts }).map((_, rowIndex) => {
          const guess = state.guesses?.[rowIndex] as string | undefined;
          const feedback = state.feedback?.[rowIndex] as LetterFeedback[] | undefined;
          const isCurrentRow = rowIndex === state.guesses?.length;
          const rowValue = isCurrentRow ? currentGuess : guess || '';

          return (
            <div key={rowIndex} className="wordle-grid__row">
              {Array.from({ length: state.wordLength }).map((_, colIndex) => {
                const letter = rowValue[colIndex] || '';
                const tileFeedback = feedback?.[colIndex];
                const isEmpty = !letter && !isCurrentRow;

                let tileClass = 'wordle-tile';
                if (isEmpty) {
                  tileClass += ' wordle-tile--empty';
                } else if (tileFeedback) {
                  tileClass += ` ${getTileClass(tileFeedback)}`;
                }

                return (
                  <div key={colIndex} className={tileClass}>
                    {letter}
                  </div>
                );
              })}
            </div>
          );
        })}
      </div>

      {/* Completion Indicator */}
      {session.completed && (
        <div className="wordle-completion">
          <CompletionIndicator
            won={session.won || false}
            attempts={session.attempts}
            message={session.won
              ? `Congratulations! You won!`
              : `Game Over! The word was: ${state.word}`}
            showAnimation={true}
          />
          {wordDefinition ? (
            <div className="wordle-completion__definition-btn">
              <Button
                variant="outline"
                onClick={() => setShowDefinition(true)}
                style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}
              >
                <BookOpen style={{ width: '1rem', height: '1rem' }} />
                View Definition
              </Button>
            </div>
          ) : loadingDefinition ? (
            <p className="wordle-definition__loading">Loading definition...</p>
          ) : null}
        </div>
      )}

      {/* Word Definition Dialog */}
      <Dialog open={showDefinition} onOpenChange={setShowDefinition}>
        <DialogContent style={{ maxWidth: '42rem', maxHeight: '80vh', overflowY: 'auto' }}>
          <DialogHeader>
            <DialogTitle className="wordle-definition__title">
              <BookOpen style={{ width: '1.25rem', height: '1.25rem' }} />
              {wordDefinition?.word.toUpperCase()}
              {wordDefinition?.phonetic && (
                <span className="wordle-definition__phonetic">
                  {wordDefinition.phonetic}
                </span>
              )}
            </DialogTitle>
          </DialogHeader>
          <DialogDescription className="wordle-definition__meanings">
            {wordDefinition?.meanings.map((meaning, idx) => (
              <div key={idx} className="wordle-definition__meaning">
                <div className="wordle-definition__part-of-speech">
                  <span className="wordle-definition__pos-label">
                    {meaning.partOfSpeech}
                  </span>
                </div>
                <ul className="wordle-definition__list">
                  {meaning.definitions.slice(0, 3).map((def, defIdx) => (
                    <li key={defIdx} className="wordle-definition__list-item">
                      <span className="wordle-definition__def-text">{def.definition}</span>
                      {def.example && (
                        <span className="wordle-definition__example">
                          Example: "{def.example}"
                        </span>
                      )}
                    </li>
                  ))}
                </ul>
                {meaning.synonyms && meaning.synonyms.length > 0 && (
                  <div className="wordle-definition__synonyms">
                    <strong>Synonyms:</strong> {meaning.synonyms.slice(0, 5).join(', ')}
                  </div>
                )}
              </div>
            ))}
          </DialogDescription>
        </DialogContent>
      </Dialog>

      {/* Virtual Keyboard */}
      {!session.completed && (
        <Card className="wordle-keyboard">
          <div className="wordle-keyboard__inner">
            {KEYBOARD_LAYOUT.map((row, rowIndex) => (
              <div key={rowIndex} className="wordle-keyboard__row">
                {row.map((key) => {
                  const isSpecial = key === 'ENTER' || key === 'BACKSPACE';
                  const keyColorClass = key.length === 1 && usedLetters.has(key) ? getKeyClass(key) : '';
                  return (
                    <Button
                      key={key}
                      variant={isSpecial ? 'default' : 'outline'}
                      size="sm"
                      onClick={() => handleKeyPress(key)}
                      disabled={disabled}
                      className={`wordle-key${keyColorClass ? ` ${keyColorClass}` : ''}`}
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
