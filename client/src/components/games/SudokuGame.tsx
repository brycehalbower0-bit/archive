import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import type { GameSession } from "@shared/schema";
import { CompletionIndicator } from "./CompletionIndicator";

interface SudokuState {
  grid: (number | null)[][];
  givenNumbers: number;
  initialGrid: (number | null)[][];
  userGrid: (number | null)[][];
  // Note: solution is NOT included in client state to prevent cheating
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
  
  // Ensure proper initialization and synchronization
  const initialGrid = Array.isArray(rawState.initialGrid) 
    ? rawState.initialGrid.map((row: (number | null)[]) => Array.isArray(row) ? [...row] : Array(9).fill(null))
    : Array(9).fill(null).map(() => Array(9).fill(null));
  
  const userGrid = Array.isArray(rawState.userGrid)
    ? rawState.userGrid.map((row: (number | null)[]) => Array.isArray(row) ? [...row] : Array(9).fill(null))
    : initialGrid.map((row: (number | null)[]) => [...row]);
  
  // Ensure userGrid is properly initialized from initialGrid if needed
  for (let i = 0; i < 9; i++) {
    for (let j = 0; j < 9; j++) {
      if (initialGrid[i]?.[j] !== null && userGrid[i]?.[j] === null) {
        userGrid[i][j] = initialGrid[i][j];
      }
    }
  }
  
  const state: SudokuState = {
    grid: Array.isArray(rawState.grid) ? rawState.grid : initialGrid.map((row: number[]) => [...row]),
    givenNumbers: rawState.givenNumbers || 36,
    initialGrid,
    userGrid,
  };
  const [selectedCell, setSelectedCell] = useState<{ row: number; col: number } | null>(null);

  // Keyboard input handler
  useEffect(() => {
    if (disabled || session.completed || !selectedCell) return;

    const handleKeyPress = (e: KeyboardEvent) => {
      const key = e.key;
      
      // Number keys 1-9
      if (key >= '1' && key <= '9') {
        e.preventDefault();
        const num = parseInt(key);
        handleNumberInput(num);
      }
      
      // Delete or Backspace to clear
      if (key === 'Delete' || key === 'Backspace') {
        e.preventDefault();
        handleNumberInput(null);
      }
      
      // Arrow keys to move selection (move to next empty cell, not just non-initial)
      if (key === 'ArrowUp') {
        e.preventDefault();
        for (let newRow = selectedCell.row - 1; newRow >= 0; newRow--) {
          if (state.initialGrid[newRow]?.[selectedCell.col] === null) {
            setSelectedCell({ row: newRow, col: selectedCell.col });
            return;
          }
        }
        // Wrap around to bottom if no empty cell found above
        for (let newRow = 8; newRow > selectedCell.row; newRow--) {
          if (state.initialGrid[newRow]?.[selectedCell.col] === null) {
            setSelectedCell({ row: newRow, col: selectedCell.col });
            return;
          }
        }
      }
      if (key === 'ArrowDown') {
        e.preventDefault();
        for (let newRow = selectedCell.row + 1; newRow < 9; newRow++) {
          if (state.initialGrid[newRow]?.[selectedCell.col] === null) {
            setSelectedCell({ row: newRow, col: selectedCell.col });
            return;
          }
        }
        // Wrap around to top if no empty cell found below
        for (let newRow = 0; newRow < selectedCell.row; newRow++) {
          if (state.initialGrid[newRow]?.[selectedCell.col] === null) {
            setSelectedCell({ row: newRow, col: selectedCell.col });
            return;
          }
        }
      }
      if (key === 'ArrowLeft') {
        e.preventDefault();
        for (let newCol = selectedCell.col - 1; newCol >= 0; newCol--) {
          if (state.initialGrid[selectedCell.row]?.[newCol] === null) {
            setSelectedCell({ row: selectedCell.row, col: newCol });
            return;
          }
        }
        // Wrap around to right if no empty cell found to the left
        for (let newCol = 8; newCol > selectedCell.col; newCol--) {
          if (state.initialGrid[selectedCell.row]?.[newCol] === null) {
            setSelectedCell({ row: selectedCell.row, col: newCol });
            return;
          }
        }
      }
      if (key === 'ArrowRight') {
        e.preventDefault();
        for (let newCol = selectedCell.col + 1; newCol < 9; newCol++) {
          if (state.initialGrid[selectedCell.row]?.[newCol] === null) {
            setSelectedCell({ row: selectedCell.row, col: newCol });
            return;
          }
        }
        // Wrap around to left if no empty cell found to the right
        for (let newCol = 0; newCol < selectedCell.col; newCol++) {
          if (state.initialGrid[selectedCell.row]?.[newCol] === null) {
            setSelectedCell({ row: selectedCell.row, col: newCol });
            return;
          }
        }
      }
    };

    window.addEventListener('keydown', handleKeyPress);
    return () => window.removeEventListener('keydown', handleKeyPress);
  }, [selectedCell, disabled, session.completed, state.initialGrid]);

