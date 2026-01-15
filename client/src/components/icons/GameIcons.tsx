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
