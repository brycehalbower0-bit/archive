import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import type { GameSession } from "@shared/schema";
import { CompletionIndicator } from "./CompletionIndicator";
import { Flag, Bomb } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import "./MinesweeperGame.css";

interface MinesweeperCell {
  isMine: boolean;
  state: 'hidden' | 'revealed' | 'flagged' | 'exploded';
  adjacentMines: number;
  isHiddenNumber?: boolean;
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
  limitedFlags?: boolean;
  maxFlags?: number;
  sequentialReveal?: boolean;
  hiddenNumbersPercentage?: number;
  flagPenalty?: boolean;
  mineCountHidden?: boolean;
  mineCountRange?: { min: number; max: number };
  actualMineCount?: number;
  ensureWinnable?: boolean;
  requireAdvancedLogic?: boolean;
  minLogicalSteps?: number;
  noObviousMoves?: boolean;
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
  const { toast } = useToast();
  const rawState = session.state as any;

  // Validate and normalize state with defensive checks
  const rows = typeof rawState?.rows === 'number' && rawState.rows > 0 ? rawState.rows : 9;
  const cols = typeof rawState?.cols === 'number' && rawState.cols > 0 ? rawState.cols : 9;
  const totalMines = typeof rawState?.totalMines === 'number' && rawState.totalMines >= 0 ? rawState.totalMines : 10;

  // Validate grid structure
  let grid: MinesweeperCell[][] = [];
  if (Array.isArray(rawState?.grid) && rawState.grid.length > 0) {
    // Validate grid dimensions match expected rows/cols
    if (rawState.grid.length === rows && rawState.grid.every((row: any) => Array.isArray(row) && row.length === cols)) {
      grid = rawState.grid;
    } else {
      console.warn('[MINESWEEPER] Grid dimensions mismatch:', {
        expected: `${rows}x${cols}`,
        actual: `${rawState.grid.length}x${rawState.grid[0]?.length || 0}`,
        sessionId: session.id
      });
      // Try to use the grid anyway if it's close
      if (rawState.grid.length > 0 && rawState.grid[0]?.length > 0) {
        grid = rawState.grid;
      }
    }
  }

  // If grid is empty or invalid, create a fallback empty grid (shouldn't happen with server-side validation)
  if (grid.length === 0 || grid.some(row => !Array.isArray(row) || row.length === 0)) {
    console.error('[MINESWEEPER] Invalid or empty grid detected, creating fallback:', {
      gridLength: grid.length,
      rows,
      cols,
      sessionId: session.id,
      rawState: rawState
    });

    // Create a fallback empty grid
    grid = [];
    for (let i = 0; i < rows; i++) {
      grid[i] = [];
      for (let j = 0; j < cols; j++) {
        grid[i][j] = {
          isMine: false,
          state: 'hidden',
          adjacentMines: 0,
        };
      }
    }
  }

  // Get settings from localStorage and apply to state (for client-side features)
  const getSettingsFromStorage = () => {
    if (typeof window !== 'undefined') {
      const stored = localStorage.getItem('gameSettings_minesweeper');
      if (stored) {
        try {
          return JSON.parse(stored);
        } catch (e) {
          console.error('Failed to load settings:', e);
        }
      }
    }
    return null;
  };

  const storedSettings = getSettingsFromStorage();