  const handleCellClick = (row: number, col: number) => {
    if (disabled || session.completed) return;
    if (state.initialGrid[row]?.[col] !== null) return; // Cannot change initial cells
    setSelectedCell({ row, col });
  };

  const handleNumberInput = (value: number | null) => {
    if (!selectedCell || disabled || session.completed) return;
    
    onMove({
      row: selectedCell.row,
      col: selectedCell.col,
      value,
    } as SudokuMove);
    
    // Keep cell selected after input for faster entry
    // setSelectedCell(null);
  };

  // Check if a value is valid (no conflicts with row, column, or box)
  const isValidValue = (row: number, col: number, value: number | null): boolean => {
    if (value === null) return true;
    
    // Check row
    for (let j = 0; j < 9; j++) {
      if (j !== col && state.userGrid[row][j] === value) {
        return false;
      }
    }
    
    // Check column
    for (let i = 0; i < 9; i++) {
      if (i !== row && state.userGrid[i][col] === value) {
        return false;
      }
    }
    
    // Check 3x3 box
    const boxRow = Math.floor(row / 3) * 3;
    const boxCol = Math.floor(col / 3) * 3;
    for (let i = boxRow; i < boxRow + 3; i++) {
      for (let j = boxCol; j < boxCol + 3; j++) {
        if (i !== row && j !== col && state.userGrid[i][j] === value) {
          return false;
        }
      }
    }
    
    return true;
  };

