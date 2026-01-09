import type { Express, Request, Response, NextFunction } from "express";
import type { Server } from "http";
import { storage } from "./storage";
import { api } from "@shared/routes";
import { z } from "zod";
import type { UserRole } from "@shared/schema";
import { rateLimit } from "./rateLimit";

// ==================== Helper Functions ====================

/**
 * Logs backend operations with timestamps and phases.
 */
function logBackend(action: string, phase: 'start' | 'success' | 'error', details?: Record<string, unknown>): void {
  const timestamp = new Date().toISOString();
  const prefix = phase === 'start' ? '[BACKEND START]' : phase === 'success' ? '[BACKEND COMPLETE]' : '[BACKEND ERROR]';
  console.log(`${prefix} ${timestamp} | ${action}`, details ? JSON.stringify(details) : '');
}

/**
 * Middleware to require authentication.
 */
function requireAuth(req: Request, res: Response, next: NextFunction): void {
  if (!req.session.userId) {
    return res.status(401).json({ message: 'Not authenticated' });
  }
  next();
}

/**
 * Middleware factory to require specific user roles.
 */
function requireRole(allowedRoles: UserRole[]) {
  return async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    if (!req.session.userId) {
      res.status(401).json({ message: 'Not authenticated' });
      return;
    }
    
    try {
      const user = await storage.getUserById(req.session.userId);
      if (!user) {
        res.status(401).json({ message: 'User not found' });
        return;
      }
      
      if (!allowedRoles.includes(user.role)) {
        res.status(403).json({ message: 'Insufficient permissions' });
        return;
      }
      
      (req as any).user = user; // Attach user to request
      next();
    } catch (err) {
      res.status(500).json({ message: 'Server error' });
    }
  };
}

/**
 * Creates an audit log entry for tracking user actions.
 * Does not throw errors to avoid breaking the request flow.
 */