  const state: MinesweeperState = {
    grid,
    rows,
    cols,
    totalMines,
    flagsPlaced: typeof rawState?.flagsPlaced === 'number' ? rawState.flagsPlaced : 0,
    cellsRevealed: typeof rawState?.cellsRevealed === 'number' ? rawState.cellsRevealed : 0,
    gameStarted: rawState?.gameStarted === true,
    firstClick: rawState?.firstClick !== undefined ? rawState.firstClick : true,
    // Apply settings from state or localStorage
    limitedFlags: rawState?.limitedFlags ?? storedSettings?.limitedFlags ?? false,
    maxFlags: typeof rawState?.maxFlags === 'number' ? rawState.maxFlags : (storedSettings?.maxFlags || totalMines),
    sequentialReveal: rawState?.sequentialReveal ?? storedSettings?.sequentialReveal ?? false,
    hiddenNumbersPercentage: typeof rawState?.hiddenNumbersPercentage === 'number' ? rawState.hiddenNumbersPercentage : (storedSettings?.hiddenNumbersPercentage || 0),
    flagPenalty: rawState?.flagPenalty ?? storedSettings?.flagPenalty ?? false,
    mineCountHidden: rawState?.mineCountHidden ?? storedSettings?.mineCountHidden ?? false,
    mineCountRange: rawState?.mineCountRange,
    actualMineCount: typeof rawState?.actualMineCount === 'number' ? rawState.actualMineCount : undefined,
    ensureWinnable: rawState?.ensureWinnable ?? storedSettings?.ensureWinnable ?? false,
    requireAdvancedLogic: rawState?.requireAdvancedLogic ?? storedSettings?.requireAdvancedLogic ?? false,
    minLogicalSteps: typeof rawState?.minLogicalSteps === 'number' ? rawState.minLogicalSteps : (storedSettings?.minLogicalSteps || 0),
    noObviousMoves: rawState?.noObviousMoves ?? storedSettings?.noObviousMoves ?? false,
  };

  // Extract additional settings for display
  const flagPenalty = rawState?.flagPenalty ?? storedSettings?.flagPenalty ?? false;

  const [rightClickMode, setRightClickMode] = useState(false);

  // Build active settings indicator
  const activeSettings: string[] = [];
  if (state.sequentialReveal) {
    activeSettings.push('Sequential Reveal: ON');
  }
  if (state.hiddenNumbersPercentage && state.hiddenNumbersPercentage > 0) {
    activeSettings.push(`Hidden Numbers: ${state.hiddenNumbersPercentage}%`);
  }
  if (state.flagPenalty) {
    activeSettings.push('Flag Penalty: ON');
  }
  if (state.limitedFlags) {
    activeSettings.push(`Limited Flags: ${state.maxFlags || state.totalMines}`);
  }
  if (state.mineCountHidden) {
    activeSettings.push('Mine Count: Hidden');
  }
  if (state.ensureWinnable) {
    activeSettings.push('Winnable: Guaranteed');
  }
  if (state.requireAdvancedLogic) {
    activeSettings.push('Advanced Logic: Required');
  }
  if (state.minLogicalSteps && state.minLogicalSteps > 0) {
    activeSettings.push(`Min Steps: ${state.minLogicalSteps}`);
  }
  if (state.noObviousMoves) {
    activeSettings.push('No Obvious Moves');
  }

  // Helper functions for mine count display
  const getRemainingMinesDisplay = () => {
    if (state.mineCountHidden) {
      return '??';
    }
    return Math.max(0, remainingMines);
  };

  const getMineCountDisplay = () => {
    if (state.mineCountHidden) {
      return '??';
    }
    if (state.mineCountRange) {
      return `${state.mineCountRange.min}-${state.mineCountRange.max}`;
    }
    return actualMineCount;
  };

  // Log state for debugging (only in development)
  useEffect(() => {
    if (process.env.NODE_ENV === 'development') {
      console.log('[MINESWEEPER] Component state:', {
        gridSize: `${state.rows}x${state.cols}`,
        gridCells: state.grid.length * (state.grid[0]?.length || 0),
        totalMines: state.totalMines,
        flagsPlaced: state.flagsPlaced,
        cellsRevealed: state.cellsRevealed,
        gameStarted: state.gameStarted,
        firstClick: state.firstClick,
      });
    }
  }, [state.rows, state.cols, state.grid.length, state.totalMines, state.flagsPlaced, state.cellsRevealed, state.gameStarted, state.firstClick]);

