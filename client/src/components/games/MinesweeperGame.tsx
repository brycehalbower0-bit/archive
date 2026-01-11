import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import type { GameSession } from "@shared/schema";
import { CompletionIndicator } from "./CompletionIndicator";
import { Flag, Bomb } from "lucide-react";

interface MinesweeperCell {
  isMine: boolean;
  state: 'hidden' | 'revealed' | 'flagged' | 'exploded';
  adjacentMines: number;
}

interface MinesweeperState {
  grid: MinesweeperCell[][];
  rows: number;
  cols: number;
  totalMines: number;
  flagsPlaced: number;
  cellsRevealed: number;
  gameStarted: boolean;
  firstClick: boolean;
}

interface MinesweeperMove {
  type: 'reveal' | 'flag' | 'unflag';
  row: number;
  col: number;
}

interface MinesweeperGameProps {
  session: GameSession;
  onMove: (move: unknown) => void;
  onHint?: () => void;
  disabled?: boolean;
}

export default function MinesweeperGame({ session, onMove, disabled }: MinesweeperGameProps) {
  const rawState = session.state as any;
  
  const state: MinesweeperState = {
    grid: Array.isArray(rawState.grid) ? rawState.grid : [],
    rows: rawState.rows || 9,
    cols: rawState.cols || 9,
    totalMines: rawState.totalMines || 10,
    flagsPlaced: rawState.flagsPlaced || 0,
    cellsRevealed: rawState.cellsRevealed || 0,
    gameStarted: rawState.gameStarted || false,
    firstClick: rawState.firstClick !== undefined ? rawState.firstClick : true,
  };

  const [rightClickMode, setRightClickMode] = useState(false);

  // Handle right-click for flagging (on desktop)
  const handleCellRightClick = (e: React.MouseEvent, row: number, col: number) => {
    e.preventDefault();
    if (disabled || session.completed) return;
    
    const cell = state.grid[row]?.[col];
    if (!cell) return;
    
    if (cell.state === 'flagged') {
      onMove({ type: 'unflag', row, col } as MinesweeperMove);
    } else if (cell.state === 'hidden') {
      onMove({ type: 'flag', row, col } as MinesweeperMove);
    }
  };

  const handleCellClick = (row: number, col: number) => {
    if (disabled || session.completed) return;
    
    const cell = state.grid[row]?.[col];
    if (!cell) return;
    
    if (rightClickMode) {
      // Toggle flag
      if (cell.state === 'flagged') {
        onMove({ type: 'unflag', row, col } as MinesweeperMove);
      } else if (cell.state === 'hidden') {
        onMove({ type: 'flag', row, col } as MinesweeperMove);
      }
    } else {
      // Reveal cell
      if (cell.state === 'hidden') {
        onMove({ type: 'reveal', row, col } as MinesweeperMove);
      }
    }
  };

  const getCellDisplay = (cell: MinesweeperCell) => {
    if (cell.state === 'hidden') {
      return '';
    }
    if (cell.state === 'flagged') {
      return <Flag className="h-4 w-4 text-red-500" />;
    }
    if (cell.state === 'exploded') {
      return <Bomb className="h-4 w-4 text-red-600" />;
    }
    if (cell.isMine) {
      return <Bomb className="h-4 w-4 text-red-600" />;
    }
    if (cell.adjacentMines === 0) {
      return '';
    }
    return cell.adjacentMines;
  };

  const getCellColor = (adjacentMines: number): string => {
    const colors: Record<number, string> = {
      1: 'text-blue-600 dark:text-blue-400',
      2: 'text-green-600 dark:text-green-400',
      3: 'text-red-600 dark:text-red-400',
      4: 'text-purple-600 dark:text-purple-400',
      5: 'text-yellow-600 dark:text-yellow-400',
      6: 'text-pink-600 dark:text-pink-400',
      7: 'text-gray-600 dark:text-gray-400',
      8: 'text-black dark:text-white',
    };
    return colors[adjacentMines] || 'text-foreground';
  };

  const remainingMines = state.totalMines - state.flagsPlaced;
  const totalCells = state.rows * state.cols;
  const nonMineCells = totalCells - state.totalMines;
  const progress = state.cellsRevealed / nonMineCells;

  return (
    <div className="space-y-6">
      {/* Game Stats */}
      <div className="flex items-center justify-center gap-6 text-sm">
        <div className="flex items-center gap-2">
          <Flag className="h-4 w-4 text-red-500" />
          <span className="font-semibold">{remainingMines}</span>
          <span className="text-muted-foreground">mines remaining</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="font-semibold">{state.cellsRevealed}</span>
          <span className="text-muted-foreground">/ {nonMineCells} cells revealed</span>
        </div>
      </div>

      {/* Progress Bar */}
      {!session.completed && (
        <div className="w-full bg-muted rounded-full h-2">
          <div
            className="bg-primary h-2 rounded-full transition-all"
            style={{ width: `${progress * 100}%` }}
          />
        </div>
      )}

      {/* Mode Toggle */}
      {!session.completed && (
        <div className="flex justify-center gap-2">
          <Button
            variant={!rightClickMode ? "default" : "outline"}
            size="sm"
            onClick={() => setRightClickMode(false)}
            disabled={disabled}
          >
            Reveal
          </Button>
          <Button
            variant={rightClickMode ? "default" : "outline"}
            size="sm"
            onClick={() => setRightClickMode(true)}
            disabled={disabled}
            className="flex items-center gap-2"
          >
            <Flag className="h-4 w-4" />
            Flag
          </Button>
        </div>
      )}

      {/* Minesweeper Grid */}
      <div className="flex justify-center overflow-x-auto">
        <div 
          className="grid gap-0 border-4 border-foreground bg-foreground p-1 inline-grid"
          style={{
            gridTemplateColumns: `repeat(${state.cols}, minmax(0, 1fr))`,
          }}
        >
          {state.grid && state.grid.length > 0 ? state.grid.map((row, rowIndex) =>
            row && row.length > 0 ? row.map((cell, colIndex) => {
              const isRevealed = cell.state === 'revealed' || cell.state === 'exploded';
              const isFlagged = cell.state === 'flagged';
              const isExploded = cell.state === 'exploded';
              const isMine = cell.isMine && (isRevealed || session.completed);
              
              return (
                <button
                  key={`${rowIndex}-${colIndex}`}
                  onClick={() => handleCellClick(rowIndex, colIndex)}
                  onContextMenu={(e) => handleCellRightClick(e, rowIndex, colIndex)}
                  disabled={disabled || session.completed || isRevealed}
                  className={`
                    w-8 h-8 sm:w-10 sm:h-10 md:w-12 md:h-12
                    border border-foreground/20
                    flex items-center justify-center
                    font-bold text-sm sm:text-base md:text-lg
                    transition-colors
                    ${isRevealed
                      ? 'bg-muted/50 cursor-default'
                      : isFlagged
                      ? 'bg-yellow-500/20 hover:bg-yellow-500/30 cursor-pointer'
                      : 'bg-background hover:bg-muted/30 cursor-pointer active:bg-muted/50'
                    }
                    ${isExploded ? 'bg-red-500/50' : ''}
                    ${isMine && !isExploded ? 'bg-red-500/30' : ''}
                  `}
                  style={{ minWidth: '2rem', minHeight: '2rem' }}
                >
                  <span className={`flex items-center justify-center w-full h-full ${isRevealed && !isMine ? getCellColor(cell.adjacentMines) : ''}`}>
                    {getCellDisplay(cell)}
                  </span>
                </button>
              );
            }) : null
          ) : null}
        </div>
      </div>

      {/* Instructions */}
      {!session.completed && (
        <div className="text-center space-y-2">
          <p className="text-sm text-muted-foreground">
            {rightClickMode 
              ? 'Flag mode: Click cells to place/remove flags'
              : 'Reveal mode: Click cells to reveal them'
            }
          </p>
          <p className="text-xs text-muted-foreground">
            Tip: Right-click (or use Flag mode) to mark suspected mines. Reveal all non-mine cells to win!
          </p>
        </div>
      )}

      {/* Completion Indicator */}
      {session.completed && (
        <CompletionIndicator
          won={session.won || false}
          message={
            session.won 
              ? "Congratulations! You cleared the minefield!" 
              : "Game Over! You hit a mine."
          }
          showAnimation={true}
        />
      )}

      {/* Reveal all mines on game over */}
      {session.completed && !session.won && (
        <div className="text-center text-sm text-muted-foreground">
          All mines have been revealed
        </div>
      )}
    </div>
  );
}
