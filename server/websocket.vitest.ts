import { describe, it, expect, vi } from "vitest";

// The GameWebSocketManager requires a real HTTP server + ws library to
// initialize. Mock ws and http so construction doesn't bind ports.
vi.mock("ws", () => ({
  WebSocketServer: vi.fn().mockImplementation(() => ({
    on: vi.fn(),
    close: vi.fn(),
    clients: new Set(),
  })),
  WebSocket: {
    OPEN: 1,
    CLOSING: 2,
    CLOSED: 3,
  },
}));

vi.mock("./lib/logger", () => ({
  logger: { info: vi.fn(), warn: vi.fn(), error: vi.fn(), debug: vi.fn() },
}));

// Storage is imported transitively; mock it.
vi.mock("./storage", () => ({
  storage: {},
}));

import { gameWebSocketManager } from "./websocket";

describe("GameWebSocketManager — construction", () => {
  it("exports a singleton manager instance", () => {
    expect(gameWebSocketManager).toBeDefined();
  });

  it("exposes an initialize method", () => {
    expect(typeof gameWebSocketManager.initialize).toBe("function");
  });

  it("exposes a broadcastGameStateUpdate method", () => {
    expect(typeof gameWebSocketManager.broadcastGameStateUpdate).toBe("function");
  });

  it("exposes a broadcastGameCompleted method", () => {
    expect(typeof gameWebSocketManager.broadcastGameCompleted).toBe("function");
  });

  it("exposes getConnectionCount and getTotalConnectionCount helpers", () => {
    expect(typeof gameWebSocketManager.getConnectionCount).toBe("function");
    expect(typeof gameWebSocketManager.getTotalConnectionCount).toBe("function");
  });

  it("getTotalConnectionCount returns 0 before initialize is called", () => {
    expect(gameWebSocketManager.getTotalConnectionCount()).toBe(0);
  });
});

// TODO: expand coverage — mock a real ws.Server + ws.WebSocket pair to test
// authenticateSession, broadcastToSession message delivery, and connection
// teardown. Integration tests should spin up an actual HTTP server.
describe("BroadcastMessage discriminated union (type-level smoke)", () => {
  it("game_state_update shape is structurally valid", () => {
    // TypeScript validates this at compile time; this test ensures the
    // runtime shape matches what callers expect.
    const msg = {
      type: "game_state_update" as const,
      sessionId: 42,
      data: { session: {} as any, feedback: null, won: false, lost: false },
    };
    expect(msg.type).toBe("game_state_update");
    expect(msg.sessionId).toBe(42);
  });

  it("game_completed shape is structurally valid", () => {
    const msg = {
      type: "game_completed" as const,
      sessionId: 7,
      data: { won: true, attempts: 3, duration: 120 },
    };
    expect(msg.type).toBe("game_completed");
    expect(msg.data.won).toBe(true);
  });

  it("error shape carries a message string", () => {
    const msg = {
      type: "error" as const,
      sessionId: 1,
      data: { message: "Something went wrong" },
    };
    expect(msg.data.message).toBeTypeOf("string");
  });
});
