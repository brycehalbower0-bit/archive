/**
 * Custom Game Icons
 * Hand-drawn style icons for game types
 */

import { CustomIcon } from "./CustomIcon";

/**
 * Hand-drawn style Wordle icon
 */
export function WordleIcon({ size = 24, className }: { size?: number; className?: string }) {
  return (
    <CustomIcon size={size} className={className}>
      {/* Hand-drawn style grid with letters */}
      <path d="M4 8h16M4 12h16M4 16h16M8 4v16M12 4v16M16 4v16" 
        strokeWidth="2.5" 
        strokeLinecap="round"
        style={{ strokeDasharray: "2,1" }}
      />
    </CustomIcon>
  );
}

/**
 * Hand-drawn style Minesweeper icon
 */
export function MinesweeperIcon({ size = 24, className }: { size?: number; className?: string }) {
  return (
    <CustomIcon size={size} className={className}>
      {/* Grid with mine symbol */}
      <path d="M4 6h16M4 10h16M4 14h16M4 18h16M6 4v16M10 4v16M14 4v16M18 4v16" 
        strokeWidth="2" 
        strokeLinecap="round"
      />
      <circle cx="12" cy="12" r="3" fill="currentColor" opacity="0.3" />
      <path d="M12 9v6M9 12h6" strokeWidth="2" strokeLinecap="round" />
    </CustomIcon>
  );
}

/**
 * Hand-drawn style Sudoku icon
 */
export function SudokuIcon({ size = 24, className }: { size?: number; className?: string }) {
  return (
    <CustomIcon size={size} className={className}>
      {/* 9x9 grid with numbers */}
      <path d="M4 6h16M4 10h16M4 14h16M4 18h16M6 4v16M10 4v16M14 4v16M18 4v16" 
        strokeWidth="1.5" 
        strokeLinecap="round"
      />
      <path d="M4 10h16M10 4v16" strokeWidth="2.5" strokeLinecap="round" />
    </CustomIcon>
  );
}

/**
 * Hand-drawn style Crossword icon
 */
export function CrosswordIcon({ size = 24, className }: { size?: number; className?: string }) {
  return (
    <CustomIcon size={size} className={className}>
      {/* Crossword grid pattern */}
      <rect x="4" y="4" width="4" height="4" fill="currentColor" opacity="0.2" />
      <rect x="12" y="4" width="4" height="4" fill="currentColor" opacity="0.2" />
      <rect x="16" y="8" width="4" height="4" fill="currentColor" opacity="0.2" />
      <rect x="4" y="12" width="8" height="4" fill="currentColor" opacity="0.2" />
      <rect x="12" y="16" width="4" height="4" fill="currentColor" opacity="0.2" />
      <path d="M4 4h16v16H4z" strokeWidth="2" strokeLinecap="round" />
    </CustomIcon>
  );
}

/**
 * Hand-drawn style Word Search icon
 */
export function WordSearchIcon({ size = 24, className }: { size?: number; className?: string }) {
  return (
    <CustomIcon size={size} className={className}>
      {/* Grid with highlighted word */}
      <path d="M4 6h16M4 10h16M4 14h16M4 18h16M6 4v16M10 4v16M14 4v16M18 4v16" 
        strokeWidth="1.5" 
        strokeLinecap="round"
      />
      <path d="M6 6l4 4l4-4" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" fill="none" />
    </CustomIcon>
  );
}

/**
 * Hand-drawn style Math Puzzle icon
 */
export function MathPuzzleIcon({ size = 24, className }: { size?: number; className?: string }) {
  return (
    <CustomIcon size={size} className={className}>
      {/* Math symbols and equation */}
      <path d="M6 8h12M6 12h8M6 16h12" strokeWidth="2" strokeLinecap="round" />
      <path d="M14 12l4 4M18 12l-4 4" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="8" cy="8" r="1.5" fill="currentColor" opacity="0.6" />
      <circle cx="10" cy="16" r="1.5" fill="currentColor" opacity="0.6" />
      <path d="M4 6h16v12H4z" strokeWidth="1.5" strokeLinecap="round" opacity="0.3" />
    </CustomIcon>
  );
}

/**
 * Hand-drawn style Memory Game icon
 */
export function MemoryGameIcon({ size = 24, className }: { size?: number; className?: string }) {
  return (
    <CustomIcon size={size} className={className}>
      {/* Card/memory game pattern */}
      <rect x="5" y="6" width="6" height="8" rx="1" fill="currentColor" opacity="0.2" strokeWidth="2" />
      <rect x="13" y="6" width="6" height="8" rx="1" fill="currentColor" opacity="0.2" strokeWidth="2" />
      <rect x="5" y="10" width="6" height="8" rx="1" fill="currentColor" opacity="0.15" strokeWidth="2" />
      <rect x="13" y="10" width="6" height="8" rx="1" fill="currentColor" opacity="0.15" strokeWidth="2" />
      {/* Question marks to indicate hidden cards */}
      <path d="M8 10.5c0-0.5 0.5-1 1-1s1 0.5 1 1M7 12.5h2M9 14.5h1" strokeWidth="1.5" strokeLinecap="round" opacity="0.6" />
      <path d="M16 10.5c0-0.5 0.5-1 1-1s1 0.5 1 1M15 12.5h2M17 14.5h1" strokeWidth="1.5" strokeLinecap="round" opacity="0.6" />
    </CustomIcon>
  );
}
