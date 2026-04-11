import { describe, it, expect, vi } from "vitest";

// Mock fs to prevent disk I/O during tests.
vi.mock("fs", () => ({
  promises: {
    mkdir: vi.fn().mockResolvedValue(undefined),
    readFile: vi.fn().mockRejectedValue(Object.assign(new Error("ENOENT"), { code: "ENOENT" })),
    writeFile: vi.fn().mockResolvedValue(undefined),
    rename: vi.fn().mockResolvedValue(undefined),
    unlink: vi.fn().mockResolvedValue(undefined),
  },
}));

vi.mock("./lib/logger", () => ({
  logger: { info: vi.fn(), warn: vi.fn(), error: vi.fn(), debug: vi.fn() },
}));

import { rateLimit } from "./rateLimit";
import type { Request, Response, NextFunction } from "express";

function makeReq(ip: string): Partial<Request> {
  return { ip, socket: { remoteAddress: ip } } as Partial<Request>;
}

function makeRes(): { status: ReturnType<typeof vi.fn>; json: ReturnType<typeof vi.fn>; setHeader: ReturnType<typeof vi.fn> } {
  const res = {
    setHeader: vi.fn(),
    status: vi.fn(),
    json: vi.fn(),
  };
  res.status.mockReturnValue(res);
  return res;
}

describe("rateLimit middleware", () => {
  it("allows requests under the limit", () => {
    const next: NextFunction = vi.fn();
    const mw = rateLimit(5, 60_000);
    const req = makeReq("10.0.0.1") as Request;
    const res = makeRes() as unknown as Response;

    mw(req, res, next);
    expect(next).toHaveBeenCalledOnce();
    expect(res.status).not.toHaveBeenCalled();
  });

  it("blocks requests after limit is exceeded", () => {
    const mw = rateLimit(3, 60_000);
    // Use a unique IP so this test's bucket is isolated.
    const ip = `10.1.${Date.now() % 256}.2`;
    const req = makeReq(ip) as Request;

    for (let i = 0; i < 3; i++) {
      const next: NextFunction = vi.fn();
      mw(req, makeRes() as unknown as Response, next);
    }

    // 4th request should be rejected.
    const next: NextFunction = vi.fn();
    const res = makeRes() as unknown as Response;
    mw(req, res, next);

    expect(next).not.toHaveBeenCalled();
    expect(res.status).toHaveBeenCalledWith(429);
  });

  it("sets X-RateLimit-Remaining header on allowed requests", () => {
    const mw = rateLimit(10, 60_000);
    const ip = `10.2.${Date.now() % 256}.3`;
    const req = makeReq(ip) as Request;
    const res = makeRes() as unknown as Response;
    const next: NextFunction = vi.fn();

    mw(req, res, next);

    expect(res.setHeader).toHaveBeenCalledWith("X-RateLimit-Remaining", "9");
  });
});
