import type { Express } from "express";
import { storage } from "../storage";
import { getBcrypt } from "../bcrypt-wrapper";
import { rateLimit } from "../rateLimit";
import { requireAuth, requireAdmin, createAuditLog, asyncHandler, validateIdParam } from "./helpers";
import { RATE_LIMIT_ADMIN_MAX, RATE_LIMIT_ADMIN_WINDOW_MS } from "../constants";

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
}
