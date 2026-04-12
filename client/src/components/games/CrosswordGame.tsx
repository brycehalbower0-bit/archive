import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import type { GameSession } from "@shared/schema";
import { CompletionIndicator } from "./CompletionIndicator";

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
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Grid */}
        <div className="lg:col-span-2">
          <div className="grid gap-1 border-2 border-foreground p-2" style={{ gridTemplateColumns: `repeat(${state.gridSize}, minmax(0, 1fr))` }}>
            {state.grid.map((row, rowIndex) =>
              row.map((cell, colIndex) => {
                const isBlack = cell === null;
                return (
                  <div
                    key={`${rowIndex}-${colIndex}`}
                    className={`
                      w-8 h-8 border text-center text-sm
                      ${isBlack ? 'bg-foreground' : 'bg-background border-border'}
                    `}
                  >
                    {cell || ''}
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Clues */}
        <div className="space-y-4">
          <div>
            <h3 className="font-semibold mb-2">Across</h3>
            <div className="space-y-2">
              {state.clues.across.map((clue) => {
                const clueId = `${clue.number}-${clue.positions[0].row}-${clue.positions[0].col}`;
                const userAnswer = state.userAnswers.get(clueId);
                const isCorrect = userAnswer === clue.answer;

                return (
                  <Card 
                    key={clue.number} 
                    className={`p-3 cursor-pointer transition-colors ${selectedClue === clueId ? 'bg-primary/10 border-primary' : 'hover:bg-muted/50'}`}
                    onClick={() => !disabled && !session.completed && setSelectedClue(clueId)}
                  >
                    <div className="flex items-start gap-2">
                      <span className="font-bold">{clue.number}.</span>
                      <div className="flex-1">
                        <p className="text-sm">{clue.clue}</p>
                        {userAnswer && (
                          <Badge variant={isCorrect ? 'default' : 'outline'} className="mt-1">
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
            <h3 className="font-semibold mb-2">Down</h3>
            <div className="space-y-2">
              {state.clues.down.map((clue) => {
                const clueId = `${clue.number}-${clue.positions[0].row}-${clue.positions[0].col}`;
                const userAnswer = state.userAnswers.get(clueId);
                const isCorrect = userAnswer === clue.answer;

                return (
                  <Card 
                    key={clue.number} 
                    className={`p-3 cursor-pointer transition-colors ${selectedClue === clueId ? 'bg-primary/10 border-primary' : 'hover:bg-muted/50'}`}
                    onClick={() => !disabled && !session.completed && setSelectedClue(clueId)}
                  >
                    <div className="flex items-start gap-2">
                      <span className="font-bold">{clue.number}.</span>
                      <div className="flex-1">
                        <p className="text-sm">{clue.clue}</p>
                        {userAnswer && (
                          <Badge variant={isCorrect ? 'default' : 'outline'} className="mt-1">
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
        <div className="flex gap-2">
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
            className="max-w-xs"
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