async function createAuditLog(
  userId: number,
  action: string,
  resource: string,
  resourceId?: number,
  details?: Record<string, unknown>,
  req?: Request
): Promise<void> {
  try {
    // Get IP address, handling proxy headers
    const ipAddress = req?.ip || 
                     req?.headers['x-forwarded-for']?.toString().split(',')[0]?.trim() ||
                     req?.socket.remoteAddress ||
                     'unknown';
    
    await storage.createAuditLog({
      userId,
      action,
      resource,
      resourceId,
      details,
      ipAddress: ipAddress.toString(),
      userAgent: req?.get('user-agent'),
    });
  } catch (err) {
    // Don't fail the request if audit logging fails
    console.error('Failed to create audit log:', err);
  }
}

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  // Ensure storage is initialized before accepting requests
  await storage.ensureInitialized();
  // ==================== Authentication Routes ====================
  app.post(api.auth.login.path, rateLimit(5, 15 * 60 * 1000), async (req, res) => {
    logBackend('LOGIN', 'start', { username: req.body.username });
    try {
      const input = api.auth.login.input.parse(req.body);
      const user = await storage.getUserByUsername(input.username);
      
      if (!user || user.password !== input.password) {
        logBackend('LOGIN', 'error', { reason: 'Invalid credentials' });
        // Log failed login attempt
        await createAuditLog(0, 'login_failed', 'auth', undefined, { 
          username: input.username, 
          reason: 'Invalid credentials' 
        }, req);
        return res.status(401).json({ message: 'Invalid username or password' });
      }
      
      req.session.userId = user.id;
      logBackend('LOGIN', 'success', { userId: user.id, username: user.username });
      await createAuditLog(user.id, 'login', 'auth', undefined, { method: 'password' }, req);
      res.json({ id: user.id, username: user.username, role: user.role });
    } catch (err) {
      if (err instanceof z.ZodError) {
        logBackend('LOGIN', 'error', { validation: err.errors[0].message });
        return res.status(400).json({ message: err.errors[0].message });
      }
      logBackend('LOGIN', 'error', { error: String(err) });
      res.status(500).json({ message: 'Server error' });
    }
  });

  app.post(api.auth.signup.path, rateLimit(3, 60 * 60 * 1000), async (req, res) => {
    logBackend('SIGNUP', 'start', { username: req.body.username });
    try {
      const input = api.auth.signup.input.parse(req.body);
      
      const existingUser = await storage.getUserByUsername(input.username);
      if (existingUser) {
        logBackend('SIGNUP', 'error', { reason: 'Username already exists' });
        return res.status(400).json({ message: 'Username already taken' });
      }
      
      const user = await storage.createUser({
        username: input.username,
        password: input.password,
      });
      
      req.session.userId = user.id;
      logBackend('SIGNUP', 'success', { userId: user.id, username: user.username });
      await createAuditLog(user.id, 'signup', 'auth', undefined, { method: 'password' }, req);
      res.status(201).json({ id: user.id, username: user.username, role: user.role });
    } catch (err) {
      if (err instanceof z.ZodError) {
        logBackend('SIGNUP', 'error', { validation: err.errors[0].message });
        return res.status(400).json({ message: err.errors[0].message });
      }
      logBackend('SIGNUP', 'error', { error: String(err) });
      res.status(500).json({ message: 'Server error' });
    }
  });

  app.post(api.auth.logout.path, requireAuth, async (req, res) => {
    const userId = req.session.userId!;
    logBackend('LOGOUT', 'start', { userId });
    req.session.destroy(async (err) => {
      if (err) {
        logBackend('LOGOUT', 'error', { error: String(err) });
        return res.status(500).json({ message: 'Failed to logout' });
      }
      await createAuditLog(userId, 'logout', 'auth', undefined, {}, req);
      logBackend('LOGOUT', 'success', {});
      res.json({ message: 'Logged out successfully' });
    });
  });

  app.get(api.auth.googleUrl.path, (req, res) => {
    logBackend('GOOGLE_URL', 'start', {});
    try {
      const clientId = process.env.GOOGLE_CLIENT_ID;
      const frontendUrl = process.env.FRONTEND_URL || `${req.protocol}://${req.get('host')}`;
      // Remove trailing slash if present to ensure consistent redirect URI
      const baseUrl = frontendUrl.replace(/\/$/, '');
      const redirectUri = `${baseUrl}/auth/google/callback`;
      const scope = 'openid email profile';
      
      if (!clientId) {
        logBackend('GOOGLE_URL', 'error', { reason: 'GOOGLE_CLIENT_ID not configured' });
        return res.status(500).json({ message: 'Google OAuth not configured' });
      }
      
      // Log the redirect URI for debugging
      console.log(`[GOOGLE_OAUTH] Redirect URI: ${redirectUri}`);
      logBackend('GOOGLE_URL', 'success', { redirectUri });
      
      const authUrl = `https://accounts.google.com/o/oauth2/v2/auth?` +
        `client_id=${encodeURIComponent(clientId)}&` +
        `redirect_uri=${encodeURIComponent(redirectUri)}&` +
        `response_type=code&` +
        `scope=${encodeURIComponent(scope)}&` +
        `access_type=offline&` +
        `prompt=consent`;
      
      res.json({ url: authUrl });
    } catch (err) {
      logBackend('GOOGLE_URL', 'error', { error: String(err) });
      res.status(500).json({ message: 'Server error' });
    }
  });

  // OAuth callback handler - redirects to frontend with code
  app.get('/auth/google/callback', async (req, res) => {
    const code = req.query.code as string;
    const error = req.query.error as string;
    
    if (error) {
      logBackend('GOOGLE_CALLBACK', 'error', { error });
      return res.redirect(`/?oauth_error=${encodeURIComponent(error)}`);
    }
    
    if (!code) {
      logBackend('GOOGLE_CALLBACK', 'error', { reason: 'No code provided' });
      return res.redirect('/?oauth_error=no_code');
    }
    
    // Redirect to frontend with code
    res.redirect(`/?oauth_code=${encodeURIComponent(code)}`);
  });

  app.post(api.auth.google.path, async (req, res) => {
    logBackend('GOOGLE_LOGIN', 'start', {});
    try {
      const input = api.auth.google.input.parse(req.body);
      const clientId = process.env.GOOGLE_CLIENT_ID;
      const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
      const frontendUrl = process.env.FRONTEND_URL || `${req.protocol}://${req.get('host')}`;
      // Remove trailing slash if present to ensure consistent redirect URI
      const baseUrl = frontendUrl.replace(/\/$/, '');
      const redirectUri = `${baseUrl}/auth/google/callback`;
      
      if (!clientId || !clientSecret) {
        logBackend('GOOGLE_LOGIN', 'error', { reason: 'Google OAuth not configured' });
        return res.status(500).json({ message: 'Google OAuth not configured' });
      }
      
      // Exchange code for token
      const tokenResponse = await fetch('https://oauth2.googleapis.com/token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
          code: input.code,
          client_id: clientId,
          client_secret: clientSecret,
          redirect_uri: redirectUri,
          grant_type: 'authorization_code',
        }),
      });
      
      if (!tokenResponse.ok) {
        const errorData = await tokenResponse.text();
        logBackend('GOOGLE_LOGIN', 'error', { reason: 'Token exchange failed', details: errorData });
        return res.status(401).json({ message: 'Invalid authorization code' });
      }
      
      const tokenData = await tokenResponse.json();
      const accessToken = tokenData.access_token;
      
      // Get user info from Google
      const userInfoResponse = await fetch('https://www.googleapis.com/oauth2/v2/userinfo', {
        headers: { Authorization: `Bearer ${accessToken}` },
      });
      
      if (!userInfoResponse.ok) {
        logBackend('GOOGLE_LOGIN', 'error', { reason: 'Failed to get user info' });
        return res.status(401).json({ message: 'Failed to get user information' });
      }
      
      const googleUser = await userInfoResponse.json();
      const { id: googleId, email, name } = googleUser;
      
      if (!googleId || !email) {
        logBackend('GOOGLE_LOGIN', 'error', { reason: 'Missing user info' });
        return res.status(401).json({ message: 'Invalid user information' });
      }
      
      // Find or create user
      let isNewUser = false;
      let user = await storage.getUserByGoogleId(googleId);
      if (!user) {
        user = await storage.createGoogleUser(googleId, email, name || email.split('@')[0]);
        isNewUser = true;
        logBackend('GOOGLE_LOGIN', 'success', { userId: user.id, username: user.username, action: 'created' });
        // Log account creation
        await createAuditLog(user.id, 'create', 'user', user.id, { method: 'google', email }, req);
      } else {
        // Update user info if it has changed (e.g., name or email changed in Google account)
        user = await storage.updateGoogleUserInfo(user.id, email, name || email.split('@')[0]);
        logBackend('GOOGLE_LOGIN', 'success', { userId: user.id, username: user.username, action: 'existing', updated: true });
      }
      
      // Set session to sign the user in (works for both new and existing users)
      req.session.userId = user.id;
      
      // Save session explicitly to ensure it's persisted
      await new Promise<void>((resolve, reject) => {
        req.session.save((err) => {
          if (err) reject(err);
          else resolve();
        });
      });
      
      // Log successful login
      await createAuditLog(user.id, 'login', 'auth', undefined, { method: 'google', isNewUser }, req);
      
      res.json({ id: user.id, username: user.username, role: user.role });
    } catch (err) {
      if (err instanceof z.ZodError) {
        logBackend('GOOGLE_LOGIN', 'error', { validation: err.errors[0].message });
        return res.status(400).json({ message: err.errors[0].message });
      }
      logBackend('GOOGLE_LOGIN', 'error', { error: String(err) });
      res.status(500).json({ message: 'Server error' });
    }
  });

  app.get(api.auth.me.path, async (req, res) => {
    logBackend('GET_ME', 'start', { userId: req.session.userId });
    if (!req.session.userId) {
      logBackend('GET_ME', 'error', { reason: 'Not authenticated' });
      return res.status(401).json({ message: 'Not authenticated' });
    }
    
    try {
      const user = await storage.getUserById(req.session.userId);
      if (!user) {
        logBackend('GET_ME', 'error', { reason: 'User not found' });
        return res.status(401).json({ message: 'User not found' });
      }
      logBackend('GET_ME', 'success', { userId: user.id, username: user.username });
      res.json({ id: user.id, username: user.username, role: user.role });
    } catch (err) {
      logBackend('GET_ME', 'error', { error: String(err) });
      res.status(500).json({ message: 'Server error' });
    }
  });

  // ==================== User Preferences Routes ====================
  app.get(api.preferences.get.path, requireAuth, async (req, res) => {
    const userId = req.session.userId!;
    logBackend('GET_PREFERENCES', 'start', { userId });
    try {
      const prefs = await storage.getUserPreferences(userId);
      const result = prefs || {
        themeMode: 'system' as const,
        uiScale: 'medium' as const,
        customColors: null,
      };
      logBackend('GET_PREFERENCES', 'success', { userId });
      res.json(result);
    } catch (err) {
      logBackend('GET_PREFERENCES', 'error', { error: String(err) });
      res.status(500).json({ message: 'Server error' });
    }
  });

  app.put(api.preferences.save.path, requireAuth, async (req, res) => {
    const userId = req.session.userId!;
    logBackend('SAVE_PREFERENCES', 'start', { userId });
    try {
      const input = api.preferences.save.input.parse(req.body);
      const prefs = await storage.saveUserPreferences({
        userId,
        themeMode: input.themeMode,
        uiScale: input.uiScale,
        customColors: input.customColors,
      });
      await createAuditLog(userId, 'update', 'preferences', userId, { 
        themeMode: input.themeMode, 
        uiScale: input.uiScale 
      }, req);
      logBackend('SAVE_PREFERENCES', 'success', { userId });
      res.json(prefs);
    } catch (err) {
      if (err instanceof z.ZodError) {
        logBackend('SAVE_PREFERENCES', 'error', { validation: err.errors[0].message });
        return res.status(400).json({ message: err.errors[0].message });
      }
      logBackend('SAVE_PREFERENCES', 'error', { error: String(err) });
      res.status(500).json({ message: 'Server error' });
    }
  });

  // ==================== Item Routes ====================
  app.get(api.items.list.path, requireAuth, async (req, res) => {
    const userId = req.session.userId!;
    const search = req.query.search as string | undefined;
    logBackend('GET_ITEMS', 'start', { userId, search });
    try {
      const items = await storage.getItems(userId, search);
      logBackend('GET_ITEMS', 'success', { count: items.length });
      res.json(items);
    } catch (err) {
      logBackend('GET_ITEMS', 'error', { error: String(err) });
      res.status(500).json({ message: 'Server error' });
    }
  });

  app.get(api.items.get.path, requireAuth, async (req, res) => {
    const userId = req.session.userId!;
    const id = Number(req.params.id);
    logBackend('GET_ITEM', 'start', { userId, id });
    try {
      const item = await storage.getItem(id);
      if (!item) {
        logBackend('GET_ITEM', 'success', { id, found: false });
        return res.status(404).json({ message: 'Item not found' });
      }
      if (item.userId !== userId) {
        logBackend('GET_ITEM', 'error', { id, reason: 'Not authorized' });
        return res.status(404).json({ message: 'Item not found' });
      }
      logBackend('GET_ITEM', 'success', { id, found: true });
      res.json(item);
    } catch (err) {
      logBackend('GET_ITEM', 'error', { id, error: String(err) });
      res.status(500).json({ message: 'Server error' });
    }
  });

  app.post(api.items.create.path, requireAuth, async (req, res) => {
    const userId = req.session.userId!;
    logBackend('CREATE_ITEM', 'start', { userId, body: req.body });
    try {
      const input = api.items.create.input.parse(req.body);
      const item = await storage.createItem(userId, input);
      await createAuditLog(userId, 'create', 'item', item.id, { name: item.name }, req);
      logBackend('CREATE_ITEM', 'success', { id: item.id, name: item.name });
      res.status(201).json(item);
    } catch (err) {
      if (err instanceof z.ZodError) {
        logBackend('CREATE_ITEM', 'error', { validation: err.errors[0].message });
        return res.status(400).json({
          message: err.errors[0].message,
          field: err.errors[0].path.join('.'),
        });
      }
      logBackend('CREATE_ITEM', 'error', { error: String(err) });
      res.status(500).json({ message: 'Server error' });
    }
  });

  app.put(api.items.update.path, requireAuth, async (req, res) => {
    const userId = req.session.userId!;
    const id = Number(req.params.id);
    logBackend('UPDATE_ITEM', 'start', { userId, id, body: req.body });
    try {
      const input = api.items.update.input.parse(req.body);
      const existing = await storage.getItem(id);
      if (!existing) {
        logBackend('UPDATE_ITEM', 'error', { id, notFound: true });
        return res.status(404).json({ message: 'Item not found' });
      }
      if (existing.userId !== userId) {
        logBackend('UPDATE_ITEM', 'error', { id, reason: 'Not authorized' });
        return res.status(404).json({ message: 'Item not found' });
      }
      const updated = await storage.updateItem(id, input);
      await createAuditLog(userId, 'update', 'item', id, { name: updated.name }, req);
      logBackend('UPDATE_ITEM', 'success', { id: updated.id, name: updated.name });
      res.json(updated);
    } catch (err) {
      if (err instanceof z.ZodError) {
        logBackend('UPDATE_ITEM', 'error', { id, validation: err.errors[0].message });
        return res.status(400).json({
          message: err.errors[0].message,
          field: err.errors[0].path.join('.'),
        });
      }
      logBackend('UPDATE_ITEM', 'error', { id, error: String(err) });
      res.status(500).json({ message: 'Server error' });
    }
  });

  app.delete(api.items.delete.path, requireAuth, async (req, res) => {
    const userId = req.session.userId!;
    const id = Number(req.params.id);
    logBackend('DELETE_ITEM', 'start', { userId, id });
    try {
      const existing = await storage.getItem(id);
      if (!existing) {
        logBackend('DELETE_ITEM', 'error', { id, notFound: true });
        return res.status(404).json({ message: 'Item not found' });
      }
      if (existing.userId !== userId) {
        logBackend('DELETE_ITEM', 'error', { id, reason: 'Not authorized' });
        return res.status(404).json({ message: 'Item not found' });
      }
      await storage.deleteItem(id);
      await createAuditLog(userId, 'delete', 'item', id, { name: existing.name }, req);
      logBackend('DELETE_ITEM', 'success', { id, name: existing.name });
      res.sendStatus(204);
    } catch (err) {
      logBackend('DELETE_ITEM', 'error', { id, error: String(err) });
      res.status(500).json({ message: 'Server error' });
    }
  });

  // ==================== Admin Routes ====================
  app.get('/api/admin/users', requireAuth, requireRole(['admin']), async (req, res) => {
    const userId = req.session.userId!;
    logBackend('GET_ALL_USERS', 'start', { userId });
    try {
      const users = await storage.getAllUsers();
      // Don't send passwords
      const safeUsers = users.map(u => ({ id: u.id, username: u.username, email: u.email, role: u.role, createdAt: u.createdAt }));
      await createAuditLog(userId, 'view', 'users', undefined, { count: users.length }, req);
      logBackend('GET_ALL_USERS', 'success', { count: users.length });
      res.json(safeUsers);
    } catch (err) {
      logBackend('GET_ALL_USERS', 'error', { error: String(err) });
      res.status(500).json({ message: 'Server error' });
    }
  });

  app.put('/api/admin/users/:id/role', requireAuth, requireRole(['admin']), async (req, res) => {
    const targetUserId = Number(req.params.id);
    const userId = req.session.userId!;
    logBackend('UPDATE_USER_ROLE', 'start', { userId, targetUserId, body: req.body });
    try {
      const { role } = req.body;
      if (!role || (role !== 'admin' && role !== 'user' && role !== 'tester')) {
        return res.status(400).json({ message: 'Invalid role' });
      }
      
      if (targetUserId === userId) {
        return res.status(400).json({ message: 'Cannot change your own role' });
      }
      
      const updatedUser = await storage.updateUserRole(targetUserId, role);
      await createAuditLog(userId, 'update_role', 'user', targetUserId, { newRole: role, targetUsername: updatedUser.username }, req);
      logBackend('UPDATE_USER_ROLE', 'success', { targetUserId, role });
      res.json({ id: updatedUser.id, username: updatedUser.username, role: updatedUser.role });
    } catch (err) {
      logBackend('UPDATE_USER_ROLE', 'error', { error: String(err) });
      res.status(500).json({ message: 'Server error' });
    }
  });

  app.get('/api/admin/audit-logs', requireAuth, requireRole(['admin']), async (req, res) => {
    const adminUserId = req.session.userId!;
    logBackend('GET_AUDIT_LOGS', 'start', { userId: adminUserId });
    try {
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
      logBackend('GET_AUDIT_LOGS', 'success', { count: logs.length });
      res.json(logs);
    } catch (err) {
      logBackend('GET_AUDIT_LOGS', 'error', { error: String(err) });
      res.status(500).json({ message: 'Server error' });
    }
  });

  console.log("[STORAGE] File-based storage initialized with role-based access control");

  return httpServer;
}
