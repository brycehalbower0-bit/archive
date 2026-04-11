import { promises as fs } from "fs";
import type { StorageData } from "./types";

import { logger } from '../lib/logger';
/**
 * Validates the minimal persisted data structure before deeper normalization/migration.
 */
export function validateStorageData(data: unknown): data is StorageData {
  if (!data || typeof data !== "object") return false;
  const record = data as Record<string, unknown>;

  if (!Array.isArray(record.users)) return false;
  if (!Array.isArray(record.items)) return false;
  if (!Array.isArray(record.userPreferences)) return false;
  if (!Array.isArray(record.auditLogs)) return false;
  if (typeof record.nextUserId !== "number") return false;
  if (typeof record.nextItemId !== "number") return false;
  if (typeof record.nextAuditLogId !== "number") return false;

  return true;
}

/**
 * Creates a sidecar backup file next to the main storage file.
 */
export async function createStorageBackup(dataFile: string): Promise<void> {
  try {
    const backupFile = `${dataFile}.backup`;
    try {
      await fs.access(dataFile);
      await fs.copyFile(dataFile, backupFile);
      await fs.chmod(backupFile, 0o600);
    } catch (err: any) {
      // File doesn't exist yet, no backup needed
      if (err.code !== "ENOENT") throw err;
    }
  } catch (err) {
    logger.error(`[STORAGE] Error creating backup:`, err);
    // Don't throw - backup failure shouldn't prevent saves
  }
}

/**
 * Builds a JSON-serializable snapshot of in-memory storage data.
 */
export function serializeStorageData(data: StorageData, dataVersion: number): Record<string, unknown> {
  return {
    version: dataVersion,
    ...data,
    users: data.users.map((u) => ({
      ...u,
      createdAt: u.createdAt instanceof Date ? u.createdAt.toISOString() : u.createdAt,
    })),
    auditLogs: data.auditLogs.map((log) => ({
      ...log,
      createdAt: log.createdAt instanceof Date ? log.createdAt.toISOString() : log.createdAt,
    })),
  };
}
