import type { Express } from "express";
import { promises as fs } from "fs";
import { join } from "path";
import archiver from "archiver";
import { storage } from "../storage";
import { getBcrypt } from "../bcrypt-wrapper";
import { rateLimit } from "../rateLimit";
import { requireAuth, requireAdmin, createAuditLog, asyncHandler, validateIdParam } from "./helpers";
import { RATE_LIMIT_ADMIN_MAX, RATE_LIMIT_ADMIN_WINDOW_MS } from "../constants";
import { DATA_DIR, DATA_VERSION } from "../storage/types";
import { logger } from "../lib/logger";

function backupTimestamp(d: Date = new Date()): string {
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}${p(d.getSeconds())}`;
}

export function registerAdminRoutes(app: Express): void {
  // ==================== Admin Routes ====================
  app.get('/api/admin/users', requireAuth, requireAdmin, asyncHandler('GET_ALL_USERS', async (req, res) => {
    const userId = req.session.userId!;
    const users = await storage.getAllUsers();
    const safeUsers = users.map(u => ({ id: u.id, username: u.username, email: u.email, role: u.role, createdAt: u.createdAt }));
    await createAuditLog(userId, 'view', 'users', undefined, { count: users.length }, req);
    res.json(safeUsers);
  }));

  app.put('/api/admin/users/:id/role', requireAuth, requireAdmin, rateLimit(RATE_LIMIT_ADMIN_MAX, RATE_LIMIT_ADMIN_WINDOW_MS), asyncHandler('UPDATE_USER_ROLE', async (req, res) => {
    const targetUserId = validateIdParam(req, res, 'id');
    if (targetUserId === null) return;
    const userId = req.session.userId!;
    const { role } = req.body;
    if (!role || (role !== 'admin' && role !== 'user' && role !== 'tester')) {
      return res.status(400).json({ message: 'Invalid role' });
    }
    
    if (targetUserId === userId) {
      return res.status(400).json({ message: 'Cannot change your own role' });
    }
    
    const updatedUser = await storage.updateUserRole(targetUserId, role);
    await createAuditLog(userId, 'update_role', 'user', targetUserId, { newRole: role, targetUsername: updatedUser.username }, req);
    res.json({ id: updatedUser.id, username: updatedUser.username, role: updatedUser.role });
  }));

  // Reset a user's password to a new bcrypt-hashed value. Intended as the
  // recovery path for users who still have a plaintext password in
  // storage and are therefore blocked from logging in.
  app.post('/api/admin/users/:id/reset-password', requireAuth, requireAdmin, rateLimit(RATE_LIMIT_ADMIN_MAX, RATE_LIMIT_ADMIN_WINDOW_MS), asyncHandler('RESET_USER_PASSWORD', async (req, res) => {
    const targetUserId = validateIdParam(req, res, 'id');
    if (targetUserId === null) return;
    const adminUserId = req.session.userId!;
    const { newPassword } = req.body;

    if (typeof newPassword !== 'string' || newPassword.length < 8) {
      return res.status(400).json({ message: 'newPassword must be a string of at least 8 characters' });
    }

    const targetUser = await storage.getUserById(targetUserId);
    if (!targetUser) {
      return res.status(404).json({ message: 'User not found' });
    }

    const bcrypt = await getBcrypt();
    const hashedPassword = await bcrypt.hash(newPassword, 10);
    await storage.updateUserPassword(targetUserId, hashedPassword);

    await createAuditLog(adminUserId, 'reset_password', 'user', targetUserId, {
      targetUsername: targetUser.username,
    }, req);
    res.json({ id: targetUser.id, username: targetUser.username });
  }));

  app.get('/api/admin/audit-logs', requireAuth, requireAdmin, asyncHandler('GET_AUDIT_LOGS', async (req, res) => {
    const adminUserId = req.session.userId!;
    const userId = req.query.userId ? Number(req.query.userId) : undefined;
    const action = req.query.action as string | undefined;
    const limit = req.query.limit ? Number(req.query.limit) : 100;

    const logs = await storage.getAuditLogs({ userId, action, limit });
    await createAuditLog(adminUserId, 'view', 'audit_logs', undefined, {
      filterUserId: userId,
      filterAction: action,
      limit,
      resultCount: logs.length
    }, req);
    res.json(logs);
  }));

  app.get('/api/admin/data-backup', requireAuth, requireAdmin, asyncHandler('ADMIN_DATA_BACKUP_DOWNLOAD', async (req, res) => {
    const userId = req.session.userId!;
    const ts = backupTimestamp();
    const storageJsonPath = join(DATA_DIR, 'storage.json');
    const dbPath = join(DATA_DIR, 'app.db');
    const tempFile = join(DATA_DIR, `storage-backup-${Date.now()}.tmp`);

    // Verify storage.json is readable before we touch headers.
    let storageSize: number;
    try {
      const stat = await fs.stat(storageJsonPath);
      storageSize = stat.size;
    } catch (err) {
      logger.error('[BACKUP] Cannot stat storage.json:', err);
      res.status(500).json({ message: 'storage.json not found or unreadable' });
      return;
    }

    // Atomic snapshot copy so in-flight writes don't corrupt the archive entry.
    try {
      await fs.copyFile(storageJsonPath, tempFile);
    } catch (err) {
      logger.error('[BACKUP] Failed to copy storage.json to temp:', err);
      res.status(500).json({ message: 'Failed to create backup snapshot' });
      return;
    }

    // Check whether app.db exists yet.
    let dbSize: number | null = null;
    let dbExists = false;
    try {
      const stat = await fs.stat(dbPath);
      dbSize = stat.size;
      dbExists = true;
    } catch {
      dbExists = false;
    }

    const manifest = {
      timestamp: new Date().toISOString(),
      sourcePaths: {
        storageJson: storageJsonPath,
        appDb: dbExists ? dbPath : null,
      },
      byteSizes: { storageJson: storageSize, appDb: dbSize },
      schemaVersion: DATA_VERSION,
      nodeVersion: process.version,
      commitSha: process.env.COMMIT_SHA ?? process.env.GIT_COMMIT ?? null,
    };

    const zipFilename = `tools-backup-${ts}.zip`;

    // Audit log before streaming — non-blocking; createAuditLog never throws.
    await createAuditLog(userId, 'ADMIN_DATA_BACKUP_DOWNLOAD', 'data_backup', undefined, {
      timestamp: manifest.timestamp,
      storageJsonSize: storageSize,
      dbIncluded: dbExists,
    }, req);

    res.setHeader('Content-Type', 'application/zip');
    res.setHeader('Content-Disposition', `attachment; filename="${zipFilename}"`);
    res.setHeader('Cache-Control', 'no-store, no-cache');
    res.setHeader('Pragma', 'no-cache');

    await new Promise<void>((resolve, reject) => {
      const archive = archiver('zip', { zlib: { level: 6 } });

      const cleanup = () => { fs.unlink(tempFile).catch(() => {}); };

      // Cleanup on connection close covers both success and error paths.
      res.on('close', cleanup);

      archive.on('error', (err) => {
        logger.error('[BACKUP] Archiver error:', err);
        if (!res.headersSent) {
          reject(err);
        } else {
          // Headers already sent — can't send a new response; just end the stream.
          res.destroy();
          resolve();
        }
      });

      archive.on('finish', () => resolve());

      archive.pipe(res);

      archive.file(tempFile, { name: `storage-${ts}.json` });

      if (dbExists) {
        archive.file(dbPath, { name: `app-${ts}.db` });
      } else {
        archive.append(
          'SQLite database (app.db) is not populated yet. Phase 2 DB migration has not run.',
          { name: 'README.txt' }
        );
      }

      archive.append(JSON.stringify(manifest, null, 2), { name: 'backup-manifest.json' });

      archive.finalize();
    });
  }));
}
