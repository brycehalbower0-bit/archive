import { useLocation } from "wouter";

export type PageContext = 
  | 'inventory' 
  | 'budget' 
  | 'wordle' 
  | 'crossword' 
  | 'wordsearch' 
  | 'sudoku' 
  | 'mathpuzzle' 
  | 'memorygame' 
  | 'minesweeper'
  | 'global';

/**
 * Hook to determine the current page context for contextual settings
 */
export function usePageContext(): PageContext {
  const [location] = useLocation();
  
  // Check for inventory pages
  if (location === '/inventory' || location.startsWith('/item/')) {
    return 'inventory';
  }
  
  // Check for budget page
  if (location === '/budget') {
    return 'budget';
  }
  
  // Check for specific game pages
  if (location === '/wordle' || location.startsWith('/games/wordle')) {
    return 'wordle';
  }
  if (location === '/crossword' || location.startsWith('/games/crossword')) {
    return 'crossword';
  }
  if (location === '/wordsearch' || location.startsWith('/games/wordsearch')) {
    return 'wordsearch';
  }
  if (location === '/sudoku' || location.startsWith('/games/sudoku')) {
    return 'sudoku';
  }
  if (location === '/mathpuzzle' || location.startsWith('/games/mathpuzzle')) {
    return 'mathpuzzle';
  }
  if (location === '/memorygame' || location.startsWith('/games/memorygame')) {
    return 'memorygame';
  }
  if (location === '/minesweeper' || location.startsWith('/games/minesweeper')) {
    return 'minesweeper';
  }
  
  // Default to global context
  return 'global';
}