  return (
    <div className="space-y-6">
      {/* Sudoku Grid */}
      <div className="flex justify-center">
        <div className="grid grid-cols-9 gap-0 border-4 border-foreground bg-foreground p-1">
          {Array.from({ length: 81 }).map((_, index) => {
            const row = Math.floor(index / 9);
            const col = index % 9;
            const value = state.userGrid[row]?.[col] ?? null;
            const isInitial = state.initialGrid[row]?.[col] !== null && state.initialGrid[row]?.[col] !== undefined;
            const isSelected = selectedCell?.row === row && selectedCell?.col === col;
            const boxRow = Math.floor(row / 3);
            const boxCol = Math.floor(col / 3);
            const isBoxTopBorder = row % 3 === 0;
            const isBoxLeftBorder = col % 3 === 0;
            const isValid = value === null || isValidValue(row, col, value);
            // Don't compare to solution - only check if value violates Sudoku rules
            const isIncorrect = value !== null && !isInitial && !isValid;

            return (
              <button
                key={`${row}-${col}`}
                onClick={() => handleCellClick(row, col)}
                disabled={disabled || isInitial || session.completed}
                className={`
                  w-12 h-12 sm:w-14 sm:h-14 md:w-16 md:h-16
                  border border-foreground/20
                  flex items-center justify-center
                  font-bold text-lg sm:text-xl md:text-2xl
                  transition-colors
                  ${isInitial 
                    ? 'bg-muted/50 text-foreground font-semibold cursor-not-allowed' 
                    : 'bg-background hover:bg-muted/30 cursor-pointer'
                  }
                  ${isSelected ? 'ring-2 ring-primary ring-offset-2 z-10 bg-primary/10' : ''}
                  ${isBoxTopBorder ? 'border-t-2 border-t-foreground' : ''}
                  ${isBoxLeftBorder ? 'border-l-2 border-l-foreground' : ''}
                  ${isIncorrect && !isInitial ? 'bg-red-500/20 text-red-600 dark:text-red-400 ring-1 ring-red-500/50' : ''}
                  ${!isInitial && isValid && value !== null ? 'text-blue-600 dark:text-blue-400' : ''}
                  ${!isInitial && value === null ? 'text-muted-foreground/50' : ''}
                `}
                style={{ minWidth: '3rem', minHeight: '3rem' }}
              >
                <span className="flex items-center justify-center w-full h-full">
                  {value !== null ? value : ''}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Number Pad and Instructions */}
      {!session.completed && (
        <div className="space-y-4">
          {selectedCell && (
            <>
              <p className="text-center text-sm text-muted-foreground">
                Selected: Row {selectedCell.row + 1}, Column {selectedCell.col + 1}
                {state.userGrid[selectedCell.row]?.[selectedCell.col] !== null && (
                  <span className="ml-2">
                    {isValidValue(selectedCell.row, selectedCell.col, state.userGrid[selectedCell.row]?.[selectedCell.col] ?? null)
                      ? '✓ Valid' 
                      : '✗ Invalid (conflict detected)'}
                  </span>
                )}
              </p>
              <div className="flex flex-wrap justify-center gap-2 max-w-md mx-auto">
                {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((num) => {
                  const isValid = isValidValue(selectedCell.row, selectedCell.col, num);
                  const isUsedInRow = Array.from({ length: 9 }).some((_, j) => 
                    j !== selectedCell.col && state.userGrid[selectedCell.row]?.[j] === num
                  );
                  const isUsedInCol = Array.from({ length: 9 }).some((_, i) => 
                    i !== selectedCell.row && state.userGrid[i]?.[selectedCell.col] === num
                  );
                  const boxRow = Math.floor(selectedCell.row / 3) * 3;
                  const boxCol = Math.floor(selectedCell.col / 3) * 3;
                  const isUsedInBox = Array.from({ length: 3 }).some((_, i) =>
                    Array.from({ length: 3 }).some((_, j) => {
                      const r = boxRow + i;
                      const c = boxCol + j;
                      return (r !== selectedCell.row || c !== selectedCell.col) && 
                             state.userGrid[r]?.[c] === num;
                    })
                  );
                  const isConflict = isUsedInRow || isUsedInCol || isUsedInBox;
                  
                  return (
                    <Button
                      key={num}
                      variant={isValid ? "outline" : "destructive"}
                      size="lg"
                      onClick={() => handleNumberInput(num)}
                      disabled={disabled}
                      className={`w-12 h-12 text-lg font-bold ${
                        isConflict ? 'opacity-50' : ''
                      }`}
                      title={
                        isConflict 
                          ? `Cannot use ${num} - already used in ${isUsedInRow ? 'row' : ''}${isUsedInRow && isUsedInCol ? ', ' : ''}${isUsedInCol ? 'column' : ''}${(isUsedInRow || isUsedInCol) && isUsedInBox ? ', ' : ''}${isUsedInBox ? 'box' : ''}`
                          : `Place ${num}`
                      }
                    >
                      {num}
                    </Button>
                  );
                })}
                <Button
                  variant="outline"
                  size="lg"
                  onClick={() => handleNumberInput(null)}
                  disabled={disabled}
                  className="w-12 h-12"
                >
                  ✕
                </Button>
              </div>
            </>
          )}
          {!selectedCell && (
            <div className="text-center space-y-1">
              <p className="text-sm text-muted-foreground">
                Click on a cell to select it, then choose a number from 1-9
              </p>
              <p className="text-xs text-muted-foreground">
                Red numbers indicate conflicts with row, column, or box
              </p>
            </div>
          )}
          {/* Keyboard shortcuts hint */}
          <p className="text-center text-xs text-muted-foreground">
            Tip: Use keyboard numbers 1-9 to input values | Arrow keys to navigate | Delete/Backspace to clear
          </p>
        </div>
      )}

      {session.completed && (
        <CompletionIndicator
          won={session.won || false}
          message={session.won ? "Congratulations! You completed the Sudoku puzzle!" : undefined}
          showAnimation={true}
        />
      )}
    </div>
  );
}
