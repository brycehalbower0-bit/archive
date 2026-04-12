import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import type { GameSession } from "@shared/schema";
import { CompletionIndicator } from "./CompletionIndicator";
import "./CrosswordGame.css";

interface CrosswordState {
  grid: (string | null)[][];
  clues: {
    across: Array<{ number: number; clue: string; answer: string; positions: Array<{ row: number; col: number }> }>;
    down: Array<{ number: number; clue: string; answer: string; positions: Array<{ row: number; col: number }> }>;
  };
  userAnswers: Map<string, string>;
  gridSize: number;
}

interface CrosswordMove {
  type: 'fill' | 'clear';
  clueId?: string;
  answer?: string;
  row?: number;
  col?: number;
  letter?: string;
}

interface CrosswordGameProps {
  session: GameSession;
  onMove: (move: unknown) => void;
  onHint?: () => void;
  disabled?: boolean;
}

export default function CrosswordGame({ session, onMove, disabled }: CrosswordGameProps) {
  const rawState = session.state as any;
  // Handle userAnswers - it might be a Map or object from JSON
  const userAnswersMap = rawState.userAnswers instanceof Map
    ? rawState.userAnswers
    : new Map(rawState.userAnswers ? Object.entries(rawState.userAnswers) : []);

  const state: CrosswordState = {
    ...rawState,
    userAnswers: userAnswersMap,
    grid: rawState.grid || [],
    clues: rawState.clues || { across: [], down: [] },
    gridSize: rawState.gridSize || 7,
  };
  const [selectedClue, setSelectedClue] = useState<string | null>(null);
  const [answer, setAnswer] = useState('');

  const handleFill = (clueNumber: number, positions: Array<{ row: number; col: number }>) => {
    if (!answer.trim()) return;

    const clueId = `${clueNumber}-${positions[0].row}-${positions[0].col}`;
    onMove({
      type: 'fill',
      clueId,
      answer: answer.trim().toUpperCase(),
    } as CrosswordMove);

    setAnswer('');
    setSelectedClue(null);
  };

  return (
    <div className="crossword-game">
      <div className="crossword-layout">
        {/* Grid */}
        <div className="crossword-grid-wrapper">
          <div
            className="crossword-grid"
            style={{ gridTemplateColumns: `repeat(${state.gridSize}, minmax(0, 1fr))` }}
          >
            {state.grid.map((row, rowIndex) =>
              row.map((cell, colIndex) => {
                const isBlack = cell === null;
                return (
                  <div
                    key={`${rowIndex}-${colIndex}`}
                    className={`crossword-cell${isBlack ? ' crossword-cell--black' : ''}`}
                  >
                    {cell || ''}
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Clues */}
        <div className="crossword-clues">
          <div>
            <h3 className="crossword-clues__section-title">Across</h3>
            <div className="crossword-clues__list">
              {state.clues.across.map((clue) => {
                const clueId = `${clue.number}-${clue.positions[0].row}-${clue.positions[0].col}`;
                const userAnswer = state.userAnswers.get(clueId);
                const isCorrect = userAnswer === clue.answer;

                return (
                  <Card
                    key={clue.number}
                    className={`crossword-clue-card${selectedClue === clueId ? ' crossword-clue-card--selected' : ''}`}
                    onClick={() => !disabled && !session.completed && setSelectedClue(clueId)}
                  >
                    <div className="crossword-clue-inner">
                      <span className="crossword-clue-number">{clue.number}.</span>
                      <div className="crossword-clue-body">
                        <p className="crossword-clue-text">{clue.clue}</p>
                        {userAnswer && (
                          <Badge variant={isCorrect ? 'default' : 'outline'} className="crossword-clue-badge">
                            {userAnswer}
                          </Badge>
                        )}
                      </div>
                    </div>
                  </Card>
                );
              })}
            </div>
          </div>

          <div>
            <h3 className="crossword-clues__section-title">Down</h3>
            <div className="crossword-clues__list">
              {state.clues.down.map((clue) => {
                const clueId = `${clue.number}-${clue.positions[0].row}-${clue.positions[0].col}`;
                const userAnswer = state.userAnswers.get(clueId);
                const isCorrect = userAnswer === clue.answer;

                return (
                  <Card
                    key={clue.number}
                    className={`crossword-clue-card${selectedClue === clueId ? ' crossword-clue-card--selected' : ''}`}
                    onClick={() => !disabled && !session.completed && setSelectedClue(clueId)}
                  >
                    <div className="crossword-clue-inner">
                      <span className="crossword-clue-number">{clue.number}.</span>
                      <div className="crossword-clue-body">
                        <p className="crossword-clue-text">{clue.clue}</p>
                        {userAnswer && (
                          <Badge variant={isCorrect ? 'default' : 'outline'} className="crossword-clue-badge">
                            {userAnswer}
                          </Badge>
                        )}
                      </div>
                    </div>
                  </Card>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Answer Input */}
      {selectedClue && (
        <div className="crossword-answer-row">
          <Input
            placeholder="Enter answer"
            value={answer}
            onChange={(e) => setAnswer(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && answer.trim()) {
                // Find clue and fill
                const allClues = [...state.clues.across, ...state.clues.down];
                const clue = allClues.find(c => `${c.number}-${c.positions[0].row}-${c.positions[0].col}` === selectedClue);
                if (clue) {
                  handleFill(clue.number, clue.positions);
                }
              }
            }}
            disabled={disabled}
            className="crossword-answer-input"
          />
          <Button
            onClick={() => {
              const allClues = [...state.clues.across, ...state.clues.down];
              const clue = allClues.find(c => `${c.number}-${c.positions[0].row}-${c.positions[0].col}` === selectedClue);
              if (clue) {
                handleFill(clue.number, clue.positions);
              }
            }}
            disabled={disabled || !answer.trim()}
          >
            Submit
          </Button>
        </div>
      )}

      {session.completed && (
        <CompletionIndicator
          won={session.won || false}
          message={session.won ? "Congratulations! You completed the crossword!" : undefined}
          showAnimation={true}
        />
      )}
    </div>
  );
}
