import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import type { GameSession } from "@shared/schema";
import { CompletionIndicator } from "./CompletionIndicator";
import "./MathPuzzleGame.css";

interface MathPuzzleState {
  equations: Array<{
    left: string;
    right: string;
    answer: number;
    operation?: string;
  }>;
  userAnswers: (number | null)[];
  currentEquation: number;
}

interface MathPuzzleMove {
  answer: number;
  equationIndex: number;
}

interface MathPuzzleGameProps {
  session: GameSession;
  onMove: (move: unknown) => void;
  onHint?: () => void;
  disabled?: boolean;
}

export default function MathPuzzleGame({ session, onMove, disabled }: MathPuzzleGameProps) {
  const rawState = session.state as any;
  const state: MathPuzzleState = {
    equations: Array.isArray(rawState.equations) ? rawState.equations : [],
    userAnswers: Array.isArray(rawState.userAnswers) ? rawState.userAnswers : [],
    currentEquation: rawState.currentEquation || 0,
  };
  const [answers, setAnswers] = useState<Record<number, string>>({});

  const handleAnswerChange = (index: number, value: string) => {
    setAnswers(prev => ({ ...prev, [index]: value }));
  };

  const handleSubmit = (index: number) => {
    const answerStr = answers[index];
    if (!answerStr) return;

    const answer = parseFloat(answerStr);
    if (isNaN(answer)) return;

    onMove({
      answer,
      equationIndex: index,
    } as MathPuzzleMove);

    setAnswers(prev => {
      const next = { ...prev };
      delete next[index];
      return next;
    });
  };

  return (
    <div className="math-puzzle-game">
      <div className="math-puzzle-game__equations">
        {state.equations.map((equation, index) => {
          const userAnswer = state.userAnswers[index];
          const isAnswered = userAnswer !== null && userAnswer !== undefined;
          const isCorrect = isAnswered && Math.abs(userAnswer - equation.answer) < 0.01;

          return (
            <Card key={index} className="math-puzzle-game__card">
              <div className="math-puzzle-equation-row">
                <div className="math-puzzle-equation-left">
                  <div className="math-puzzle-equation-text">
                    {equation.left} = {isAnswered ? userAnswer : '?'}
                  </div>
                  {isCorrect && (
                    <div className="math-puzzle-equation-correct">&#x2713; Correct!</div>
                  )}
                </div>
                {!isAnswered && !session.completed && (
                  <div className="math-puzzle-answer-group">
                    <Input
                      type="number"
                      placeholder="Answer"
                      value={answers[index] || ''}
                      onChange={(e) => handleAnswerChange(index, e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          handleSubmit(index);
                        }
                      }}
                      disabled={disabled}
                      className="math-puzzle-answer-input"
                    />
                    <Button
                      onClick={() => handleSubmit(index)}
                      disabled={disabled || !answers[index]}
                    >
                      Submit
                    </Button>
                  </div>
                )}
              </div>
            </Card>
          );
        })}
      </div>

      {session.completed && (
        <CompletionIndicator
          won={session.won || false}
          message={session.won ? "Congratulations! You solved all equations!" : undefined}
          showAnimation={true}
        />
      )}
    </div>
  );
}
