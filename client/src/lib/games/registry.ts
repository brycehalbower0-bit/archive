import type { GameType } from "@shared/schema";
import type { ClientGameBase } from "./core/GameBase";
import { wordleGame } from "./wordle/WordleGame";
import { sudokuGame } from "./sudoku/SudokuGame";
import { crosswordGame } from "./crossword/CrosswordGame";
import { wordSearchGame } from "./wordsearch/WordSearchGame";
import { mathPuzzleGame } from "./mathpuzzle/MathPuzzleGame";
import { memoryGame } from "./memorygame/MemoryGame";
import { minesweeperGame } from "./minesweeper/MinesweeperGame";

/**
 * Registry of client-side game implementations.
 * Maps game types to their client-side game logic instances.
 */
class GameRegistry {
  private games: Map<GameType, ClientGameBase> = new Map();

  constructor() {
    // Register all games
    this.register(wordleGame);
    this.register(sudokuGame);
    this.register(crosswordGame);
    this.register(wordSearchGame);
    this.register(mathPuzzleGame);
    this.register(memoryGame);
    this.register(minesweeperGame);
  }

  register(game: ClientGameBase): void {
    this.games.set(game.gameType, game);
  }

  get(gameType: GameType): ClientGameBase | undefined {
    return this.games.get(gameType);
  }

  has(gameType: GameType): boolean {
    return this.games.has(gameType);
  }

  getAll(): ClientGameBase[] {
    return Array.from(this.games.values());
  }
}

export const gameRegistry = new GameRegistry();
