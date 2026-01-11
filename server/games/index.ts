/**
 * Games module - exports all games and registers them with the game engine.
 */
import { gameEngine } from "./game-engine";
import { wordleGame } from "./wordle/wordle.game";
import { crosswordGame } from "./crossword/crossword.game";
import { wordSearchGame } from "./wordsearch/wordsearch.game";
import { sudokuGame } from "./sudoku/sudoku.game";
import { mathPuzzleGame } from "./mathpuzzle/mathpuzzle.game";
import { memoryGame } from "./memorygame/memorygame.game";
import { minesweeperGame } from "./minesweeper/minesweeper.game";

// Register all games with the game engine
gameEngine.registerGame(wordleGame);
gameEngine.registerGame(crosswordGame);
gameEngine.registerGame(wordSearchGame);
gameEngine.registerGame(sudokuGame);
gameEngine.registerGame(mathPuzzleGame);
gameEngine.registerGame(memoryGame);
gameEngine.registerGame(minesweeperGame);

export { gameEngine } from "./game-engine";
export { GameLogger } from "./logger";
export * from "./game.interface";
export * from "./difficulty";
