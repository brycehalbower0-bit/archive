import { describe, it, expect, vi, beforeEach } from "vitest";

// Mock fs before importing FileStorage to prevent real disk I/O.
vi.mock("fs", () => ({
  promises: {
    mkdir: vi.fn().mockResolvedValue(undefined),
    readFile: vi.fn().mockRejectedValue(Object.assign(new Error("ENOENT"), { code: "ENOENT" })),
    writeFile: vi.fn().mockResolvedValue(undefined),
    unlink: vi.fn().mockResolvedValue(undefined),
    chmod: vi.fn().mockResolvedValue(undefined),
    rename: vi.fn().mockResolvedValue(undefined),
  },
}));

// Mock seed-data so tests don't need movie/inventory fixtures on disk.
vi.mock("./seed-data", () => ({
  inventoryItems: [],
  getMovieSeedData: vi.fn().mockResolvedValue([]),
}));

// Mock permissions store — side-effect free for seed tests.
vi.mock("./permissions.store", () => ({
  seedDefaultToolPermissions: vi.fn().mockResolvedValue(undefined),
  seedDefaultToolPermissionsForAllUsers: vi.fn().mockResolvedValue(undefined),
  getUserPermissions: vi.fn().mockResolvedValue([]),
  hasPermission: vi.fn().mockResolvedValue(true),
  grantPermission: vi.fn().mockResolvedValue({}),
  revokePermission: vi.fn().mockResolvedValue({}),
  updateUserPermissions: vi.fn().mockResolvedValue([]),
}));

// Mock budget store (initializes default categories on createUser).
vi.mock("./budget.store", () => ({
  initializeDefaultCategories: vi.fn(),
  getAccounts: vi.fn().mockResolvedValue([]),
  getCategories: vi.fn().mockResolvedValue([]),
  getSubCategories: vi.fn().mockResolvedValue([]),
  getTransactions: vi.fn().mockResolvedValue([]),
  getRecurringTransactions: vi.fn().mockResolvedValue([]),
}));

vi.mock("../lib/logger", () => ({
  logger: { info: vi.fn(), warn: vi.fn(), error: vi.fn(), debug: vi.fn() },
}));

import { FileStorage } from "./file-storage";
import { logger } from "../lib/logger";

async function freshStorage(): Promise<FileStorage> {
  const store = new FileStorage();
  await store.ensureInitialized();
  return store;
}

describe("seedMrepairAdmin — idempotent boot seed", () => {
  beforeEach(() => {
    vi.unstubAllEnvs();
    vi.clearAllMocks();
  });

  it("creates Mrepair admin on fresh start when DEV_ADMIN_PASSWORD is set", async () => {
    vi.stubEnv("DEV_ADMIN_PASSWORD", "test-secret");

    const store = await freshStorage();

    const user = await store.getUserByUsername("Mrepair");
    expect(user).toBeDefined();
    expect(user?.username).toBe("Mrepair");
    expect(user?.role).toBe("admin");
    // Password must be stored as a bcrypt hash, not plaintext
    expect(user?.password).not.toBe("test-secret");
    expect(user?.password.startsWith("$2")).toBe(true);
  });

  it("no-ops and logs a warn when DEV_ADMIN_PASSWORD is not set", async () => {
    vi.stubEnv("DEV_ADMIN_PASSWORD", "");

    const store = await freshStorage();

    const user = await store.getUserByUsername("Mrepair");
    expect(user).toBeUndefined();

    expect(vi.mocked(logger.warn)).toHaveBeenCalledWith(
      expect.stringContaining("DEV_ADMIN_PASSWORD not set")
    );
  });

  it("does not overwrite an existing Mrepair account when env var is set", async () => {
    vi.stubEnv("DEV_ADMIN_PASSWORD", "first-password");
    const store = await freshStorage();

    const original = await store.getUserByUsername("Mrepair");
    expect(original).toBeDefined();
    const originalHash = original!.password;

    // Simulate a restart: run the seed logic again on the same in-memory store.
    // The Mrepair user already exists so the seed must skip.
    vi.stubEnv("DEV_ADMIN_PASSWORD", "changed-password");
    await (store as any).seedMrepairAdmin();

    const after = await store.getUserByUsername("Mrepair");
    expect(after?.password).toBe(originalHash);
    expect(vi.mocked(logger.info)).toHaveBeenCalledWith(
      expect.stringContaining("Mrepair admin account exists — skipping seed")
    );
  });
});
