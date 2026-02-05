import { useState, useRef, useEffect } from "react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import type { GameSession } from "@shared/schema";
import { CompletionIndicator } from "./CompletionIndicator";
import { usePreferences } from "@/contexts/PreferencesContext";
import { cn } from "@/lib/utils";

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
  selectedCells?: Array<{ row: number; col: number }>;
}

interface WordSearchGameProps {
  session: GameSession;
  onMove: (move: unknown) => void;
  onHint?: () => void;
  disabled?: boolean;
}

export default function WordSearchGame({ session, onMove, disabled }: WordSearchGameProps) {
  const { uiStyle } = usePreferences();
  const isNotebookTheme = uiStyle === "notebook";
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
  const [isDragging, setIsDragging] = useState(false);
  const dragStartRef = useRef<{ row: number; col: number } | null>(null);

  // Check if a path is valid (horizontal, vertical, or diagonal)
  const isValidPath = (cells: Array<{ row: number; col: number }>): boolean => {
    if (cells.length <= 1) return true;
    
    // Determine direction from first two cells
    const first = cells[0];
    const second = cells[1];
    const deltaRow = second.row - first.row;
    const deltaCol = second.col - first.col;
    
    // Check if direction is valid (horizontal, vertical, or diagonal)
    if (deltaRow !== 0 && deltaCol !== 0 && Math.abs(deltaRow) !== Math.abs(deltaCol)) {
      return false; // Not horizontal, vertical, or diagonal
    }
    
    if (!state.allowDiagonal && deltaRow !== 0 && deltaCol !== 0) {
      return false; // Diagonal not allowed
    }
    
    // Normalize direction to -1, 0, or 1
    const dirRow = deltaRow === 0 ? 0 : deltaRow / Math.abs(deltaRow);
    const dirCol = deltaCol === 0 ? 0 : deltaCol / Math.abs(deltaCol);
    
    // Check if all cells follow the same direction
    for (let i = 1; i < cells.length; i++) {
      const prev = cells[i - 1];
      const curr = cells[i];
      const expectedRow = prev.row + dirRow;
      const expectedCol = prev.col + dirCol;
      
      if (curr.row !== expectedRow || curr.col !== expectedCol) {
        return false; // Not a straight line
      }
    }
    
    return true;
  };

  const handleCellMouseDown = (row: number, col: number) => {
    if (disabled || session.completed) return;
    
    dragStartRef.current = { row, col };
    setIsDragging(true);
    
    // Start selection with this cell
    setSelectedCells([{ row, col }]);
  };

  const handleCellMouseEnter = (row: number, col: number) => {
    if (!isDragging || !dragStartRef.current || disabled || session.completed) return;
    
    const start = dragStartRef.current;
    const cells: Array<{ row: number; col: number }> = [];
    
    // Calculate direction
    const deltaRow = row - start.row;
    const deltaCol = col - start.col;
    
    // Normalize direction to -1, 0, or 1
    const dirRow = deltaRow === 0 ? 0 : deltaRow / Math.abs(deltaRow);
    const dirCol = deltaCol === 0 ? 0 : deltaCol / Math.abs(deltaCol);
    
    // Build path from start to current cell
    let currentRow = start.row;
    let currentCol = start.col;
    const maxDistance = Math.max(Math.abs(deltaRow), Math.abs(deltaCol));
    
    for (let i = 0; i <= maxDistance; i++) {
      cells.push({ row: currentRow, col: currentCol });
      currentRow += dirRow;
      currentCol += dirCol;
      
      if (currentRow === row && currentCol === col) {
        cells.push({ row, col });
        break;
      }
    }
    
    // Only update if path is valid
    if (isValidPath(cells)) {
      setSelectedCells(cells);
    }
  };

  const handleCellMouseUp = () => {
    // Always check for valid selection on mouse up, even if dragging flag is already false
    if (selectedCells.length > 0 && isValidPath(selectedCells)) {
      // Submit the word
      onMove({ type: 'submit', selectedCells: [...selectedCells] } as WordSearchMove);
      setSelectedCells([]);
    }
    // Reset dragging state
    setIsDragging(false);
    dragStartRef.current = null;
  };

  // Handle touch events for mobile - track last touched cell
  const lastTouchCellRef = useRef<{ row: number; col: number } | null>(null);

  const handleCellTouchStart = (row: number, col: number, e: React.TouchEvent) => {
    e.preventDefault();
    lastTouchCellRef.current = { row, col };
    handleCellMouseDown(row, col);
  };

  const handleCellTouchMove = (row: number, col: number, e: React.TouchEvent) => {
    e.preventDefault();
    if (isDragging && lastTouchCellRef.current && 
        (lastTouchCellRef.current.row !== row || lastTouchCellRef.current.col !== col)) {
      lastTouchCellRef.current = { row, col };
      handleCellMouseEnter(row, col);
    }
  };

  const handleCellTouchEnd = (e: React.TouchEvent) => {
    e.preventDefault();
    // Auto-submit on touch end if we have a valid selection
    if (selectedCells.length > 0 && isValidPath(selectedCells)) {
      onMove({ type: 'submit', selectedCells: [...selectedCells] } as WordSearchMove);
      setSelectedCells([]);
    }
    lastTouchCellRef.current = null;
    setIsDragging(false);
    dragStartRef.current = null;
  };

  // Handle mouse up globally to end drag and submit
  useEffect(() => {
    const handleGlobalMouseUp = () => {
      // Submit if we have a valid selection when mouse is released globally
      if (selectedCells.length > 0 && isValidPath(selectedCells)) {
        onMove({ type: 'submit', selectedCells: [...selectedCells] } as WordSearchMove);
        setSelectedCells([]);
      }
      setIsDragging(false);
      dragStartRef.current = null;
    };

    if (isDragging) {
      window.addEventListener('mouseup', handleGlobalMouseUp);
      return () => window.removeEventListener('mouseup', handleGlobalMouseUp);
    }
  }, [isDragging, selectedCells]);


  const handleCellClick = (row: number, col: number) => {
    if (disabled || session.completed || isDragging) return;
    
    const cell = { row, col };
    const existingIndex = selectedCells.findIndex(c => c.row === row && c.col === col);
    
    if (existingIndex >= 0) {
      // Deselect
      setSelectedCells(prev => prev.filter((_, i) => i !== existingIndex));
      onMove({ type: 'deselect', row, col } as WordSearchMove);
    } else {
      // Select single cell
      setSelectedCells([cell]);
      onMove({ type: 'select', row, col } as WordSearchMove);
    }
  };

  const isSelected = (row: number, col: number) => {
    return selectedCells.some(c => c.row === row && c.col === col);
  };

  const getCellIndex = (row: number, col: number) => {
    return selectedCells.findIndex(c => c.row === row && c.col === col);
  };

  const isFirstSelected = (row: number, col: number) => {
    return selectedCells.length > 0 && selectedCells[0].row === row && selectedCells[0].col === col;
  };

  const isLastSelected = (row: number, col: number) => {
    return selectedCells.length > 0 && 
           selectedCells[selectedCells.length - 1].row === row && 
           selectedCells[selectedCells.length - 1].col === col;
  };

  // Calculate positions of all found words in the grid
  const getFoundWordPositions = (): Set<string> => {
    const foundPositions = new Set<string>();
    
    // For each found word, search the grid to find its location
    for (const word of Array.from(state.foundWords)) {
      const wordUpper = word.toUpperCase();
      const reversedWord = wordUpper.split('').reverse().join('');
      
      // Check all possible directions
      const directions = state.allowDiagonal
        ? [
            { dr: 0, dc: 1 },   // horizontal →
            { dr: 1, dc: 0 },   // vertical ↓
            { dr: 1, dc: 1 },   // diagonal ↘
            { dr: 1, dc: -1 },  // diagonal ↙
          ]
        : [
            { dr: 0, dc: 1 },   // horizontal →
            { dr: 1, dc: 0 },   // vertical ↓
          ];
      
      let wordFound = false;
      
      // Search grid for this word
      for (let row = 0; row < state.gridSize && !wordFound; row++) {
        for (let col = 0; col < state.gridSize && !wordFound; col++) {
          for (const dir of directions) {
            // Check forward direction
            let match = true;
            const cells: Array<{ row: number; col: number }> = [];
            
            for (let i = 0; i < wordUpper.length; i++) {
              const r = row + dir.dr * i;
              const c = col + dir.dc * i;
              
              if (r < 0 || r >= state.gridSize || c < 0 || c >= state.gridSize) {
                match = false;
                break;
              }
              
              if (state.grid[r][c] !== wordUpper[i]) {
                match = false;
                break;
              }
              
              cells.push({ row: r, col: c });
            }
            
            if (match && cells.length === wordUpper.length) {
              // Found the word - add all cells to the set
              cells.forEach(cell => {
                foundPositions.add(`${cell.row},${cell.col}`);
              });
              wordFound = true;
              break;
            }
            
            // Check reverse direction if forward didn't match
            match = true;
            const reverseCells: Array<{ row: number; col: number }> = [];
            
            for (let i = 0; i < reversedWord.length; i++) {
              const r = row + dir.dr * i;
              const c = col + dir.dc * i;
              
              if (r < 0 || r >= state.gridSize || c < 0 || c >= state.gridSize) {
                match = false;
                break;
              }
              
              if (state.grid[r][c] !== reversedWord[i]) {
                match = false;
                break;
              }
              
              reverseCells.push({ row: r, col: c });
            }
            
            if (match && reverseCells.length === reversedWord.length) {
              // Found the word in reverse - add all cells to the set
              reverseCells.forEach(cell => {
                foundPositions.add(`${cell.row},${cell.col}`);
              });
              wordFound = true;
              break;
            }
          }
        }
      }
    }
    
    return foundPositions;
  };

  // Memoize found word positions to avoid recalculating on every render
  const foundWordPositions = useRef<Set<string>>(new Set());
  useEffect(() => {
    foundWordPositions.current = getFoundWordPositions();
  }, [state.foundWords, state.grid]);

  // Check if a cell is part of any found word
  const isCellInFoundWord = (row: number, col: number): boolean => {
    return foundWordPositions.current.has(`${row},${col}`);
  };

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Word List */}
      <Card className={cn(
        "p-3 sm:p-4 bg-gradient-to-br from-purple-50 to-pink-50 dark:from-purple-950/20 dark:to-pink-950/20 border-purple-200 dark:border-purple-800",
        isNotebookTheme && "nb-pasted"
      )}>
        <h3 className="font-semibold mb-2 sm:mb-3 text-sm sm:text-base text-foreground">Words to Find:</h3>
        <div className="flex flex-wrap gap-1.5 sm:gap-2">
          {state.words.map((word, index) => {
            const isFound = state.foundWords.has(word);
            return (
              <Badge
                key={index}
                variant={isFound ? 'default' : 'outline'}
                className={`
                  ${isFound 
                    ? 'bg-gradient-to-r from-green-500 to-emerald-500 text-white border-green-600 shadow-md' 
                    : 'bg-background/80 border-purple-300 dark:border-purple-700 text-foreground hover:border-purple-400 dark:hover:border-purple-600'
                  }
                  transition-all duration-200 font-semibold 
                  px-2 py-0.5 sm:px-3 sm:py-1
                  text-xs sm:text-sm
                `}
              >
                {word}
              </Badge>
            );
          })}
        </div>
      </Card>

      {/* Grid */}
      <div className="flex justify-center overflow-x-auto">
        <Card className={cn(
          "p-2 sm:p-4 bg-gradient-to-br from-slate-50 to-purple-50 dark:from-slate-900/50 dark:to-purple-950/30 border-2 border-purple-200 dark:border-purple-800",
          isNotebookTheme && "nb-pasted nb-photo-corner"
        )}>
          <div 
            className={cn(
              "grid gap-1 sm:gap-1.5 select-none",
              isNotebookTheme && "relative z-10"
            )}
            style={{ gridTemplateColumns: `repeat(${state.gridSize}, minmax(0, 1fr))` }}
            onMouseUp={handleCellMouseUp}
            onMouseLeave={handleCellMouseUp}
          >
            {state.grid.map((row, rowIndex) =>
              row.map((letter, colIndex) => {
                const selected = isSelected(rowIndex, colIndex);
                const inFoundWord = isCellInFoundWord(rowIndex, colIndex);
                const cellIndex = getCellIndex(rowIndex, colIndex);
                const isFirst = isFirstSelected(rowIndex, colIndex);
                const isLast = isLastSelected(rowIndex, colIndex);
                
                // Priority: selected (while dragging) > found word (persistent) > default
                let cellClassName = '';
                if (selected) {
                  // Selection highlighting (purple/pink) - shown on top
                  cellClassName = cellIndex === 0
                    ? 'bg-gradient-to-br from-purple-500 to-pink-500 text-white border-purple-600 shadow-lg scale-105 z-10'
                    : cellIndex === selectedCells.length - 1
                    ? 'bg-gradient-to-br from-purple-400 to-pink-400 text-white border-purple-500 shadow-md scale-105 z-10'
                    : 'bg-gradient-to-br from-purple-400/80 to-pink-400/80 text-white border-purple-400 shadow-md';
                } else if (inFoundWord) {
                  // Found word highlighting (green) - persistent
                  cellClassName = 'bg-gradient-to-r from-green-500 to-emerald-500 text-white border-green-600 shadow-md';
                } else {
                  // Default state
                  cellClassName = 'bg-white dark:bg-slate-800 text-foreground border-slate-300 dark:border-slate-700 hover:bg-purple-100 dark:hover:bg-purple-900/30 hover:border-purple-400 dark:hover:border-purple-600';
                }
                
                return (
                  <button
                    key={`${rowIndex}-${colIndex}`}
                    onClick={() => handleCellClick(rowIndex, colIndex)}
                    onMouseDown={(e) => {
                      e.preventDefault();
                      handleCellMouseDown(rowIndex, colIndex);
                    }}
                    onMouseEnter={() => handleCellMouseEnter(rowIndex, colIndex)}
                    onTouchStart={(e) => handleCellTouchStart(rowIndex, colIndex, e)}
                    onTouchMove={(e) => handleCellTouchMove(rowIndex, colIndex, e)}
                    onTouchEnd={handleCellTouchEnd}
                    disabled={disabled || session.completed}
                    className={`
                      w-8 h-8 sm:w-10 sm:h-10 md:w-12 md:h-12 
                      border-2 text-center font-bold 
                      text-xs sm:text-sm md:text-lg
                      rounded-lg transition-all duration-200
                      flex items-center justify-center
                      ${cellClassName}
                      ${!disabled && !session.completed ? 'cursor-pointer active:scale-95' : 'cursor-not-allowed'}
                    `}
                  >
                    {letter}
                  </button>
                );
              })
            )}
          </div>
        </Card>
      </div>

      {session.completed && (
        <CompletionIndicator
          won={session.won || false}
          message={session.won ? `Congratulations! You found all ${state.words.length} words!` : undefined}
          showAnimation={true}
        />
      )}
    </div>
  );
}
