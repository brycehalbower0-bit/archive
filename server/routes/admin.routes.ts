import type { Express } from "express";
import { storage } from "../storage";
import { requireAuth, requireRole, createAuditLog, asyncHandler, validateIdParam } from "./helpers";

export function registerAdminRoutes(app: Express): void {
  // ==================== Admin Routes ====================
  app.get('/api/admin/users', requireAuth, requireRole(['admin']), asyncHandler('GET_ALL_USERS', async (req, res) => {
    const userId = req.session.userId!;
    const users = await storage.getAllUsers();
    const safeUsers = users.map(u => ({ id: u.id, username: u.username, email: u.email, role: u.role, createdAt: u.createdAt }));
    await createAuditLog(userId, 'view', 'users', undefined, { count: users.length }, req);
    res.json(safeUsers);
  }));

  app.put('/api/admin/users/:id/role', requireAuth, requireRole(['admin']), asyncHandler('UPDATE_USER_ROLE', async (req, res) => {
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

  app.get('/api/admin/audit-logs', requireAuth, requireRole(['admin']), asyncHandler('GET_AUDIT_LOGS', async (req, res) => {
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
