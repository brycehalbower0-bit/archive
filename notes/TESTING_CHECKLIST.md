# Games System Rework - Testing Checklist

## Phase 1: Client-Side Game Library ✅
- [x] All 7 games have client-side implementations
- [x] Game registry properly registers all games
- [x] use-game-logic hook works correctly
- [x] Move validation happens client-side
- [x] Move processing happens client-side

## Phase 2: Practice Mode ✅
- [x] Practice mode generates unique puzzles (server-side)
- [x] Practice stats don't affect daily streaks
- [x] Practice mode has separate difficulty tracking

## Phase 3: Routing & Landing Pages ✅
- [x] All 7 games have individual landing pages
- [x] Routes are properly configured in App.tsx
- [x] Landing pages show stats and play options

## Phase 4: Server Simplification ✅
- [x] Server accepts state updates directly
- [x] Server still generates puzzles
- [x] Server handles session persistence
- [x] Statistics only update for daily mode

## Testing Required

### 1. Wordle Game
- [ ] Start daily game - verify puzzle loads
- [ ] Make a move - verify instant feedback
- [ ] Complete game - verify stats update
- [ ] Start practice game - verify unique puzzle
- [ ] Practice game doesn't affect daily streak

### 2. Sudoku Game
- [ ] Start daily game - verify puzzle loads
- [ ] Make moves - verify instant updates
- [ ] Complete game - verify win detection
- [ ] Practice mode works correctly

### 3. Crossword Game
- [ ] Start game - verify clues load
- [ ] Fill answers - verify validation
- [ ] Complete all clues - verify win

### 4. WordSearch Game
- [ ] Start game - verify grid and words load
- [ ] Select cells - verify selection works
- [ ] Submit word - verify feedback
- [ ] Find all words - verify win

### 5. MathPuzzle Game
- [ ] Start game - verify equations load
- [ ] Submit answers - verify validation
- [ ] Complete all equations - verify win

### 6. MemoryGame
- [ ] Start game - verify sequence displays
- [ ] Input sequence - verify validation
- [ ] Complete sequence - verify win
- [ ] Wrong input - verify loss

### 7. Minesweeper Game
- [ ] Start daily game - verify safe start
- [ ] Reveal cells - verify cascading reveal
- [ ] Flag mines - verify flagging works
- [ ] Complete game - verify win
- [ ] Click mine - verify loss
- [ ] Practice mode - verify mines generate on first click

### 8. Landing Pages
- [ ] Navigate to /wordle - verify page loads
- [ ] Navigate to /sudoku - verify page loads
- [ ] Navigate to /crossword - verify page loads
- [ ] Navigate to /wordsearch - verify page loads
- [ ] Navigate to /mathpuzzle - verify page loads
- [ ] Navigate to /memorygame - verify page loads
- [ ] Navigate to /minesweeper - verify page loads
- [ ] All pages show correct stats
- [ ] Daily and practice buttons work

### 9. Performance
- [ ] Moves process instantly (no API delay)
- [ ] State updates are smooth
- [ ] No blocking operations during gameplay

### 10. Statistics & Leaderboards
- [ ] Daily games update stats correctly
- [ ] Practice games don't affect daily streaks
- [ ] Leaderboard submissions work
- [ ] Stats display correctly on landing pages

## Known Implementation Details

1. **Initial State**: Server generates initial state from puzzle. Client uses this state directly. This is compatible because both use the same puzzle structure.

2. **Move Processing**: All moves are validated and processed client-side for instant feedback, then state is sent to server for persistence.

3. **Practice Mode**: Server generates random puzzles for practice mode. Each practice game gets a unique puzzleId with timestamp and random bytes.

4. **Stats Separation**: Server's `updateGameStatistics` only runs for daily mode. Practice mode games don't affect streaks or daily stats.

5. **Backward Compatibility**: Server route accepts both `move` (old flow) and `state` (new flow) for smooth migration.
