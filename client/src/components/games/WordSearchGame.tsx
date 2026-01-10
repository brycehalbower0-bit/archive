import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import type { GameSession } from "@shared/schema";

interface WordSearchState {
  grid: string[][];
  words: string[];
  foundWords: Set<string>;
  selectedCells: Array<{ row: number; col: number }>;
  gridSize: number;
  allowDiagonal: boolean;
}

interface WordSearchMove {
  type: 'select' | 'deselect' | 'submit';
  row?: number;
  col?: number;
}

interface WordSearchGameProps {
  session: GameSession;
  onMove: (move: unknown) => void;
  onHint?: () => void;
  disabled?: boolean;
}

export default function WordSearchGame({ session, onMove, disabled }: WordSearchGameProps) {
  const rawState = session.state as any;
  // Handle foundWords - it might be a Set, array, or object from JSON
  const foundWordsSet = rawState.foundWords instanceof Set 
    ? rawState.foundWords 
    : new Set(Array.isArray(rawState.foundWords) ? rawState.foundWords : rawState.foundWords ? Object.values(rawState.foundWords) : []);
  
  const state: WordSearchState = {
    ...rawState,
    foundWords: foundWordsSet,
    selectedCells: rawState.selectedCells || [],
    grid: rawState.grid || [],
    words: rawState.words || [],
    gridSize: rawState.gridSize || 10,
    allowDiagonal: rawState.allowDiagonal || false,
  };
  const [selectedCells, setSelectedCells] = useState<Array<{ row: number; col: number }>>([]);

  const handleCellClick = (row: number, col: number) => {
    if (disabled || session.completed) return;
    
    const cell = { row, col };
    const existingIndex = selectedCells.findIndex(c => c.row === row && c.col === col);
    
    if (existingIndex >= 0) {
      // Deselect
      setSelectedCells(prev => prev.filter((_, i) => i !== existingIndex));
      onMove({ type: 'deselect', row, col } as WordSearchMove);
    } else {
      // Select
      const newSelected = [...selectedCells, cell];
      setSelectedCells(newSelected);
      onMove({ type: 'select', row, col } as WordSearchMove);
    }
  };

  const handleSubmit = () => {
    if (selectedCells.length === 0) return;
    onMove({ type: 'submit' } as WordSearchMove);
    setSelectedCells([]);
  };

  const isSelected = (row: number, col: number) => {
    return selectedCells.some(c => c.row === row && c.col === col);
  };

  return (
    <div className="space-y-6">
      {/* Word List */}
      <Card className="p-4">
        <h3 className="font-semibold mb-2">Words to Find:</h3>
        <div className="flex flex-wrap gap-2">
          {state.words.map((word, index) => {
            const isFound = state.foundWords.has(word);
            return (
              <Badge
                key={index}
                variant={isFound ? 'default' : 'outline'}
                className={isFound ? 'bg-green-500' : ''}
              >
                {word}
              </Badge>
            );
          })}
        </div>
      </Card>

      {/* Grid */}
      <div className="flex justify-center">
        <div className="grid gap-1 border-2 border-foreground p-2" style={{ gridTemplateColumns: `repeat(${state.gridSize}, minmax(0, 1fr))` }}>
          {state.grid.map((row, rowIndex) =>
            row.map((letter, colIndex) => {
              const selected = isSelected(rowIndex, colIndex);
              return (
                <button
                  key={`${rowIndex}-${colIndex}`}
                  onClick={() => handleCellClick(rowIndex, colIndex)}
                  disabled={disabled || session.completed}
                  className={`
                    w-10 h-10 border text-center font-bold text-lg
                    ${selected ? 'bg-primary text-primary-foreground' : 'bg-background hover:bg-muted'}
                    cursor-pointer transition-colors
                  `}
                >
                  {letter}
                </button>
              );
            })
          )}
        </div>
      </div>

      {/* Submit Button */}
      {!session.completed && selectedCells.length > 0 && (
        <div className="flex justify-center">
          <Button onClick={handleSubmit} disabled={disabled}>
            Submit Word
          </Button>
        </div>
      )}

      {session.completed && session.won && (
        <div className="text-center text-lg font-semibold text-green-500">
          Congratulations! You found all {state.words.length} words!
        </div>
      )}
    </div>
  );
}
