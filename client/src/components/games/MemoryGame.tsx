import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import type { GameSession } from "@shared/schema";
import { CompletionIndicator } from "./CompletionIndicator";
import "./MemoryGame.css";

interface MemoryGameState {
  sequence: number[];
  userInput: number[];
  currentPosition: number;
  displayTime: number;
  completed: boolean;
  patternComplexity: 'simple' | 'moderate' | 'complex' | 'expert';
  colors: number;
}

interface MemoryGameMove {
  value: number;
}

interface MemoryGameProps {
  session: GameSession;
  onMove: (move: unknown) => void;
  onHint?: () => void;
  disabled?: boolean;
}

export default function MemoryGame({ session, onMove, disabled }: MemoryGameProps) {
  const rawState = session.state as any;
  const state: MemoryGameState = {
    sequence: Array.isArray(rawState.sequence) ? rawState.sequence : [],
    userInput: Array.isArray(rawState.userInput) ? rawState.userInput : [],
    currentPosition: rawState.currentPosition || 0,
    displayTime: rawState.displayTime || 1000,
    completed: rawState.completed || false,
    patternComplexity: rawState.patternComplexity || 'simple',
    colors: rawState.colors || 4,
  };
  const [isDisplaying, setIsDisplaying] = useState(true);
  const [displayIndex, setDisplayIndex] = useState(0);

  // Display sequence
  useEffect(() => {
    if (state.userInput.length === 0 && !session.completed) {
      setIsDisplaying(true);
      setDisplayIndex(0);

      const interval = setInterval(() => {
        setDisplayIndex(prev => {
          if (prev >= state.sequence.length - 1) {
            setIsDisplaying(false);
            clearInterval(interval);
            return prev;
          }
          return prev + 1;
        });
      }, state.displayTime);

      return () => clearInterval(interval);
    }
  }, [state.sequence, state.userInput.length, state.displayTime, session.completed]);

  const handleColorClick = (value: number) => {
    if (disabled || session.completed || isDisplaying) return;

    onMove({ value } as MemoryGameMove);
  };

  const getColorClass = (value: number): string => {
    return `memory-color-${value % 8}`;
  };

  return (
    <div className="memory-game">
      {/* Sequence Display */}
      {isDisplaying && displayIndex < state.sequence.length && (
        <div className="memory-game__sequence-display">
          <div className={`memory-game__sequence-circle ${getColorClass(state.sequence[displayIndex])}`} />
        </div>
      )}

      {/* User Input Area */}
      {!isDisplaying && !session.completed && (
        <div className="memory-game__input-area">
          <p className="memory-game__prompt">
            Repeat the sequence!
          </p>
          <div className="memory-game__buttons">
            {Array.from({ length: state.colors }).map((_, index) => (
              <button
                key={index}
                onClick={() => handleColorClick(index)}
                disabled={disabled || session.completed}
                className={`memory-game__color-btn ${getColorClass(index)}`}
              />
            ))}
          </div>
        </div>
      )}

      {/* Progress */}
      <div className="memory-game__progress">
        <p className="memory-game__progress-text">
          Sequence length: {state.sequence.length}
        </p>
        <p className="memory-game__progress-text">
          Your progress: {state.userInput.length} / {state.sequence.length}
        </p>
      </div>

      {session.completed && (
        <CompletionIndicator
          won={session.won || false}
          message={session.won ? "Congratulations! You remembered the sequence!" : "Game Over! Try again next time."}
          showAnimation={true}
        />
      )}
    </div>
  );
}
