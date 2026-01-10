import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import type { GameSession } from "@shared/schema";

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

  const getColorForValue = (value: number): string => {
    const colors = ['bg-red-500', 'bg-blue-500', 'bg-green-500', 'bg-yellow-500', 'bg-purple-500', 'bg-pink-500', 'bg-orange-500', 'bg-cyan-500'];
    return colors[value % colors.length];
  };

  return (
    <div className="space-y-6">
      {/* Sequence Display */}
      {isDisplaying && displayIndex < state.sequence.length && (
        <div className="flex justify-center">
          <div className={`
            w-32 h-32 rounded-full ${getColorForValue(state.sequence[displayIndex])}
            transition-all duration-300 shadow-lg
          `} />
        </div>
      )}

      {/* User Input Area */}
      {!isDisplaying && !session.completed && (
        <div className="space-y-4">
          <p className="text-center text-lg font-semibold">
            Repeat the sequence!
          </p>
          <div className="flex justify-center gap-4">
            {Array.from({ length: state.colors }).map((_, index) => (
              <button
                key={index}
                onClick={() => handleColorClick(index)}
                disabled={disabled || session.completed}
                className={`
                  w-20 h-20 rounded-full ${getColorForValue(index)}
                  hover:scale-110 transition-transform shadow-lg
                  disabled:opacity-50 disabled:cursor-not-allowed
                `}
              />
            ))}
          </div>
        </div>
      )}

      {/* Progress */}
      <div className="text-center">
        <p className="text-sm text-muted-foreground">
          Sequence length: {state.sequence.length}
        </p>
        <p className="text-sm text-muted-foreground">
          Your progress: {state.userInput.length} / {state.sequence.length}
        </p>
      </div>

      {session.completed && session.won && (
        <div className="text-center text-lg font-semibold text-green-500">
          Congratulations! You remembered the sequence!
        </div>
      )}

      {session.completed && !session.won && (
        <div className="text-center text-lg font-semibold text-red-500">
          Game Over! Try again next time.
        </div>
      )}
    </div>
  );
}
