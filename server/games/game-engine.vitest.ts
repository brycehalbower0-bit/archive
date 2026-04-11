import { describe, it, expect, vi, beforeEach } from "vitest";

// Mock storage before importing GameEngine to prevent FileStorage initialization.
vi.mock("../storage", () => ({
  storage: {
    getUserGameSessions: vi.fn().mockResolvedValue([]),
    createGameSession: vi.fn(),
    updateGameSession: vi.fn(),
    getGameSession: vi.fn(),
    createGameLog: vi.fn(),
    createGameStats: vi.fn(),
    updateGameStats: vi.fn(),
    getGameStats: vi.fn(),
    getDailyGauntlet: vi.fn(),
    updateDailyGauntlet: vi.fn(),
    createDailyGauntlet: vi.fn(),
    createLeaderboardEntry: vi.fn(),
  },
}));

// Also mock the logger to keep test output clean.
vi.mock("../lib/logger", () => ({
  logger: { info: vi.fn(), warn: vi.fn(), error: vi.fn(), debug: vi.fn() },
}));

import { GameEngine } from "./game-engine";
import type { IGame, GameState, GamePuzzle, MoveValidationResult, MoveResult } from "./game.interface";
import type { GameType } from "@shared/schema";

function makeFakeGame(type: GameType): IGame {
  return {
    gameType: type,
    name: `Test ${type}`,
    description: "Fake game for testing",
    generatePuzzle: vi.fn().mockResolvedValue({} as GamePuzzle),
    getInitialState: vi.fn().mockReturnValue({} as GameState),
    validateMove: vi.fn().mockResolvedValue({ valid: true } as MoveValidationResult),
    processMove: vi.fn().mockReturnValue({ newState: {}, won: false, lost: false } as MoveResult),
    checkWin: vi.fn().mockReturnValue(false),
    checkLoss: vi.fn().mockReturnValue(false),
    getHint: vi.fn().mockReturnValue(null),
    calculateScore: vi.fn().mockReturnValue(0),
  };
}

describe("GameEngine — registration and lookup", () => {
  let engine: GameEngine;

  beforeEach(() => {
    engine = new GameEngine();
  });

  it("registers a game and retrieves it by type", () => {
    const game = makeFakeGame("wordle");
    engine.registerGame(game);
    expect(engine.getGame("wordle")).toBe(game);
  });

  it("hasGame returns true after registration", () => {
    engine.registerGame(makeFakeGame("sudoku"));
    expect(engine.hasGame("sudoku")).toBe(true);
  });

  it("hasGame returns false for unregistered type", () => {
    expect(engine.hasGame("wordle")).toBe(false);
  });

  it("getAllGames returns all registered games", () => {
    engine.registerGame(makeFakeGame("wordle"));
    engine.registerGame(makeFakeGame("sudoku"));
    expect(engine.getAllGames()).toHaveLength(2);
  });

  it("getGame returns undefined for unregistered type", () => {
    expect(engine.getGame("wordle")).toBeUndefined();
  });

  it("startGameSession throws for unregistered game type", async () => {
    await expect(
      engine.startGameSession(1, "wordle", "practice", "easy")
    ).rejects.toThrow(/not registered/i);
  });
});
