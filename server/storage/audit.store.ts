import type { AuditLog } from "@shared/schema";
import type { StorageContext } from "./types";

export async function createAuditLog(
  ctx: StorageContext,
  log: Omit<AuditLog, "id" | "createdAt">
): Promise<AuditLog> {
  const newLog: AuditLog = {
    id: ctx.data.nextAuditLogId++,
    ...log,
    createdAt: new Date().toISOString(),
  };
  ctx.data.auditLogs.push(newLog);
  await ctx.forceSave();
  return newLog;
}

export async function getAuditLogs(
  ctx: StorageContext,
  filters?: { userId?: number; action?: string; limit?: number }
): Promise<AuditLog[]> {
  let logs = [...ctx.data.auditLogs];

  if (filters?.userId !== undefined) {
    logs = logs.filter(log => log.userId === filters.userId);
  }
  if (filters?.action) {
    logs = logs.filter(log => log.action === filters.action);
  }

  // Sort by createdAt descending (newest first)
  logs.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

  if (filters?.limit !== undefined && filters.limit > 0) {
    logs = logs.slice(0, filters.limit);
  }

  return logs;
}
