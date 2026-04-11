import { describe, it, expect } from "vitest";
import { wordleGame } from "./WordleGame";
import type { WordleState } from "./wordle.types";

function makeState(word: string, guesses: string[] = []): WordleState {
  return {
    word,
    guesses,
    feedback: [],
    maxAttempts: 6,
    wordLength: word.length,
  };
}

describe("WordleGame — validateMove", () => {
  it("accepts a valid guess of the correct length", async () => {
    const result = await wordleGame.validateMove(makeState("CRANE"), { word: "BRAIN" });
    expect(result.valid).toBe(true);
  });

  it("rejects a guess that is too short", async () => {
    const result = await wordleGame.validateMove(makeState("CRANE"), { word: "HI" });
    expect(result.valid).toBe(false);
    expect(result.error).toMatch(/5 letters/i);
  });

  it("rejects a guess containing non-letter characters", async () => {
    const result = await wordleGame.validateMove(makeState("CRANE"), { word: "12345" });
    expect(result.valid).toBe(false);
  });

  it("rejects a duplicate guess", async () => {
    const state = makeState("CRANE", ["BRAIN"]);
    const result = await wordleGame.validateMove(state, { word: "BRAIN" });
    expect(result.valid).toBe(false);
    expect(result.error).toMatch(/already guessed/i);
  });
});

describe("WordleGame — processMove feedback", () => {
  it("marks all letters correct when guess equals solution", () => {
    const { feedback, won } = wordleGame.processMove(makeState("CRANE"), { word: "CRANE" });
    expect(won).toBe(true);
    expect(feedback).toEqual(["correct", "correct", "correct", "correct", "correct"]);
  });

  it("marks wrong letters as 'wrong'", () => {
    // CRANE vs XXXXX — no overlap
    const { feedback } = wordleGame.processMove(makeState("CRANE"), { word: "SKIMP" });
    expect(feedback).toEqual(["wrong", "wrong", "wrong", "wrong", "wrong"]);
  });

  it("correctly distinguishes correct vs wrong-position", () => {
    // CRANE, guess TRACE:
    // T=wrong, R=correct(idx1), A=correct(idx2), C=wrong-position(in CRANE at 0), E=correct(idx4)
    const { feedback } = wordleGame.processMove(makeState("CRANE"), { word: "TRACE" });
    expect(feedback[1]).toBe("correct");   // R in right place
    expect(feedback[4]).toBe("correct");   // E in right place
    expect(feedback[3]).toBe("wrong-position"); // C exists but wrong place
    expect(feedback[0]).toBe("wrong");     // T not in CRANE
  });

  it("sets lost=true when max attempts reached without winning", () => {
    const state = makeState("CRANE", ["SKIMP", "BOLTS", "FIZZY", "DWELT", "HIPPO"]);
    state.feedback = state.guesses.map(() => Array(5).fill("wrong") as any);
    const { lost, won } = wordleGame.processMove(state, { word: "SKIMP" });
    expect(won).toBe(false);
    expect(lost).toBe(true);
  });
});
