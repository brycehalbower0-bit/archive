import { describe, it, expect, vi, beforeEach } from "vitest";

// Mock fs before importing to prevent real disk I/O.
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

vi.mock("./seed-data", () => ({
  inventoryItems: [],
  getMovieSeedData: vi.fn().mockResolvedValue([]),
}));

vi.mock("./permissions.store", () => ({
  seedDefaultToolPermissions: vi.fn().mockResolvedValue(undefined),
  seedDefaultToolPermissionsForAllUsers: vi.fn().mockResolvedValue(undefined),
  getUserPermissions: vi.fn().mockResolvedValue([]),
  hasPermission: vi.fn().mockResolvedValue(true),
  grantPermission: vi.fn().mockResolvedValue({}),
  revokePermission: vi.fn().mockResolvedValue({}),
  updateUserPermissions: vi.fn().mockResolvedValue([]),
}));

vi.mock("./budget.store", () => ({
  initializeDefaultCategories: vi.fn(),
  getAccounts: vi.fn().mockResolvedValue([]),
  getCategories: vi.fn().mockResolvedValue([]),
  getSubCategories: vi.fn().mockResolvedValue([]),
  getTransactions: vi.fn().mockResolvedValue([]),
  getRecurringTransactions: vi.fn().mockResolvedValue([]),
  bulkImportBudgetData: vi.fn().mockResolvedValue({ accounts: 0, categories: 0, subCategories: 0, transactions: 0, recurringTransactions: 0 }),
}));

vi.mock("../lib/logger", () => ({
  logger: { info: vi.fn(), warn: vi.fn(), error: vi.fn(), debug: vi.fn() },
}));

import { FileStorage } from "./file-storage";
import { UsernameTakenError } from "./users.store";

// Suppress env-var warn from seedMrepairAdmin during these tests
vi.stubEnv("DEV_ADMIN_PASSWORD", "");

async function freshStorage(): Promise<FileStorage> {
  const store = new FileStorage();
  await store.ensureInitialized();
  return store;
}

describe("createUser — username uniqueness enforcement", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("creates a user successfully when username is unique", async () => {
    const store = await freshStorage();
    const user = await store.createUser({
      username: "alice",
      password: "password123",
      role: "user",
    });
    expect(user.username).toBe("alice");
    expect(user.id).toBeGreaterThan(0);
  });

  it("throws UsernameTakenError on a sequential duplicate", async () => {
    const store = await freshStorage();
    await store.createUser({ username: "bob", password: "pass1", role: "user" });
    await expect(
      store.createUser({ username: "bob", password: "pass2", role: "user" })
    ).rejects.toThrow(UsernameTakenError);
  });

  it("throws UsernameTakenError message contains the username", async () => {
    const store = await freshStorage();
    await store.createUser({ username: "carol", password: "pass", role: "user" });
    await expect(
      store.createUser({ username: "carol", password: "other", role: "user" })
    ).rejects.toThrow("carol");
  });

  it("concurrent duplicate signup — exactly one succeeds", async () => {
    const store = await freshStorage();
    const results = await Promise.allSettled([
      store.createUser({ username: "dave", password: "pass1", role: "user" }),
      store.createUser({ username: "dave", password: "pass2", role: "user" }),
    ]);
    const fulfilled = results.filter(r => r.status === "fulfilled");
    const rejected = results.filter(r => r.status === "rejected");
    expect(fulfilled).toHaveLength(1);
    expect(rejected).toHaveLength(1);
    expect((rejected[0] as PromiseRejectedResult).reason).toBeInstanceOf(UsernameTakenError);
    // Only one user named "dave" in storage
    const daves = store.data.users.filter(u => u.username === "dave");
    expect(daves).toHaveLength(1);
  });

  it("different usernames do not interfere", async () => {
    const store = await freshStorage();
    const u1 = await store.createUser({ username: "eve", password: "pass", role: "user" });
    const u2 = await store.createUser({ username: "frank", password: "pass", role: "user" });
    expect(u1.id).not.toBe(u2.id);
    expect(store.data.users.filter(u => u.username === "eve" || u.username === "frank")).toHaveLength(2);
  });
});
