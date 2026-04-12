import { useState, useRef, useEffect } from "react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import type { GameSession } from "@shared/schema";
import { CompletionIndicator } from "./CompletionIndicator";
import { usePreferences } from "@/contexts/PreferencesContext";
import { cn } from "@/lib/utils";
import "./WordSearchGame.css";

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

    const first = cells[0];
    const second = cells[1];
    const deltaRow = second.row - first.row;
    const deltaCol = second.col - first.col;

    if (deltaRow !== 0 && deltaCol !== 0 && Math.abs(deltaRow) !== Math.abs(deltaCol)) {
      return false;
    }

    if (!state.allowDiagonal && deltaRow !== 0 && deltaCol !== 0) {
      return false;
    }

    const dirRow = deltaRow === 0 ? 0 : deltaRow / Math.abs(deltaRow);
    const dirCol = deltaCol === 0 ? 0 : deltaCol / Math.abs(deltaCol);

    for (let i = 1; i < cells.length; i++) {
      const prev = cells[i - 1];
      const curr = cells[i];
      const expectedRow = prev.row + dirRow;
      const expectedCol = prev.col + dirCol;

      if (curr.row !== expectedRow || curr.col !== expectedCol) {
        return false;
      }
    }

    return true;
  };

  const handleCellMouseDown = (row: number, col: number) => {
    if (disabled || session.completed) return;

    dragStartRef.current = { row, col };
    setIsDragging(true);
    setSelectedCells([{ row, col }]);
  };

  const handleCellMouseEnter = (row: number, col: number) => {
    if (!isDragging || !dragStartRef.current || disabled || session.completed) return;

    const start = dragStartRef.current;
    const cells: Array<{ row: number; col: number }> = [];

    const deltaRow = row - start.row;
    const deltaCol = col - start.col;

    const dirRow = deltaRow === 0 ? 0 : deltaRow / Math.abs(deltaRow);
    const dirCol = deltaCol === 0 ? 0 : deltaCol / Math.abs(deltaCol);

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

    if (isValidPath(cells)) {
      setSelectedCells(cells);
    }
  };

  const handleCellMouseUp = () => {
    if (selectedCells.length > 0 && isValidPath(selectedCells)) {
      onMove({ type: 'submit', selectedCells: [...selectedCells] } as WordSearchMove);
      setSelectedCells([]);
    }
    setIsDragging(false);
    dragStartRef.current = null;
  };

  // Handle touch events for mobile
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
      setSelectedCells(prev => prev.filter((_, i) => i !== existingIndex));
      onMove({ type: 'deselect', row, col } as WordSearchMove);
    } else {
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

    for (const word of Array.from(state.foundWords)) {
      const wordUpper = word.toUpperCase();
      const reversedWord = wordUpper.split('').reverse().join('');

      const directions = state.allowDiagonal
        ? [
            { dr: 0, dc: 1 },
            { dr: 1, dc: 0 },
            { dr: 1, dc: 1 },
            { dr: 1, dc: -1 },
          ]
        : [
            { dr: 0, dc: 1 },
            { dr: 1, dc: 0 },
          ];

      let wordFound = false;

      for (let row = 0; row < state.gridSize && !wordFound; row++) {
        for (let col = 0; col < state.gridSize && !wordFound; col++) {
          for (const dir of directions) {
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
              cells.forEach(cell => {
                foundPositions.add(`${cell.row},${cell.col}`);
              });
              wordFound = true;
              break;
            }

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

  const foundWordPositions = useRef<Set<string>>(new Set());
  useEffect(() => {
    foundWordPositions.current = getFoundWordPositions();
  }, [state.foundWords, state.grid]);

  const isCellInFoundWord = (row: number, col: number): boolean => {
    return foundWordPositions.current.has(`${row},${col}`);
  };

  return (
    <div className="word-search-game">
      {/* Word List */}
      <Card className={cn(
        "word-search-word-list",
        isNotebookTheme && "nb-pasted"
      )}>
        <h3 className="word-search-word-list__title">Words to Find:</h3>
        <div className="word-search-word-list__words">
          {state.words.map((word, index) => {
            const isFound = state.foundWords.has(word);
            return (
              <Badge
                key={index}
                variant={isFound ? 'default' : 'outline'}
                className={cn(
                  "word-search-badge",
                  isFound ? "word-search-badge--found" : "word-search-badge--unfound"
                )}
              >
                {word}
              </Badge>
            );
          })}
        </div>
      </Card>

      {/* Grid */}
      <div className="word-search-grid-wrapper">
        <Card className={cn(
          "word-search-grid-card",
          isNotebookTheme && "nb-pasted nb-photo-corner"
        )}>
          <div
            className={cn(
              "word-search-grid",
              isNotebookTheme && "relative"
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

                let cellStateClass = '';
                if (selected) {
                  if (isFirst) {
                    cellStateClass = 'word-search-cell--selected-first';
                  } else if (isLast) {
                    cellStateClass = 'word-search-cell--selected-last';
                  } else {
                    cellStateClass = 'word-search-cell--selected-mid';
                  }
                } else if (inFoundWord) {
                  cellStateClass = 'word-search-cell--found';
                } else {
                  cellStateClass = 'word-search-cell--default';
                }

                const interactiveClass = !disabled && !session.completed
                  ? 'word-search-cell--interactive'
                  : 'word-search-cell--disabled';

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
                    className={`word-search-cell ${cellStateClass} ${interactiveClass}`}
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
