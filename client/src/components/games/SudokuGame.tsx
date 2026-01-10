import { useState } from "react";
import { Button } from "@/components/ui/button";
import type { GameSession } from "@shared/schema";

interface SudokuState {
  grid: (number | null)[][];
  solution: number[][];
  givenNumbers: number;
  initialGrid: (number | null)[][];
  userGrid: (number | null)[][];
}

interface SudokuMove {
  row: number;
  col: number;
  value: number | null;
}

interface SudokuGameProps {
  session: GameSession;
  onMove: (move: unknown) => void;
  onHint?: () => void;
  disabled?: boolean;
}

export default function SudokuGame({ session, onMove, disabled }: SudokuGameProps) {
  const rawState = session.state as any;
  const state: SudokuState = {
    grid: Array.isArray(rawState.grid) ? rawState.grid : Array(9).fill(null).map(() => Array(9).fill(null)),
    solution: Array.isArray(rawState.solution) ? rawState.solution : Array(9).fill(null).map(() => Array(9).fill(0)),
    givenNumbers: rawState.givenNumbers || 36,
    initialGrid: Array.isArray(rawState.initialGrid) ? rawState.initialGrid : Array(9).fill(null).map(() => Array(9).fill(null)),
    userGrid: Array.isArray(rawState.userGrid) ? rawState.userGrid : (Array.isArray(rawState.initialGrid) ? rawState.initialGrid : Array(9).fill(null).map(() => Array(9).fill(null))),
  };
  const [selectedCell, setSelectedCell] = useState<{ row: number; col: number } | null>(null);

  const handleCellClick = (row: number, col: number) => {
    if (disabled || session.completed) return;
    if (state.initialGrid[row][col] !== null) return; // Cannot change initial cells
    setSelectedCell({ row, col });
  };

  const handleNumberInput = (value: number | null) => {
    if (!selectedCell || disabled || session.completed) return;
    
    onMove({
      row: selectedCell.row,
      col: selectedCell.col,
      value,
    } as SudokuMove);
    
    setSelectedCell(null);
  };

  return (
    <div className="space-y-6">
      {/* Sudoku Grid */}
      <div className="flex justify-center">
        <div className="grid grid-cols-9 gap-1 border-4 border-foreground p-2">
          {Array.from({ length: 81 }).map((_, index) => {
            const row = Math.floor(index / 9);
            const col = index % 9;
            const value = state.userGrid[row][col];
            const isInitial = state.initialGrid[row][col] !== null;
            const isSelected = selectedCell?.row === row && selectedCell?.col === col;
            const boxRow = Math.floor(row / 3);
            const boxCol = Math.floor(col / 3);
            const isBoxBorder = (row % 3 === 0) || (col % 3 === 0);

            return (
              <button
                key={index}
                onClick={() => handleCellClick(row, col)}
                disabled={disabled || isInitial || session.completed}
                className={`
                  w-10 h-10 border text-center font-bold text-lg
                  ${isInitial ? 'bg-muted font-bold' : 'bg-background hover:bg-muted cursor-pointer'}
                  ${isSelected ? 'ring-2 ring-primary' : ''}
                  ${isBoxBorder ? 'border-2 border-foreground' : 'border-border'}
                `}
              >
                {value || ''}
              </button>
            );
          })}
        </div>
      </div>

      {/* Number Pad */}
      {!session.completed && selectedCell && (
        <div className="flex justify-center gap-2">
          {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((num) => (
            <Button
              key={num}
              variant="outline"
              size="lg"
              onClick={() => handleNumberInput(num)}
              disabled={disabled}
              className="w-12 h-12 text-lg"
            >
              {num}
            </Button>
          ))}
          <Button
            variant="outline"
            size="lg"
            onClick={() => handleNumberInput(null)}
            disabled={disabled}
            className="w-12 h-12"
          >
            Clear
          </Button>
        </div>
      )}

      {session.completed && session.won && (
        <div className="text-center text-lg font-semibold text-green-500">
          Congratulations! You completed the Sudoku puzzle!
        </div>
      )}
    </div>
  );
}