  // Handle right-click for flagging (on desktop)
  const handleCellRightClick = (e: React.MouseEvent, row: number, col: number) => {
    e.preventDefault();
    if (disabled || session.completed) return;

    const cell = state.grid[row]?.[col];
    if (!cell) return;

    if (cell.state === 'flagged') {
      onMove({ type: 'unflag', row, col } as MinesweeperMove);
    } else if (cell.state === 'hidden') {
      // Check limited flags constraint
      if (state.limitedFlags && state.maxFlags && state.flagsPlaced >= state.maxFlags) {
        return; // Can't place more flags
      }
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
        // Check limited flags constraint
        if (state.limitedFlags && state.maxFlags && state.flagsPlaced >= state.maxFlags) {
          return; // Can't place more flags
        }
        onMove({ type: 'flag', row, col } as MinesweeperMove);
      }
    } else {
      // Reveal cell
      if (cell.state === 'hidden') {
        // Check sequential reveal constraint
        if (state.sequentialReveal && state.cellsRevealed > 0) {
          // Check if this cell is adjacent to any revealed cell
          const rowStart = Math.max(0, row - 1);
          const rowEnd = Math.min(state.rows - 1, row + 1);
          const colStart = Math.max(0, col - 1);
          const colEnd = Math.min(state.cols - 1, col + 1);

          let hasAdjacentRevealed = false;
          for (let i = rowStart; i <= rowEnd; i++) {
            for (let j = colStart; j <= colEnd; j++) {
              if (i === row && j === col) continue;
              const adjCell = state.grid[i]?.[j];
              if (adjCell && adjCell.state === 'revealed') {
                hasAdjacentRevealed = true;
                break;
              }
            }
            if (hasAdjacentRevealed) break;
          }

          if (!hasAdjacentRevealed) {
            // Show error message to user
            toast({
              title: "Sequential Reveal",
              description: "You can only reveal cells adjacent to already revealed cells.",
              variant: "destructive",
            });
            return;
          }
        }
        onMove({ type: 'reveal', row, col } as MinesweeperMove);
      }
    }
  };

  const getCellDisplay = (cell: MinesweeperCell) => {
    if (cell.state === 'hidden') {
      return '';
    }
    if (cell.state === 'flagged') {
      return <Flag className="icon-xs minesweeper__stat-flag-red" />;
    }
    if (cell.state === 'exploded') {
      return <Bomb className="icon-xs" style={{ color: "rgb(220 38 38)" }} />;
    }
    if (cell.isMine) {
      return <Bomb className="icon-xs" style={{ color: "rgb(220 38 38)" }} />;
    }
    if (cell.adjacentMines === 0) {
      return '';
    }
    // Show "??" for hidden numbers, otherwise show the actual number
    if (cell.isHiddenNumber) {
      return <span className="minesweeper__stat-label minesweeper__hidden-number">??</span>;
    }
    return cell.adjacentMines;
  };

  const getCellNumberClass = (adjacentMines: number): string => {
    const classMap: Record<number, string> = {
      1: 'minesweeper__cell-num--1',
      2: 'minesweeper__cell-num--2',
      3: 'minesweeper__cell-num--3',
      4: 'minesweeper__cell-num--4',
      5: 'minesweeper__cell-num--5',
      6: 'minesweeper__cell-num--6',
      7: 'minesweeper__cell-num--7',
      8: 'minesweeper__cell-num--8',
    };
    return classMap[adjacentMines] || '';
  };

  // Calculate remaining mines, respecting limited flags setting
  const actualMineCount = state.actualMineCount ?? state.totalMines;
  const maxFlags = state.limitedFlags && state.maxFlags
    ? state.maxFlags
    : actualMineCount;
  const remainingMines = actualMineCount - state.flagsPlaced;
  const flagsRemaining = maxFlags - state.flagsPlaced;
  const totalCells = state.rows * state.cols;
  const nonMineCells = totalCells - actualMineCount;
  const progress = state.cellsRevealed / nonMineCells;

  return (
    <div className="minesweeper">
      {/* Active Settings Indicator */}
      {activeSettings.length > 0 && (
        <div className="minesweeper__settings-bar">
          <span className="minesweeper__settings-label">Active Settings:</span>
          {activeSettings.map((setting, idx) => (
            <Badge key={idx} variant="outline" className="minesweeper__settings-badge">
              {setting}
            </Badge>
          ))}
        </div>
      )}

      {/* Game Stats */}
      <div className="minesweeper__stats">
        <div className="minesweeper__stat">
          <Flag className="icon-xs minesweeper__stat-flag-red" />
          <span className="minesweeper__stat-value">{getRemainingMinesDisplay()}</span>
          <span className="minesweeper__stat-label">mines remaining</span>
          {state.mineCountRange && !state.mineCountHidden && (
            <span className="minesweeper__stat-range">(of {getMineCountDisplay()})</span>
          )}
        </div>
        {state.limitedFlags && (
          <div className="minesweeper__stat">
            <Flag className="icon-xs minesweeper__stat-flag-yellow" />
            <span className="minesweeper__stat-value">{flagsRemaining}</span>
            <span className="minesweeper__stat-label">flags remaining</span>
          </div>
        )}
        <div className="minesweeper__stat">
          <span className="minesweeper__stat-value">{state.cellsRevealed}</span>
          <span className="minesweeper__stat-label">/ {nonMineCells} cells revealed</span>
        </div>
      </div>

      {/* Progress Bar */}
      {!session.completed && (
        <div className="minesweeper__progress-track">
          <div
            className="minesweeper__progress-fill"
            style={{ width: `${progress * 100}%` }}
          />
        </div>
      )}

      {/* Mode Toggle */}
      {!session.completed && (
        <div className="minesweeper__mode-toggle">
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
            className="minesweeper__flag-btn"
          >
            <Flag className="icon-xs" />
            Flag
          </Button>
        </div>
      )}

      {/* Minesweeper Grid */}
      {state.grid.length === 0 ? (
        <div className="minesweeper__loading">
          <p className="minesweeper__loading-title">Loading game grid...</p>
          <p className="minesweeper__loading-hint">If this persists, please refresh the page.</p>
        </div>
      ) : (
        <div className="minesweeper__grid-wrapper">
          <div
            className="minesweeper__grid"
            style={{
              gridTemplateColumns: `repeat(${state.cols}, 1fr)`,
              lineHeight: '1',
            }}
          >
            {state.grid.map((row, rowIndex) => {
              if (!row || row.length === 0) return null;
              return row.map((cell, colIndex) => {
                const isRevealed = cell.state === 'revealed' || cell.state === 'exploded';
                const isFlagged = cell.state === 'flagged';
                const isExploded = cell.state === 'exploded';
                const isMine = cell.isMine && (isRevealed || session.completed);

                let cellStateClass = 'minesweeper__cell--hidden';
                if (isExploded) {
                  cellStateClass = 'minesweeper__cell--exploded';
                } else if (isMine && !isExploded) {
                  cellStateClass = 'minesweeper__cell--mine';
                } else if (isRevealed) {
                  cellStateClass = 'minesweeper__cell--revealed';
                } else if (isFlagged) {
                  cellStateClass = 'minesweeper__cell--flagged';
                }

                return (
                  <button
                    key={`${rowIndex}-${colIndex}`}
                    onClick={() => handleCellClick(rowIndex, colIndex)}
                    onContextMenu={(e) => handleCellRightClick(e, rowIndex, colIndex)}
                    disabled={disabled || session.completed || isRevealed}
                    className={`minesweeper__cell minesweeper__cell--sm-text ${cellStateClass}`}
                  >
                    <span className={`minesweeper__cell-inner ${isRevealed && !isMine ? getCellNumberClass(cell.adjacentMines) : ''}`}>
                      {getCellDisplay(cell)}
                    </span>
                  </button>
                );
              });
            })}
          </div>
        </div>
      )}

      {/* Instructions */}
      {!session.completed && (
        <div className="minesweeper__instructions">
          <p className="minesweeper__instruction-primary">
            {rightClickMode
              ? 'Flag mode: Click cells to place/remove flags'
              : 'Reveal mode: Click cells to reveal them'
            }
          </p>
          <p className="minesweeper__instruction-tip">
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
        <div className="minesweeper__mines-revealed">
          All mines have been revealed
        </div>
      )}
    </div>
  );
}
