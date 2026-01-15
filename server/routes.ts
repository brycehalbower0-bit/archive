import type { Express, Request, Response, NextFunction } from "express";
import type { Server } from "http";
import { storage } from "./storage";
import { api } from "@shared/routes";
import { z } from "zod";
import type { UserRole, GameType, GameMode, Difficulty } from "@shared/schema";
import { rateLimit } from "./rateLimit";
import "./games"; // Import games module to register all games
import { gameEngine } from "./games";
import { GameLogger } from "./games/logger";
import { gameWebSocketManager } from "./websocket";
import { getBcrypt } from "./bcrypt-wrapper";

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
 * Note: 'tester' role is treated as 'user' (tester features are available to all users).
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
      
      // Normalize role: tester is treated as user (all users have access to games/features)
      const normalizedRole: UserRole = user.role === 'tester' ? 'user' : user.role;
      
      // Check if role is allowed (admin has access to everything, user has access to user endpoints)
      const isAllowed = allowedRoles.includes(normalizedRole) || 
                       (allowedRoles.includes('user') && normalizedRole === 'user') ||
                       normalizedRole === 'admin'; // Admin can access everything
      
      if (!isAllowed) {
        res.status(403).json({ message: 'Insufficient permissions' });
        return;
      }
      
      (req as any).user = user; // Attach user to request
      next();
    } catch (err) {
      res.status(500).json({ message: 'Server error' });
      return;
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

/**
 * Validates and parses a route parameter as a number ID.
 * Returns null if invalid, the number if valid.
 */
function parseIdParam(param: string | undefined): number | null {
  if (!param) return null;
  const id = Number(param);
  if (isNaN(id) || !Number.isInteger(id) || id <= 0) {
    return null;
  }
  return id;
}

/**
 * Validates an ID parameter from request and sends error response if invalid.
 * Returns true if valid, false if error response was sent.
 */
function validateIdParam(req: Request, res: Response, paramName: string = 'id'): number | null {
  const id = parseIdParam(req.params[paramName]);
  if (id === null) {
    res.status(400).json({ 
      message: `Invalid ${paramName}: must be a positive integer`,
      field: paramName 
    });
    return null;
  }
  return id;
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
      
      if (!user) {
        logBackend('LOGIN', 'error', { reason: 'Invalid credentials' });
        // Log failed login attempt
        await createAuditLog(0, 'login_failed', 'auth', undefined, { 
          username: input.username, 
          reason: 'Invalid credentials' 
        }, req);
        return res.status(401).json({ message: 'Invalid username or password' });
      }

      // Verify password using bcrypt
      // Handle migration: if password is not hashed (doesn't start with $2a$, $2b$, or $2y$), compare plain text and migrate
      const bcrypt = await getBcrypt();
      let passwordMatch = false;
      
      if (user.password) {
        // Check if password is already hashed (bcrypt hashes start with $2a$, $2b$, or $2y$)
        if (user.password.startsWith('$2a$') || user.password.startsWith('$2b$') || user.password.startsWith('$2y$')) {
          passwordMatch = await bcrypt.compare(input.password, user.password);
        } else {
          // Plain text password (legacy) - compare and migrate to hashed
          if (user.password === input.password) {
            passwordMatch = true;
            // Migrate to hashed password (update in storage)
            const hashedPassword = await bcrypt.hash(input.password, 10);
            await storage.updateUserPassword(user.id, hashedPassword);
            console.log(`[AUTH] Migrated password for user ${user.id} to bcrypt hash`);
          }
        }
      }
      
      if (!passwordMatch) {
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
      return res.status(500).json({ message: 'Server error' });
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
        role: "user", // Default role for new signups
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
    req.session.destroy((err) => {
      if (err) {
        logBackend('LOGOUT', 'error', { error: String(err) });
        return res.status(500).json({ message: 'Failed to logout' });
      }
      // Create audit log after session is destroyed (non-blocking)
      createAuditLog(userId, 'logout', 'auth', undefined, {}, req).catch((logErr) => {
        console.error('Failed to create logout audit log:', logErr);
      });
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
        language: 'en' as const,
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
        language: input.language,
        customColors: input.customColors,
      });
      await createAuditLog(userId, 'update', 'preferences', userId, { 
        themeMode: input.themeMode, 
        uiScale: input.uiScale,
        language: input.language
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

  // ==================== Tool Settings Routes ====================
  app.get(api.toolSettings.getAll.path, requireAuth, async (req, res) => {
    const userId = req.session.userId!;
    logBackend('GET_ALL_TOOL_SETTINGS', 'start', { userId });
    try {
      const settings = await storage.getAllToolSettings(userId);
      const result = settings.map(s => ({
        ...s,
        updatedAt: s.updatedAt.toISOString(),
      }));
      logBackend('GET_ALL_TOOL_SETTINGS', 'success', { userId, count: result.length });
      res.json(result);
    } catch (err) {
      logBackend('GET_ALL_TOOL_SETTINGS', 'error', { error: String(err) });
      res.status(500).json({ message: 'Server error' });
    }
  });

  app.get(api.toolSettings.get.path, requireAuth, async (req, res) => {
    const userId = req.session.userId!;
    const toolId = req.params.toolId;
    logBackend('GET_TOOL_SETTINGS', 'start', { userId, toolId });
    try {
      const settings = await storage.getToolSettings(userId, toolId);
      if (!settings) {
        logBackend('GET_TOOL_SETTINGS', 'error', { userId, toolId, reason: 'not found' });
        return res.status(404).json({ message: 'Tool settings not found' });
      }
      const result = {
        ...settings,
        updatedAt: settings.updatedAt.toISOString(),
      };
      logBackend('GET_TOOL_SETTINGS', 'success', { userId, toolId });
      res.json(result);
    } catch (err) {
      logBackend('GET_TOOL_SETTINGS', 'error', { error: String(err) });
      res.status(500).json({ message: 'Server error' });
    }
  });

  app.post(api.toolSettings.create.path, requireAuth, async (req, res) => {
    const userId = req.session.userId!;
    logBackend('CREATE_TOOL_SETTINGS', 'start', { userId });
    try {
      const input = api.toolSettings.create.input.parse(req.body);
      const settings = await storage.createToolSettings(userId, input);
      const result = {
        ...settings,
        updatedAt: settings.updatedAt.toISOString(),
      };
      await createAuditLog(userId, 'create', 'toolSettings', settings.id, { toolId: input.toolId }, req);
      logBackend('CREATE_TOOL_SETTINGS', 'success', { userId, toolId: input.toolId });
      res.status(201).json(result);
    } catch (err) {
      if (err instanceof z.ZodError) {
        logBackend('CREATE_TOOL_SETTINGS', 'error', { validation: err.errors[0].message });
        return res.status(400).json({ message: err.errors[0].message });
      }
      if (err instanceof Error && err.message.includes('already exist')) {
        logBackend('CREATE_TOOL_SETTINGS', 'error', { error: err.message });
        return res.status(400).json({ message: err.message });
      }
      logBackend('CREATE_TOOL_SETTINGS', 'error', { error: String(err) });
      res.status(500).json({ message: 'Server error' });
    }
  });

  app.put(api.toolSettings.update.path, requireAuth, async (req, res) => {
    const userId = req.session.userId!;
    const toolId = req.params.toolId;
    logBackend('UPDATE_TOOL_SETTINGS', 'start', { userId, toolId });
    try {
      const input = api.toolSettings.update.input.parse(req.body);
      const settings = await storage.updateToolSettings(userId, toolId, input);
      const result = {
        ...settings,
        updatedAt: settings.updatedAt.toISOString(),
      };
      await createAuditLog(userId, 'update', 'toolSettings', settings.id, { toolId }, req);
      logBackend('UPDATE_TOOL_SETTINGS', 'success', { userId, toolId });
      res.json(result);
    } catch (err) {
      if (err instanceof z.ZodError) {
        logBackend('UPDATE_TOOL_SETTINGS', 'error', { validation: err.errors[0].message });
        return res.status(400).json({ message: err.errors[0].message });
      }
      logBackend('UPDATE_TOOL_SETTINGS', 'error', { error: String(err) });
      res.status(500).json({ message: 'Server error' });
    }
  });

  // ==================== Dashboard Layout Routes ====================
  app.get(api.dashboard.layouts.list.path, requireAuth, async (req, res) => {
    const userId = req.session.userId!;
    logBackend('GET_DASHBOARD_LAYOUTS', 'start', { userId });
    try {
      const layouts = await storage.getUserDashboardLayouts(userId);
      const result = layouts.map(l => ({
        ...l,
        createdAt: l.createdAt.toISOString(),
        updatedAt: l.updatedAt.toISOString(),
      }));
      logBackend('GET_DASHBOARD_LAYOUTS', 'success', { userId, count: result.length });
      res.json(result);
    } catch (err) {
      logBackend('GET_DASHBOARD_LAYOUTS', 'error', { error: String(err) });
      res.status(500).json({ message: 'Server error' });
    }
  });

  app.get(api.dashboard.layouts.default.path, requireAuth, async (req, res) => {
    const userId = req.session.userId!;
    logBackend('GET_DEFAULT_DASHBOARD_LAYOUT', 'start', { userId });
    try {
      const layout = await storage.getDefaultDashboardLayout(userId);
      if (!layout) {
        logBackend('GET_DEFAULT_DASHBOARD_LAYOUT', 'success', { userId, found: false });
        return res.json(null);
      }
      const result = {
        ...layout,
        createdAt: layout.createdAt.toISOString(),
        updatedAt: layout.updatedAt.toISOString(),
      };
      logBackend('GET_DEFAULT_DASHBOARD_LAYOUT', 'success', { userId, layoutId: layout.id });
      res.json(result);
    } catch (err) {
      logBackend('GET_DEFAULT_DASHBOARD_LAYOUT', 'error', { error: String(err) });
      res.status(500).json({ message: 'Server error' });
    }
  });

  app.get(api.dashboard.layouts.get.path, requireAuth, async (req, res) => {
    const userId = req.session.userId!;
    const id = parseInt(req.params.id, 10);
    logBackend('GET_DASHBOARD_LAYOUT', 'start', { userId, layoutId: id });
    try {
      const layout = await storage.getDashboardLayout(id);
      if (!layout) {
        logBackend('GET_DASHBOARD_LAYOUT', 'error', { userId, layoutId: id, reason: 'not found' });
        return res.status(404).json({ message: 'Dashboard layout not found' });
      }
      if (layout.userId !== userId) {
        logBackend('GET_DASHBOARD_LAYOUT', 'error', { userId, layoutId: id, reason: 'unauthorized' });
        return res.status(403).json({ message: 'Unauthorized' });
      }
      const result = {
        ...layout,
        createdAt: layout.createdAt.toISOString(),
        updatedAt: layout.updatedAt.toISOString(),
      };
      logBackend('GET_DASHBOARD_LAYOUT', 'success', { userId, layoutId: id });
      res.json(result);
    } catch (err) {
      logBackend('GET_DASHBOARD_LAYOUT', 'error', { error: String(err) });
      res.status(500).json({ message: 'Server error' });
    }
  });

  app.post(api.dashboard.layouts.create.path, requireAuth, async (req, res) => {
    const userId = req.session.userId!;
    logBackend('CREATE_DASHBOARD_LAYOUT', 'start', { userId });
    try {
      const input = api.dashboard.layouts.create.input.parse(req.body);
      const layout = await storage.createDashboardLayout(userId, input);
      const result = {
        ...layout,
        createdAt: layout.createdAt.toISOString(),
        updatedAt: layout.updatedAt.toISOString(),
      };
      await createAuditLog(userId, 'create', 'dashboardLayout', layout.id, { name: input.name }, req);
      logBackend('CREATE_DASHBOARD_LAYOUT', 'success', { userId, layoutId: layout.id });
      res.status(201).json(result);
    } catch (err) {
      if (err instanceof z.ZodError) {
        logBackend('CREATE_DASHBOARD_LAYOUT', 'error', { validation: err.errors[0].message });
        return res.status(400).json({ message: err.errors[0].message });
      }
      logBackend('CREATE_DASHBOARD_LAYOUT', 'error', { error: String(err) });
      res.status(500).json({ message: 'Server error' });
    }
  });

  app.put(api.dashboard.layouts.update.path, requireAuth, async (req, res) => {
    const userId = req.session.userId!;
    const id = parseInt(req.params.id, 10);
    logBackend('UPDATE_DASHBOARD_LAYOUT', 'start', { userId, layoutId: id });
    try {
      const layout = await storage.getDashboardLayout(id);
      if (!layout) {
        logBackend('UPDATE_DASHBOARD_LAYOUT', 'error', { userId, layoutId: id, reason: 'not found' });
        return res.status(404).json({ message: 'Dashboard layout not found' });
      }
      if (layout.userId !== userId) {
        logBackend('UPDATE_DASHBOARD_LAYOUT', 'error', { userId, layoutId: id, reason: 'unauthorized' });
        return res.status(403).json({ message: 'Unauthorized' });
      }
      const input = api.dashboard.layouts.update.input.parse(req.body);
      const updated = await storage.updateDashboardLayout(id, input);
      const result = {
        ...updated,
        createdAt: updated.createdAt.toISOString(),
        updatedAt: updated.updatedAt.toISOString(),
      };
      await createAuditLog(userId, 'update', 'dashboardLayout', id, {}, req);
      logBackend('UPDATE_DASHBOARD_LAYOUT', 'success', { userId, layoutId: id });
      res.json(result);
    } catch (err) {
      if (err instanceof z.ZodError) {
        logBackend('UPDATE_DASHBOARD_LAYOUT', 'error', { validation: err.errors[0].message });
        return res.status(400).json({ message: err.errors[0].message });
      }
      logBackend('UPDATE_DASHBOARD_LAYOUT', 'error', { error: String(err) });
      res.status(500).json({ message: 'Server error' });
    }
  });

  app.delete(api.dashboard.layouts.delete.path, requireAuth, async (req, res) => {
    const userId = req.session.userId!;
    const id = parseInt(req.params.id, 10);
    logBackend('DELETE_DASHBOARD_LAYOUT', 'start', { userId, layoutId: id });
    try {
      const layout = await storage.getDashboardLayout(id);
      if (!layout) {
        logBackend('DELETE_DASHBOARD_LAYOUT', 'error', { userId, layoutId: id, reason: 'not found' });
        return res.status(404).json({ message: 'Dashboard layout not found' });
      }
      if (layout.userId !== userId) {
        logBackend('DELETE_DASHBOARD_LAYOUT', 'error', { userId, layoutId: id, reason: 'unauthorized' });
        return res.status(403).json({ message: 'Unauthorized' });
      }
      await storage.deleteDashboardLayout(id);
      await createAuditLog(userId, 'delete', 'dashboardLayout', id, {}, req);
      logBackend('DELETE_DASHBOARD_LAYOUT', 'success', { userId, layoutId: id });
      res.json({ message: 'Dashboard layout deleted' });
    } catch (err) {
      logBackend('DELETE_DASHBOARD_LAYOUT', 'error', { error: String(err) });
      res.status(500).json({ message: 'Server error' });
    }
  });

  app.post(api.dashboard.layouts.setDefault.path, requireAuth, async (req, res) => {
    const userId = req.session.userId!;
    const id = parseInt(req.params.id, 10);
    logBackend('SET_DEFAULT_DASHBOARD_LAYOUT', 'start', { userId, layoutId: id });
    try {
      const layout = await storage.getDashboardLayout(id);
      if (!layout) {
        logBackend('SET_DEFAULT_DASHBOARD_LAYOUT', 'error', { userId, layoutId: id, reason: 'not found' });
        return res.status(404).json({ message: 'Dashboard layout not found' });
      }
      if (layout.userId !== userId) {
        logBackend('SET_DEFAULT_DASHBOARD_LAYOUT', 'error', { userId, layoutId: id, reason: 'unauthorized' });
        return res.status(403).json({ message: 'Unauthorized' });
      }
      await storage.setDefaultDashboardLayout(userId, id);
      await createAuditLog(userId, 'update', 'dashboardLayout', id, { action: 'setDefault' }, req);
      logBackend('SET_DEFAULT_DASHBOARD_LAYOUT', 'success', { userId, layoutId: id });
      res.json({ message: 'Default dashboard layout updated' });
    } catch (err) {
      logBackend('SET_DEFAULT_DASHBOARD_LAYOUT', 'error', { error: String(err) });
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
    const id = validateIdParam(req, res, 'id');
    if (id === null) return; // Error response already sent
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
    const id = validateIdParam(req, res);
    if (id === null) return; // Error response already sent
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
    const id = validateIdParam(req, res);
    if (id === null) return; // Error response already sent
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
      // Allow all valid roles (tester is kept for backward compatibility but treated as user)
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

  // ==================== Finance Routes ====================
  // Accounts
  app.get('/api/finance/accounts', requireAuth, async (req, res) => {
    const userId = req.session.userId!;
    try {
      const accounts = await storage.getAccounts(userId);
      res.json(accounts);
    } catch (err) {
      logBackend('GET_ACCOUNTS', 'error', { error: String(err) });
      res.status(500).json({ message: 'Server error' });
    }
  });

  app.post('/api/finance/accounts', requireAuth, async (req, res) => {
    const userId = req.session.userId!;
    logBackend('CREATE_ACCOUNT', 'start', { userId, body: req.body });
    try {
      const input = api.finance.accounts.create.input.parse(req.body);
      const account = await storage.createAccount(userId, input);
      await createAuditLog(userId, 'create', 'account', account.id, { name: account.name, balance: account.balance }, req);
      logBackend('CREATE_ACCOUNT', 'success', { accountId: account.id });
      res.status(201).json(account);
    } catch (err) {
      if (err instanceof z.ZodError) {
        logBackend('CREATE_ACCOUNT', 'error', { validation: err.errors[0].message });
        return res.status(400).json({ message: err.errors[0].message });
      }
      logBackend('CREATE_ACCOUNT', 'error', { error: String(err) });
      res.status(500).json({ message: 'Server error' });
    }
  });

  app.put('/api/finance/accounts/:id', requireAuth, async (req, res) => {
    const userId = req.session.userId!;
    const accountId = Number(req.params.id);
    logBackend('UPDATE_ACCOUNT', 'start', { userId, accountId, body: req.body });
    try {
      const account = await storage.getAccount(accountId);
      if (!account) {
        return res.status(404).json({ message: 'Account not found' });
      }
      if (account.userId !== userId) {
        return res.status(403).json({ message: 'Access denied' });
      }
      const input = api.finance.accounts.update.input.parse(req.body);
      const updated = await storage.updateAccount(accountId, input);
      await createAuditLog(userId, 'update', 'account', accountId, input, req);
      logBackend('UPDATE_ACCOUNT', 'success', { accountId });
      res.json(updated);
    } catch (err) {
      if (err instanceof z.ZodError) {
        logBackend('UPDATE_ACCOUNT', 'error', { validation: err.errors[0].message });
        return res.status(400).json({ message: err.errors[0].message });
      }
      logBackend('UPDATE_ACCOUNT', 'error', { error: String(err) });
      res.status(500).json({ message: 'Server error' });
    }
  });

  app.delete('/api/finance/accounts/:id', requireAuth, async (req, res) => {
    const userId = req.session.userId!;
    const accountId = Number(req.params.id);
    logBackend('DELETE_ACCOUNT', 'start', { userId, accountId });
    try {
      const account = await storage.getAccount(accountId);
      if (!account) {
        return res.status(404).json({ message: 'Account not found' });
      }
      if (account.userId !== userId) {
        return res.status(403).json({ message: 'Access denied' });
      }
      await storage.deleteAccount(accountId);
      await createAuditLog(userId, 'delete', 'account', accountId, { name: account.name }, req);
      logBackend('DELETE_ACCOUNT', 'success', { accountId });
      res.status(204).send();
    } catch (err) {
      logBackend('DELETE_ACCOUNT', 'error', { error: String(err) });
      res.status(500).json({ message: 'Server error' });
    }
  });

  // Categories
  app.get('/api/finance/categories', requireAuth, async (req, res) => {
    const userId = req.session.userId!;
    try {
      const categories = await storage.getCategories(userId);
      res.json(categories);
    } catch (err) {
      logBackend('GET_CATEGORIES', 'error', { error: String(err) });
      res.status(500).json({ message: 'Server error' });
    }
  });

  app.post('/api/finance/categories', requireAuth, async (req, res) => {
    const userId = req.session.userId!;
    logBackend('CREATE_CATEGORY', 'start', { userId, body: req.body });
    try {
      const input = api.finance.categories.create.input.parse(req.body);
      const category = await storage.createCategory(userId, input);
      await createAuditLog(userId, 'create', 'category', category.id, { name: category.name }, req);
      logBackend('CREATE_CATEGORY', 'success', { categoryId: category.id });
      res.status(201).json(category);
    } catch (err) {
      if (err instanceof z.ZodError) {
        logBackend('CREATE_CATEGORY', 'error', { validation: err.errors[0].message });
        return res.status(400).json({ message: err.errors[0].message });
      }
      logBackend('CREATE_CATEGORY', 'error', { error: String(err) });
      res.status(500).json({ message: 'Server error' });
    }
  });

  app.delete('/api/finance/categories/:id', requireAuth, async (req, res) => {
    const userId = req.session.userId!;
    const categoryId = Number(req.params.id);
    logBackend('DELETE_CATEGORY', 'start', { userId, categoryId });
    try {
      // Use getCategory directly to avoid side effects from getCategories (which initializes defaults)
      const category = await storage.getCategory(categoryId);
      if (!category || category.userId !== userId) {
        return res.status(404).json({ message: 'Category not found' });
      }
      await storage.deleteCategory(categoryId);
      await createAuditLog(userId, 'delete', 'category', categoryId, { name: category.name }, req);
      logBackend('DELETE_CATEGORY', 'success', { categoryId });
      res.status(204).send();
    } catch (err) {
      logBackend('DELETE_CATEGORY', 'error', { error: String(err) });
      res.status(500).json({ message: 'Server error' });
    }
  });

  // SubCategories
  app.get('/api/finance/sub-categories', requireAuth, async (req, res) => {
    const userId = req.session.userId!;
    try {
      const categoryId = req.query.categoryId ? Number(req.query.categoryId) : undefined;
      const subCategories = await storage.getSubCategories(userId, categoryId);
      res.json(subCategories);
    } catch (err) {
      logBackend('GET_SUB_CATEGORIES', 'error', { error: String(err) });
      res.status(500).json({ message: 'Server error' });
    }
  });

  app.post('/api/finance/sub-categories', requireAuth, async (req, res) => {
    const userId = req.session.userId!;
    logBackend('CREATE_SUB_CATEGORY', 'start', { userId, body: req.body });
    try {
      const input = api.finance.subCategories.create.input.parse(req.body);
      const categories = await storage.getCategories(userId);
      const category = categories.find(c => c.id === input.categoryId);
      if (!category) {
        return res.status(404).json({ message: 'Category not found' });
      }
      const subCategory = await storage.createSubCategory(userId, input);
      await createAuditLog(userId, 'create', 'sub_category', subCategory.id, { name: subCategory.name, categoryId: input.categoryId }, req);
      logBackend('CREATE_SUB_CATEGORY', 'success', { subCategoryId: subCategory.id });
      res.status(201).json(subCategory);
    } catch (err) {
      if (err instanceof z.ZodError) {
        logBackend('CREATE_SUB_CATEGORY', 'error', { validation: err.errors[0].message });
        return res.status(400).json({ message: err.errors[0].message });
      }
      logBackend('CREATE_SUB_CATEGORY', 'error', { error: String(err) });
      res.status(500).json({ message: 'Server error' });
    }
  });

  app.delete('/api/finance/sub-categories/:id', requireAuth, async (req, res) => {
    const userId = req.session.userId!;
      const subCategoryId = Number(req.params.id);
      logBackend('DELETE_SUB_CATEGORY', 'start', { userId, subCategoryId });
      try {
        const subCategories = await storage.getSubCategories(userId);
        const subCategory = subCategories.find(s => s.id === subCategoryId);
        if (!subCategory) {
          return res.status(404).json({ message: 'SubCategory not found' });
        }
        await storage.deleteSubCategory(subCategoryId);
      await createAuditLog(userId, 'delete', 'sub_category', subCategoryId, { name: subCategory.name }, req);
      logBackend('DELETE_SUB_CATEGORY', 'success', { subCategoryId });
      res.status(204).send();
    } catch (err) {
      logBackend('DELETE_SUB_CATEGORY', 'error', { error: String(err) });
      res.status(500).json({ message: 'Server error' });
    }
  });

  // Transactions
  app.get('/api/finance/transactions', requireAuth, async (req, res) => {
    const userId = req.session.userId!;
    try {
      const filters = {
        accountId: req.query.accountId ? Number(req.query.accountId) : undefined,
        categoryId: req.query.categoryId ? Number(req.query.categoryId) : undefined,
        startDate: req.query.startDate as string | undefined,
        endDate: req.query.endDate as string | undefined,
      };
      const transactions = await storage.getTransactions(userId, filters);
      res.json(transactions);
    } catch (err) {
      logBackend('GET_TRANSACTIONS', 'error', { error: String(err) });
      res.status(500).json({ message: 'Server error' });
    }
  });

  app.post('/api/finance/transactions', requireAuth, async (req, res) => {
    const userId = req.session.userId!;
    logBackend('CREATE_TRANSACTION', 'start', { userId, body: req.body });
    try {
      const input = api.finance.transactions.create.input.parse(req.body);
      const transaction = await storage.createTransaction(userId, input);
      await createAuditLog(userId, 'create', 'transaction', transaction.id, { 
        accountId: transaction.accountId, 
        amount: transaction.amount, 
        description: transaction.description 
      }, req);
      logBackend('CREATE_TRANSACTION', 'success', { transactionId: transaction.id });
      res.status(201).json(transaction);
    } catch (err) {
      if (err instanceof z.ZodError) {
        logBackend('CREATE_TRANSACTION', 'error', { validation: err.errors[0].message });
        return res.status(400).json({ message: err.errors[0].message });
      }
      logBackend('CREATE_TRANSACTION', 'error', { error: String(err) });
      res.status(500).json({ message: err instanceof Error ? err.message : 'Server error' });
    }
  });

  app.put('/api/finance/transactions/:id', requireAuth, async (req, res) => {
    const userId = req.session.userId!;
    const transactionId = Number(req.params.id);
    logBackend('UPDATE_TRANSACTION', 'start', { userId, transactionId, body: req.body });
    try {
      const transaction = await storage.getTransaction(transactionId);
      if (!transaction) {
        return res.status(404).json({ message: 'Transaction not found' });
      }
      if (transaction.userId !== userId) {
        return res.status(403).json({ message: 'Access denied' });
      }
      const input = api.finance.transactions.update.input.parse(req.body);
      
      // If account is being changed, verify it belongs to the user
      if (input.accountId !== undefined) {
        const newAccount = await storage.getAccount(input.accountId);
        if (!newAccount) {
          return res.status(404).json({ message: 'Account not found' });
        }
        if (newAccount.userId !== userId) {
          return res.status(403).json({ message: 'Account does not belong to user' });
        }
      }
      
      const updated = await storage.updateTransaction(transactionId, input);
      await createAuditLog(userId, 'update', 'transaction', transactionId, input, req);
      logBackend('UPDATE_TRANSACTION', 'success', { transactionId });
      res.json(updated);
    } catch (err) {
      if (err instanceof z.ZodError) {
        logBackend('UPDATE_TRANSACTION', 'error', { validation: err.errors[0].message });
        return res.status(400).json({ message: err.errors[0].message });
      }
      logBackend('UPDATE_TRANSACTION', 'error', { error: String(err) });
      res.status(500).json({ message: err instanceof Error ? err.message : 'Server error' });
    }
  });

  app.delete('/api/finance/transactions/:id', requireAuth, async (req, res) => {
    const userId = req.session.userId!;
    const transactionId = Number(req.params.id);
    logBackend('DELETE_TRANSACTION', 'start', { userId, transactionId });
    try {
      const transaction = await storage.getTransaction(transactionId);
      if (!transaction) {
        return res.status(404).json({ message: 'Transaction not found' });
      }
      if (transaction.userId !== userId) {
        return res.status(403).json({ message: 'Access denied' });
      }
      await storage.deleteTransaction(transactionId);
      await createAuditLog(userId, 'delete', 'transaction', transactionId, { 
        description: transaction.description, 
        amount: transaction.amount 
      }, req);
      logBackend('DELETE_TRANSACTION', 'success', { transactionId });
      res.status(204).send();
    } catch (err) {
      logBackend('DELETE_TRANSACTION', 'error', { error: String(err) });
      res.status(500).json({ message: 'Server error' });
    }
  });

  // Recurring Transactions Routes
  app.get('/api/finance/recurring-transactions', requireAuth, async (req, res) => {
    const userId = req.session.userId!;
    try {
      const recurringTransactions = await storage.getRecurringTransactions(userId);
      res.json(recurringTransactions);
    } catch (err) {
      logBackend('GET_RECURRING_TRANSACTIONS', 'error', { error: String(err) });
      res.status(500).json({ message: 'Server error' });
    }
  });

  app.post('/api/finance/recurring-transactions', requireAuth, async (req, res) => {
    const userId = req.session.userId!;
    logBackend('CREATE_RECURRING_TRANSACTION', 'start', { userId, body: req.body });
    try {
      const input = api.finance.recurringTransactions.create.input.parse(req.body);
      const recurringTransaction = await storage.createRecurringTransaction(userId, input);
      await createAuditLog(userId, 'create', 'recurringTransaction', recurringTransaction.id, { 
        accountId: recurringTransaction.accountId, 
        amount: recurringTransaction.amount, 
        description: recurringTransaction.description 
      }, req);
      logBackend('CREATE_RECURRING_TRANSACTION', 'success', { recurringTransactionId: recurringTransaction.id });
      res.status(201).json(recurringTransaction);
    } catch (err) {
      if (err instanceof z.ZodError) {
        logBackend('CREATE_RECURRING_TRANSACTION', 'error', { validation: err.errors[0].message });
        return res.status(400).json({ message: err.errors[0].message });
      }
      logBackend('CREATE_RECURRING_TRANSACTION', 'error', { error: String(err) });
      res.status(500).json({ message: err instanceof Error ? err.message : 'Server error' });
    }
  });

  app.put('/api/finance/recurring-transactions/:id', requireAuth, async (req, res) => {
    const userId = req.session.userId!;
    const recurringTransactionId = Number(req.params.id);
    logBackend('UPDATE_RECURRING_TRANSACTION', 'start', { userId, recurringTransactionId, body: req.body });
    try {
      const recurringTransaction = await storage.getRecurringTransaction(recurringTransactionId);
      if (!recurringTransaction) {
        return res.status(404).json({ message: 'Recurring transaction not found' });
      }
      if (recurringTransaction.userId !== userId) {
        return res.status(403).json({ message: 'Access denied' });
      }
      const input = api.finance.recurringTransactions.update.input.parse(req.body);
      
      if (input.accountId !== undefined) {
        const newAccount = await storage.getAccount(input.accountId);
        if (!newAccount) {
          return res.status(404).json({ message: 'Account not found' });
        }
        if (newAccount.userId !== userId) {
          return res.status(403).json({ message: 'Account does not belong to user' });
        }
      }
      
      const updated = await storage.updateRecurringTransaction(recurringTransactionId, input);
      await createAuditLog(userId, 'update', 'recurringTransaction', recurringTransactionId, input, req);
      logBackend('UPDATE_RECURRING_TRANSACTION', 'success', { recurringTransactionId });
      res.json(updated);
    } catch (err) {
      if (err instanceof z.ZodError) {
        logBackend('UPDATE_RECURRING_TRANSACTION', 'error', { validation: err.errors[0].message });
        return res.status(400).json({ message: err.errors[0].message });
      }
      logBackend('UPDATE_RECURRING_TRANSACTION', 'error', { error: String(err) });
      res.status(500).json({ message: err instanceof Error ? err.message : 'Server error' });
    }
  });

  app.delete('/api/finance/recurring-transactions/:id', requireAuth, async (req, res) => {
    const userId = req.session.userId!;
    const recurringTransactionId = Number(req.params.id);
    logBackend('DELETE_RECURRING_TRANSACTION', 'start', { userId, recurringTransactionId });
    try {
      const recurringTransaction = await storage.getRecurringTransaction(recurringTransactionId);
      if (!recurringTransaction) {
        return res.status(404).json({ message: 'Recurring transaction not found' });
      }
      if (recurringTransaction.userId !== userId) {
        return res.status(403).json({ message: 'Access denied' });
      }
      await storage.deleteRecurringTransaction(recurringTransactionId);
      await createAuditLog(userId, 'delete', 'recurringTransaction', recurringTransactionId, { 
        description: recurringTransaction.description, 
        amount: recurringTransaction.amount 
      }, req);
      logBackend('DELETE_RECURRING_TRANSACTION', 'success', { recurringTransactionId });
      res.status(204).send();
    } catch (err) {
      logBackend('DELETE_RECURRING_TRANSACTION', 'error', { error: String(err) });
      res.status(500).json({ message: 'Server error' });
    }
  });

  app.post('/api/finance/recurring-transactions/generate', requireAuth, async (req, res) => {
    const userId = req.session.userId!;
    logBackend('GENERATE_RECURRING_TRANSACTIONS', 'start', { userId });
    try {
      const transactions = await storage.generateTransactionsFromRecurring(userId);
      await createAuditLog(userId, 'generate', 'recurringTransaction', undefined, { 
        count: transactions.length 
      }, req);
      logBackend('GENERATE_RECURRING_TRANSACTIONS', 'success', { count: transactions.length });
      res.json({ generated: transactions.length, transactions });
    } catch (err) {
      logBackend('GENERATE_RECURRING_TRANSACTIONS', 'error', { error: String(err) });
      res.status(500).json({ message: 'Server error' });
    }
  });

  // Import/Export Routes
  app.get('/api/finance/export', requireAuth, async (req, res) => {
    const userId = req.session.userId!;
    logBackend('EXPORT_BUDGET', 'start', { userId });
    try {
      const [accounts, categories, subCategories, transactions, recurringTransactions] = await Promise.all([
        storage.getAccounts(userId),
        storage.getCategories(userId),
        storage.getSubCategories(userId),
        storage.getTransactions(userId),
        storage.getRecurringTransactions(userId),
      ]);

      const exportData = {
        accounts: accounts.map(a => ({ ...a, userId: undefined })),
        categories: categories.map(c => ({ ...c, userId: undefined })),
        subCategories: subCategories.map(s => ({ ...s, userId: undefined })),
        transactions: transactions.map(t => ({ ...t, userId: undefined })),
        recurringTransactions: recurringTransactions.map(rt => ({ ...rt, userId: undefined })),
        exportDate: new Date().toISOString(),
      };

      await createAuditLog(userId, 'export', 'budget', undefined, { 
        accounts: accounts.length,
        categories: categories.length,
        transactions: transactions.length,
      }, req);
      logBackend('EXPORT_BUDGET', 'success', { exportDate: exportData.exportDate });
      res.json(exportData);
    } catch (err) {
      logBackend('EXPORT_BUDGET', 'error', { error: String(err) });
      res.status(500).json({ message: 'Server error' });
    }
  });

  app.post('/api/finance/import', requireAuth, async (req, res) => {
    const userId = req.session.userId!;
    logBackend('IMPORT_BUDGET', 'start', { userId });
    try {
      const input = api.finance.import.input.parse(req.body);
      const { accounts = [], categories = [], subCategories = [], transactions = [], recurringTransactions = [], merge = false } = input;

      if (!merge) {
        // Delete existing data before import (except accounts - we'll update balances)
        const existingCategories = await storage.getCategories(userId);
        const existingSubCategories = await storage.getSubCategories(userId);
        const existingTransactions = await storage.getTransactions(userId);
        const existingRecurringTransactions = await storage.getRecurringTransactions(userId);

        for (const cat of existingCategories) {
          await storage.deleteCategory(cat.id);
        }
        for (const sub of existingSubCategories) {
          await storage.deleteSubCategory(sub.id);
        }
        for (const trans of existingTransactions) {
          await storage.deleteTransaction(trans.id);
        }
        for (const rec of existingRecurringTransactions) {
          await storage.deleteRecurringTransaction(rec.id);
        }
      }

      let importedAccounts = 0;
      let importedCategories = 0;
      let importedSubCategories = 0;
      let importedTransactions = 0;
      let importedRecurringTransactions = 0;

      // Import accounts (merge mode: update existing, create new)
      for (const account of accounts) {
        try {
          const existing = await storage.getAccounts(userId);
          const found = existing.find(a => a.name === account.name);
          if (found && merge) {
            await storage.updateAccount(found.id, { balance: account.balance });
            importedAccounts++;
          } else if (!found) {
            await storage.createAccount(userId, { name: account.name, balance: account.balance });
            importedAccounts++;
          }
        } catch (err) {
          console.error('Error importing account:', err);
        }
      }

      // Import categories
      const categoryMap = new Map<string, number>();
      for (const category of categories) {
        try {
          const existing = await storage.getCategories(userId);
          const found = existing.find(c => c.name === category.name);
          if (!found) {
            const created = await storage.createCategory(userId, { 
              name: category.name,
              type: category.type || 'expense'
            });
            categoryMap.set(category.name, created.id);
            importedCategories++;
          } else if (merge) {
            categoryMap.set(category.name, found.id);
          }
        } catch (err) {
          console.error('Error importing category:', err);
        }
      }

      // Import subcategories
      const subCategoryMap = new Map<string, number>();
      for (const subCategory of subCategories) {
        try {
          const categoryName = categories.find(c => c.id === subCategory.categoryId)?.name;
          if (categoryName) {
            const newCategoryId = categoryMap.get(categoryName);
            if (newCategoryId) {
              const existing = await storage.getSubCategories(userId);
              const found = existing.find(s => s.name === subCategory.name && s.categoryId === newCategoryId);
              if (!found) {
                const created = await storage.createSubCategory(userId, { categoryId: newCategoryId, name: subCategory.name });
                subCategoryMap.set(`${categoryName}:${subCategory.name}`, created.id);
                importedSubCategories++;
              } else if (merge) {
                subCategoryMap.set(`${categoryName}:${subCategory.name}`, found.id);
              }
            }
          }
        } catch (err) {
          console.error('Error importing subcategory:', err);
        }
      }

      // Import transactions
      const userAccounts = await storage.getAccounts(userId);
      for (const transaction of transactions) {
        try {
          const account = userAccounts.find(a => a.name === (accounts.find(acc => acc.id === transaction.accountId)?.name));
          if (account) {
            let categoryId = null;
            let subCategoryId = null;

            if (transaction.categoryId) {
              const categoryName = categories.find(c => c.id === transaction.categoryId)?.name;
              if (categoryName) {
                categoryId = categoryMap.get(categoryName) || null;
              }
            }

            if (transaction.subCategoryId && categoryId) {
              const subCategoryName = subCategories.find(s => s.id === transaction.subCategoryId)?.name;
              const categoryName = categories.find(c => c.id === transaction.categoryId)?.name;
              if (subCategoryName && categoryName) {
                subCategoryId = subCategoryMap.get(`${categoryName}:${subCategoryName}`) || null;
              }
            }

            await storage.createTransaction(userId, {
              accountId: account.id,
              amount: transaction.amount,
              description: transaction.description,
              categoryId,
              subCategoryId,
              date: transaction.date,
            });
            importedTransactions++;
          }
        } catch (err) {
          console.error('Error importing transaction:', err);
        }
      }

      // Import recurring transactions
      for (const recurringTransaction of recurringTransactions) {
        try {
          const account = userAccounts.find(a => a.name === (accounts.find(acc => acc.id === recurringTransaction.accountId)?.name));
          if (account) {
            let categoryId = null;
            let subCategoryId = null;

            if (recurringTransaction.categoryId) {
              const categoryName = categories.find(c => c.id === recurringTransaction.categoryId)?.name;
              if (categoryName) {
                categoryId = categoryMap.get(categoryName) || null;
              }
            }

            if (recurringTransaction.subCategoryId && categoryId) {
              const subCategoryName = subCategories.find(s => s.id === recurringTransaction.subCategoryId)?.name;
              const categoryName = categories.find(c => c.id === recurringTransaction.categoryId)?.name;
              if (subCategoryName && categoryName) {
                subCategoryId = subCategoryMap.get(`${categoryName}:${subCategoryName}`) || null;
              }
            }

            await storage.createRecurringTransaction(userId, {
              accountId: account.id,
              amount: recurringTransaction.amount,
              description: recurringTransaction.description,
              categoryId,
              subCategoryId,
              frequency: recurringTransaction.frequency,
              startDate: recurringTransaction.startDate,
              endDate: recurringTransaction.endDate || null,
              nextDueDate: recurringTransaction.nextDueDate,
              isActive: recurringTransaction.isActive !== undefined ? recurringTransaction.isActive : true,
            });
            importedRecurringTransactions++;
          }
        } catch (err) {
          console.error('Error importing recurring transaction:', err);
        }
      }

      await createAuditLog(userId, 'import', 'budget', undefined, { 
        accounts: importedAccounts,
        categories: importedCategories,
        transactions: importedTransactions,
        merge,
      }, req);
      logBackend('IMPORT_BUDGET', 'success', { 
        accounts: importedAccounts,
        categories: importedCategories,
        subCategories: importedSubCategories,
        transactions: importedTransactions,
        recurringTransactions: importedRecurringTransactions,
      });
      res.json({
        imported: {
          accounts: importedAccounts,
          categories: importedCategories,
          subCategories: importedSubCategories,
          transactions: importedTransactions,
          recurringTransactions: importedRecurringTransactions,
        },
      });
    } catch (err) {
      if (err instanceof z.ZodError) {
        logBackend('IMPORT_BUDGET', 'error', { validation: err.errors[0].message });
        return res.status(400).json({ message: err.errors[0].message });
      }
      logBackend('IMPORT_BUDGET', 'error', { error: String(err) });
      res.status(500).json({ message: err instanceof Error ? err.message : 'Server error' });
    }
  });

  // Todo List Routes
  app.get('/api/todos', requireAuth, async (req, res) => {
    const userId = req.session.userId!;
    try {
      const todos = await storage.getTodos(userId);
      res.json(todos);
    } catch (err) {
      logBackend('GET_TODOS', 'error', { error: String(err) });
      res.status(500).json({ message: 'Server error' });
    }
  });

  app.post('/api/todos', requireAuth, async (req, res) => {
    const userId = req.session.userId!;
    logBackend('CREATE_TODO', 'start', { userId, body: req.body });
    try {
      const input = z.object({
        title: z.string().min(1),
        description: z.string().nullable().optional(),
        priority: z.enum(['low', 'medium', 'high']).default('medium'),
        dueDate: z.string().nullable().optional(),
        completed: z.boolean().default(false),
      }).parse(req.body);
      const todo = await storage.createTodo(userId, {
        ...input,
        completed: input.completed ?? false,
        priority: input.priority ?? 'medium',
      });
      await createAuditLog(userId, 'create', 'todo', todo.id, { title: todo.title }, req);
      logBackend('CREATE_TODO', 'success', { todoId: todo.id });
      res.status(201).json(todo);
    } catch (err) {
      if (err instanceof z.ZodError) {
        logBackend('CREATE_TODO', 'error', { validation: err.errors[0].message });
        return res.status(400).json({ message: err.errors[0].message });
      }
      logBackend('CREATE_TODO', 'error', { error: String(err) });
      res.status(500).json({ message: err instanceof Error ? err.message : 'Server error' });
    }
  });

  app.put('/api/todos/:id', requireAuth, async (req, res) => {
    const userId = req.session.userId!;
    const todoId = Number(req.params.id);
    logBackend('UPDATE_TODO', 'start', { userId, todoId, body: req.body });
    try {
      const todo = await storage.getTodo(todoId);
      if (!todo) {
        return res.status(404).json({ message: 'Todo not found' });
      }
      if (todo.userId !== userId) {
        return res.status(403).json({ message: 'Access denied' });
      }
      const input = z.object({
        title: z.string().min(1).optional(),
        description: z.string().nullable().optional(),
        priority: z.enum(['low', 'medium', 'high']).optional(),
        dueDate: z.string().nullable().optional(),
        completed: z.boolean().optional(),
      }).parse(req.body);
      const updated = await storage.updateTodo(todoId, input);
      await createAuditLog(userId, 'update', 'todo', todoId, input, req);
      logBackend('UPDATE_TODO', 'success', { todoId });
      res.json(updated);
    } catch (err) {
      if (err instanceof z.ZodError) {
        logBackend('UPDATE_TODO', 'error', { validation: err.errors[0].message });
        return res.status(400).json({ message: err.errors[0].message });
      }
      logBackend('UPDATE_TODO', 'error', { error: String(err) });
      res.status(500).json({ message: err instanceof Error ? err.message : 'Server error' });
    }
  });

  app.delete('/api/todos/:id', requireAuth, async (req, res) => {
    const userId = req.session.userId!;
    const todoId = Number(req.params.id);
    logBackend('DELETE_TODO', 'start', { userId, todoId });
    try {
      const todo = await storage.getTodo(todoId);
      if (!todo) {
        return res.status(404).json({ message: 'Todo not found' });
      }
      if (todo.userId !== userId) {
        return res.status(403).json({ message: 'Access denied' });
      }
      await storage.deleteTodo(todoId);
      await createAuditLog(userId, 'delete', 'todo', todoId, { title: todo.title }, req);
      logBackend('DELETE_TODO', 'success', { todoId });
      res.status(204).send();
    } catch (err) {
      logBackend('DELETE_TODO', 'error', { error: String(err) });
      res.status(500).json({ message: 'Server error' });
    }
  });

  // Calendar Events Routes
  app.get('/api/calendar/events', requireAuth, async (req, res) => {
    const userId = req.session.userId!;
    try {
      const filters = {
        startDate: req.query.startDate as string | undefined,
        endDate: req.query.endDate as string | undefined,
      };
      const events = await storage.getCalendarEvents(userId, filters);
      res.json(events);
    } catch (err) {
      logBackend('GET_CALENDAR_EVENTS', 'error', { error: String(err) });
      res.status(500).json({ message: 'Server error' });
    }
  });

  app.post('/api/calendar/events', requireAuth, async (req, res) => {
    const userId = req.session.userId!;
    logBackend('CREATE_CALENDAR_EVENT', 'start', { userId, body: req.body });
    try {
      const input = z.object({
        title: z.string().min(1),
        description: z.string().nullable().optional(),
        date: z.string(),
        time: z.string().nullable().optional(),
      }).parse(req.body);
      const event = await storage.createCalendarEvent(userId, input);
      await createAuditLog(userId, 'create', 'calendarEvent', event.id, { title: event.title }, req);
      logBackend('CREATE_CALENDAR_EVENT', 'success', { eventId: event.id });
      res.status(201).json(event);
    } catch (err) {
      if (err instanceof z.ZodError) {
        logBackend('CREATE_CALENDAR_EVENT', 'error', { validation: err.errors[0].message });
        return res.status(400).json({ message: err.errors[0].message });
      }
      logBackend('CREATE_CALENDAR_EVENT', 'error', { error: String(err) });
      res.status(500).json({ message: err instanceof Error ? err.message : 'Server error' });
    }
  });

  app.put('/api/calendar/events/:id', requireAuth, async (req, res) => {
    const userId = req.session.userId!;
    const eventId = Number(req.params.id);
    logBackend('UPDATE_CALENDAR_EVENT', 'start', { userId, eventId, body: req.body });
    try {
      const event = await storage.getCalendarEvent(eventId);
      if (!event) {
        return res.status(404).json({ message: 'Calendar event not found' });
      }
      if (event.userId !== userId) {
        return res.status(403).json({ message: 'Access denied' });
      }
      const input = z.object({
        title: z.string().min(1).optional(),
        description: z.string().nullable().optional(),
        date: z.string().optional(),
        time: z.string().nullable().optional(),
      }).parse(req.body);
      const updated = await storage.updateCalendarEvent(eventId, input);
      await createAuditLog(userId, 'update', 'calendarEvent', eventId, input, req);
      logBackend('UPDATE_CALENDAR_EVENT', 'success', { eventId });
      res.json(updated);
    } catch (err) {
      if (err instanceof z.ZodError) {
        logBackend('UPDATE_CALENDAR_EVENT', 'error', { validation: err.errors[0].message });
        return res.status(400).json({ message: err.errors[0].message });
      }
      logBackend('UPDATE_CALENDAR_EVENT', 'error', { error: String(err) });
      res.status(500).json({ message: err instanceof Error ? err.message : 'Server error' });
    }
  });

  app.delete('/api/calendar/events/:id', requireAuth, async (req, res) => {
    const userId = req.session.userId!;
    const eventId = Number(req.params.id);
    logBackend('DELETE_CALENDAR_EVENT', 'start', { userId, eventId });
    try {
      const event = await storage.getCalendarEvent(eventId);
      if (!event) {
        return res.status(404).json({ message: 'Calendar event not found' });
      }
      if (event.userId !== userId) {
        return res.status(403).json({ message: 'Access denied' });
      }
      await storage.deleteCalendarEvent(eventId);
      await createAuditLog(userId, 'delete', 'calendarEvent', eventId, { title: event.title }, req);
      logBackend('DELETE_CALENDAR_EVENT', 'success', { eventId });
      res.status(204).send();
    } catch (err) {
      logBackend('DELETE_CALENDAR_EVENT', 'error', { error: String(err) });
      res.status(500).json({ message: 'Server error' });
    }
  });

  // ==================== Games Routes ====================

  // List all available games
  app.get(api.games.list.path, requireAuth, async (req, res) => {
    const userId = req.session.userId!;
    logBackend('GET_GAMES', 'start', { userId });
    try {
      const games = gameEngine.getAllGames().map(game => ({
        gameType: game.gameType,
        name: game.name,
        description: game.description,
      }));
      logBackend('GET_GAMES', 'success', { count: games.length });
      res.json(games);
    } catch (err) {
      logBackend('GET_GAMES', 'error', { error: String(err) });
      res.status(500).json({ message: 'Server error' });
    }
  });

  // Get game info
  app.get(api.games.info.path, requireAuth, async (req, res) => {
    const userId = req.session.userId!;
    const gameType = req.params.gameType as GameType;
    logBackend('GET_GAME_INFO', 'start', { userId, gameType });
    try {
      const game = gameEngine.getGame(gameType);
      if (!game) {
        return res.status(404).json({ message: 'Game not found' });
      }
      logBackend('GET_GAME_INFO', 'success', { gameType });
      res.json({
        gameType: game.gameType,
        name: game.name,
        description: game.description,
      });
    } catch (err) {
      logBackend('GET_GAME_INFO', 'error', { error: String(err) });
      res.status(500).json({ message: 'Server error' });
    }
  });

  // Get practice config
  app.get(api.games.practiceConfig.path, requireAuth, async (req, res) => {
    const userId = req.session.userId!;
    const gameType = req.params.gameType as GameType;
    logBackend('GET_PRACTICE_CONFIG', 'start', { userId, gameType });
    try {
      const game = gameEngine.getGame(gameType);
      if (!game) {
        return res.status(404).json({ message: 'Game not found' });
      }
      // Return difficulty configs for all difficulty levels
      const configs = ['easy', 'medium', 'hard', 'expert'].map(diff => ({
        difficulty: diff,
        config: game.getDifficultyConfig(diff as Difficulty),
      }));
      logBackend('GET_PRACTICE_CONFIG', 'success', { gameType });
      res.json(configs);
    } catch (err) {
      logBackend('GET_PRACTICE_CONFIG', 'error', { error: String(err) });
      res.status(500).json({ message: 'Server error' });
    }
  });

  // Get word definition from Dictionary API
  app.get(api.games.wordDefinition.path, requireAuth, async (req, res) => {
    const userId = req.session.userId!;
    const word = req.params.word;
    logBackend('GET_WORD_DEFINITION', 'start', { userId, word });
    try {
      const { getWordDefinition } = await import('./games/word-api');
      const definition = await getWordDefinition(word);
      if (!definition) {
        return res.status(404).json({ message: 'Word definition not found' });
      }
      logBackend('GET_WORD_DEFINITION', 'success', { word });
      res.json(definition);
    } catch (err) {
      logBackend('GET_WORD_DEFINITION', 'error', { error: String(err) });
      res.status(500).json({ message: 'Server error' });
    }
  });

  // Start game session
  app.post(api.games.sessions.start.path, requireAuth, async (req, res) => {
    const userId = req.session.userId!;
    const gameType = req.params.gameType as GameType;
    logBackend('START_GAME_SESSION', 'start', { userId, gameType, body: req.body });
    try {
      const input = api.games.sessions.start.input.parse(req.body);
      const session = await gameEngine.startGameSession(
        userId,
        gameType,
        input.mode,
        input.difficulty,
        input.puzzleDate,
        input.puzzleId
      );
      await createAuditLog(userId, 'start', 'gameSession', session.id, { gameType, mode: input.mode }, req);
      logBackend('START_GAME_SESSION', 'success', { sessionId: session.id });
      res.status(201).json(session);
    } catch (err) {
      if (err instanceof z.ZodError) {
        logBackend('START_GAME_SESSION', 'error', { validation: err.errors[0].message });
        return res.status(400).json({ message: err.errors[0].message });
      }
      logBackend('START_GAME_SESSION', 'error', { error: String(err) });
      res.status(500).json({ message: 'Server error' });
    }
  });

  // Get game session
  app.get(api.games.sessions.get.path, requireAuth, async (req, res) => {
    const userId = req.session.userId!;
    const sessionId = validateIdParam(req, res, 'sessionId');
    if (sessionId === null) return; // Error response already sent
    logBackend('GET_GAME_SESSION', 'start', { userId, sessionId });
    try {
      const session = await storage.getGameSession(sessionId);
      if (!session) {
        return res.status(404).json({ message: 'Game session not found' });
      }
      if (session.userId !== userId) {
        return res.status(403).json({ message: 'Access denied' });
      }
      logBackend('GET_GAME_SESSION', 'success', { sessionId });
      res.json(session);
    } catch (err) {
      logBackend('GET_GAME_SESSION', 'error', { error: String(err) });
      res.status(500).json({ message: 'Server error' });
    }
  });

  // Update game session (make a move)
  // New flow: Client processes moves and sends updated state
  // Old flow: Server processes moves (for backward compatibility)
  app.put(api.games.sessions.update.path, requireAuth, async (req, res) => {
    const userId = req.session.userId!;
    const sessionId = validateIdParam(req, res, 'sessionId');
    if (sessionId === null) return; // Error response already sent
    logBackend('UPDATE_GAME_SESSION', 'start', { userId, sessionId, body: req.body });
    try {
      const session = await storage.getGameSession(sessionId);
      if (!session) {
        return res.status(404).json({ message: 'Game session not found' });
      }
      if (session.userId !== userId) {
        return res.status(403).json({ message: 'Access denied' });
      }
      if (session.completed) {
        return res.status(400).json({ message: 'Game session is already completed' });
      }

      // Check if client sent state directly (new flow) or move (old flow)
      const body = req.body as { move?: unknown; state?: Record<string, unknown>; guesses?: unknown[]; attempts?: number; completed?: boolean; won?: boolean; completedAt?: string | null };
      
      let updatedSession;
      let won = false;
      let lost = false;
      let feedback: unknown = undefined;

      if (body.state !== undefined) {
        // New flow: Client processed the move and sent updated state
        const updateData: {
          state: Record<string, unknown>;
          guesses?: unknown[];
          attempts?: number;
          completed?: boolean;
          won?: boolean;
          completedAt?: string | null;
        } = {
          state: body.state,
        };

        if (body.guesses !== undefined) updateData.guesses = body.guesses;
        if (body.attempts !== undefined) updateData.attempts = body.attempts;
        if (body.completed !== undefined) updateData.completed = body.completed;
        if (body.won !== undefined) {
          updateData.won = body.won;
          won = body.won;
        }
        if (body.completedAt !== undefined) updateData.completedAt = body.completedAt;

        // Determine lost state
        lost = body.completed === true && body.won === false;

        updatedSession = await storage.updateGameSession(sessionId, updateData);
      } else if (body.move !== undefined) {
        // Old flow: Server processes the move (backward compatibility)
        const input = api.games.sessions.update.input.parse(req.body);
        const result = await gameEngine.makeMove(userId, sessionId, input.move);
        updatedSession = result.session;
        won = result.won;
        lost = result.lost;
        feedback = result.feedback;
      } else {
        return res.status(400).json({ message: 'Must provide either move or state' });
      }

      await createAuditLog(userId, 'move', 'gameSession', sessionId, { gameType: updatedSession.gameType }, req);
      
      // Broadcast game state update via WebSocket
      gameWebSocketManager.broadcastGameStateUpdate(sessionId, {
        session: updatedSession,
        feedback,
        won,
        lost,
      });
      
      // Broadcast completion if game is over
      if (won || lost) {
        const finalSession = await storage.getGameSession(sessionId);
        gameWebSocketManager.broadcastGameCompleted(sessionId, {
          won,
          attempts: updatedSession.attempts,
          duration: finalSession?.duration || null,
        });

        // Update statistics (only for daily mode)
        if (updatedSession.mode === 'daily') {
          await gameEngine.updateGameStatistics(
            userId,
            updatedSession.gameType,
            updatedSession.difficulty,
            won,
            updatedSession.attempts,
            updatedSession.mode,
            finalSession?.duration || null
          );
        }
      }
      
      logBackend('UPDATE_GAME_SESSION', 'success', { sessionId, won, lost });
      res.json({
        session: updatedSession,
        feedback,
        won,
        lost,
      });
    } catch (err) {
      if (err instanceof z.ZodError) {
        logBackend('UPDATE_GAME_SESSION', 'error', { validation: err.errors[0].message });
        return res.status(400).json({ message: err.errors[0].message });
      }
      if (err instanceof Error && err.message.includes('not found')) {
        return res.status(404).json({ message: err.message });
      }
      if (err instanceof Error && err.message.includes('Invalid move')) {
        return res.status(400).json({ message: err.message });
      }
      logBackend('UPDATE_GAME_SESSION', 'error', { error: String(err) });
      res.status(500).json({ message: 'Server error' });
    }
  });

  // List game sessions
  app.get(api.games.sessions.list.path, requireAuth, async (req, res) => {
    const userId = req.session.userId!;
    logBackend('LIST_GAME_SESSIONS', 'start', { userId, query: req.query });
    try {
      const filters: { gameType?: GameType; mode?: GameMode; puzzleDate?: string } = {};
      if (req.query.gameType) filters.gameType = req.query.gameType as GameType;
      if (req.query.mode) filters.mode = req.query.mode as GameMode;
      if (req.query.puzzleDate) filters.puzzleDate = req.query.puzzleDate as string;
      
      const sessions = await storage.getUserGameSessions(userId, filters);
      logBackend('LIST_GAME_SESSIONS', 'success', { count: sessions.length });
      res.json(sessions);
    } catch (err) {
      logBackend('LIST_GAME_SESSIONS', 'error', { error: String(err) });
      res.status(500).json({ message: 'Server error' });
    }
  });

  // Get hint
  app.post(api.games.sessions.hint.path, requireAuth, async (req, res) => {
    const userId = req.session.userId!;
    const sessionId = Number(req.params.sessionId);
    logBackend('GET_GAME_HINT', 'start', { userId, sessionId });
    try {
      const hint = await gameEngine.getHint(userId, sessionId);
      await createAuditLog(userId, 'hint', 'gameSession', sessionId, {}, req);
      
      // Send hint via WebSocket to the requesting user
      gameWebSocketManager.sendHint(userId, sessionId, hint);
      
      logBackend('GET_GAME_HINT', 'success', { sessionId });
      res.json({ hint });
    } catch (err) {
      if (err instanceof Error && err.message.includes('not found')) {
        return res.status(404).json({ message: err.message });
      }
      logBackend('GET_GAME_HINT', 'error', { error: String(err) });
      res.status(500).json({ message: 'Server error' });
    }
  });

  // Get game statistics
  app.get(api.games.stats.list.path, requireAuth, async (req, res) => {
    const userId = req.session.userId!;
    logBackend('GET_GAME_STATS', 'start', { userId });
    try {
      const stats = await storage.getUserGameStats(userId);
      logBackend('GET_GAME_STATS', 'success', { count: stats.length });
      res.json(stats);
    } catch (err) {
      logBackend('GET_GAME_STATS', 'error', { error: String(err) });
      res.status(500).json({ message: 'Server error' });
    }
  });

  // Get game statistics for specific game
  app.get(api.games.stats.get.path, requireAuth, async (req, res) => {
    const userId = req.session.userId!;
    const gameType = req.params.gameType as GameType;
    logBackend('GET_GAME_STATS_TYPE', 'start', { userId, gameType });
    try {
      const stats = await storage.getGameStats(userId, gameType);
      if (!stats) {
        return res.status(404).json({ message: 'Game statistics not found' });
      }
      logBackend('GET_GAME_STATS_TYPE', 'success', { gameType });
      res.json(stats);
    } catch (err) {
      logBackend('GET_GAME_STATS_TYPE', 'error', { error: String(err) });
      res.status(500).json({ message: 'Server error' });
    }
  });

  // Get current daily gauntlet (must be before /:date route)
  app.get(api.games.gauntlet.current.path, requireAuth, async (req, res) => {
    const userId = req.session.userId!;
    const today = new Date().toISOString().split('T')[0];
    logBackend('GET_CURRENT_GAUNTLET', 'start', { userId, today });
    try {
      // Ensure gauntlet exists (creates if needed)
      await storage.getOrCreateDailyGauntlet(userId, today);
      
      // Generate games if needed (handles race condition internally)
      await gameEngine.generateDailyGauntlet(userId, today);
      
      // Fetch the final gauntlet state
      const gauntlet = await storage.getOrCreateDailyGauntlet(userId, today);
      if (!gauntlet) {
        throw new Error('Failed to retrieve gauntlet');
      }
      
      logBackend('GET_CURRENT_GAUNTLET', 'success', { gauntletId: gauntlet.id });
      res.json(gauntlet);
    } catch (err) {
      logBackend('GET_CURRENT_GAUNTLET', 'error', { error: String(err) });
      res.status(500).json({ message: 'Server error' });
    }
  });

  // Get or create daily gauntlet by date
  app.get(api.games.gauntlet.get.path, requireAuth, async (req, res) => {
    const userId = req.session.userId!;
    const date = req.params.date;
    logBackend('GET_DAILY_GAUNTLET', 'start', { userId, date });
    try {
      // Ensure gauntlet exists (creates if needed)
      await storage.getOrCreateDailyGauntlet(userId, date);
      
      // Generate games if needed (handles race condition internally)
      await gameEngine.generateDailyGauntlet(userId, date);
      
      // Fetch the final gauntlet state
      const gauntlet = await storage.getOrCreateDailyGauntlet(userId, date);
      if (!gauntlet) {
        throw new Error('Failed to retrieve gauntlet');
      }
      
      logBackend('GET_DAILY_GAUNTLET', 'success', { gauntletId: gauntlet.id });
      res.json(gauntlet);
    } catch (err) {
      logBackend('GET_DAILY_GAUNTLET', 'error', { error: String(err) });
      res.status(500).json({ message: 'Server error' });
    }
  });

  // Update daily gauntlet
  app.put(api.games.gauntlet.update.path, requireAuth, async (req, res) => {
    const userId = req.session.userId!;
    const gauntletId = Number(req.params.id);
    logBackend('UPDATE_DAILY_GAUNTLET', 'start', { userId, gauntletId, body: req.body });
    try {
      // Verify gauntlet exists and belongs to user
      const existingGauntlet = await storage.getDailyGauntlet(gauntletId);
      if (!existingGauntlet) {
        return res.status(404).json({ message: 'Daily gauntlet not found' });
      }
      if (existingGauntlet.userId !== userId) {
        return res.status(403).json({ message: 'Access denied' });
      }
      
      const input = api.games.gauntlet.update.input.parse(req.body);
      const gauntlet = await storage.updateDailyGauntlet(gauntletId, input);
      await createAuditLog(userId, 'update', 'dailyGauntlet', gauntletId, {}, req);
      logBackend('UPDATE_DAILY_GAUNTLET', 'success', { gauntletId });
      res.json(gauntlet);
    } catch (err) {
      if (err instanceof z.ZodError) {
        logBackend('UPDATE_DAILY_GAUNTLET', 'error', { validation: err.errors[0].message });
        return res.status(400).json({ message: err.errors[0].message });
      }
      if (err instanceof Error && err.message.includes('not found')) {
        return res.status(404).json({ message: err.message });
      }
      logBackend('UPDATE_DAILY_GAUNTLET', 'error', { error: String(err) });
      res.status(500).json({ message: 'Server error' });
    }
  });

  // Complete a game in daily gauntlet
  app.post(api.games.gauntlet.completeGame.path, requireAuth, async (req, res) => {
    const userId = req.session.userId!;
    const gauntletId = Number(req.params.id);
    logBackend('COMPLETE_GAUNTLET_GAME', 'start', { userId, gauntletId, body: req.body });
    try {
      // Verify gauntlet exists and belongs to user (additional check at route level)
      const existingGauntlet = await storage.getDailyGauntlet(gauntletId);
      if (!existingGauntlet) {
        return res.status(404).json({ message: 'Daily gauntlet not found' });
      }
      if (existingGauntlet.userId !== userId) {
        return res.status(403).json({ message: 'Access denied' });
      }
      
      const input = api.games.gauntlet.completeGame.input.parse(req.body);
      await gameEngine.completeGauntletGame(userId, gauntletId, input.gameOrder, input.won, input.attempts);
      const gauntlet = await storage.getDailyGauntlet(gauntletId);
      if (!gauntlet) {
        return res.status(404).json({ message: 'Daily gauntlet not found' });
      }
      await createAuditLog(userId, 'complete', 'dailyGauntletGame', gauntletId, { gameOrder: input.gameOrder, won: input.won }, req);
      logBackend('COMPLETE_GAUNTLET_GAME', 'success', { gauntletId, gameOrder: input.gameOrder });
      res.json(gauntlet);
    } catch (err) {
      if (err instanceof z.ZodError) {
        logBackend('COMPLETE_GAUNTLET_GAME', 'error', { validation: err.errors[0].message });
        return res.status(400).json({ message: err.errors[0].message });
      }
      if (err instanceof Error && err.message.includes('not found')) {
        return res.status(404).json({ message: err.message });
      }
      if (err instanceof Error && err.message.includes('does not belong to user')) {
        return res.status(403).json({ message: err.message });
      }
      logBackend('COMPLETE_GAUNTLET_GAME', 'error', { error: String(err) });
      res.status(500).json({ message: 'Server error' });
    }
  });

  // Get game logs for a session
  app.get(api.games.logs.getSession.path, requireAuth, async (req, res) => {
    const userId = req.session.userId!;
    const sessionId = Number(req.params.sessionId);
    logBackend('GET_GAME_LOGS', 'start', { userId, sessionId });
    try {
      const session = await storage.getGameSession(sessionId);
      if (!session || session.userId !== userId) {
        return res.status(404).json({ message: 'Game session not found' });
      }
      const logs = await GameLogger.getSessionLogs(sessionId);
      logBackend('GET_GAME_LOGS', 'success', { sessionId, count: logs.length });
      res.json(logs);
    } catch (err) {
      logBackend('GET_GAME_LOGS', 'error', { error: String(err) });
      res.status(500).json({ message: 'Server error' });
    }
  });

  // List game logs (admin only)
  app.get(api.games.logs.list.path, requireAuth, requireRole(['admin']), async (req, res) => {
    const userId = req.session.userId!;
    logBackend('LIST_GAME_LOGS', 'start', { userId, query: req.query });
    try {
      const filters: { sessionId?: number; gameType?: GameType; limit?: number } = {};
      if (req.query.sessionId) filters.sessionId = Number(req.query.sessionId);
      if (req.query.gameType) filters.gameType = req.query.gameType as GameType;
      if (req.query.limit) filters.limit = Number(req.query.limit);
      
      const logs = await storage.getGameLogs(filters);
      logBackend('LIST_GAME_LOGS', 'success', { count: logs.length });
      res.json(logs);
    } catch (err) {
      logBackend('LIST_GAME_LOGS', 'error', { error: String(err) });
      res.status(500).json({ message: 'Server error' });
    }
  });

  // Leaderboard endpoints
  // Get leaderboard entries
  app.get(api.games.leaderboard.list.path, requireAuth, async (req, res) => {
    const userId = req.session.userId!;
    logBackend('GET_LEADERBOARD', 'start', { userId, query: req.query });
    try {
      const input = api.games.leaderboard.list.input.parse(req.query || {});
      const { entries, totalEntries } = await storage.getLeaderboardEntries({
        gameType: input.gameType,
        mode: input.mode,
        difficulty: input.difficulty,
        period: input.period || 'all-time',
        limit: input.limit || 100,
      });
      
      // Get user's rank
      const { rank: userRank } = await storage.getUserLeaderboardRank(userId, {
        gameType: input.gameType,
        mode: input.mode,
        difficulty: input.difficulty,
        period: input.period || 'all-time',
      });
      
      logBackend('GET_LEADERBOARD', 'success', { count: entries.length, totalEntries });
      res.json({ entries, userRank, totalEntries });
    } catch (err) {
      if (err instanceof z.ZodError) {
        logBackend('GET_LEADERBOARD', 'error', { validation: err.errors[0].message });
        return res.status(400).json({ message: err.errors[0].message });
      }
      logBackend('GET_LEADERBOARD', 'error', { error: String(err) });
      res.status(500).json({ message: 'Server error' });
    }
  });

  // Submit game to leaderboard
  app.post(api.games.leaderboard.submit.path, requireAuth, async (req, res) => {
    const userId = req.session.userId!;
    logBackend('SUBMIT_LEADERBOARD', 'start', { userId, body: req.body });
    try {
      const input = api.games.leaderboard.submit.input.parse(req.body);
      
      if (!input.optIn) {
        return res.status(200).json({ 
          id: 0,
          rank: null,
          message: 'Leaderboard submission skipped (opt-out)' 
        });
      }
      
      const session = await storage.getGameSession(input.sessionId);
      if (!session) {
        return res.status(404).json({ message: 'Game session not found' });
      }
      if (session.userId !== userId) {
        return res.status(403).json({ message: 'Access denied' });
      }
      if (!session.completed || !session.won) {
        return res.status(400).json({ message: 'Only completed winning games can be submitted to leaderboard' });
      }
      
      // Calculate score (lower is better: attempts + time penalty)
      // Score formula: attempts * 1000 + (duration in seconds || max penalty)
      const durationPenalty = session.duration ? session.duration : 3600; // 1 hour max penalty if no duration
      const score = (session.attempts * 1000) + durationPenalty;
      
      // Check if entry already exists for this session
      const existingEntries = await storage.getLeaderboardEntries({ 
        gameType: session.gameType,
        mode: session.mode,
        difficulty: session.difficulty,
        period: 'all-time',
        puzzleDate: session.puzzleDate,
        limit: 10000, // Get all to check for duplicates
      });
      
      const existingEntry = existingEntries.entries.find(e => 
        e.userId === userId && 
        e.gameType === session.gameType &&
        e.mode === session.mode &&
        e.difficulty === session.difficulty &&
        e.puzzleDate === session.puzzleDate
      );
      
      if (existingEntry) {
        // Update if new score is better (lower)
        if (score < existingEntry.score) {
          await storage.deleteLeaderboardEntry(existingEntry.id);
          // Create new entry below
        } else {
          // Already have better or equal score
          const { entries } = await storage.getLeaderboardEntries({
            gameType: session.gameType,
            mode: session.mode,
            difficulty: session.difficulty,
            period: 'all-time',
            puzzleDate: session.puzzleDate,
            limit: 10000,
          });
          const updatedEntry = entries.find(e => e.id === existingEntry.id);
          return res.status(200).json({
            id: existingEntry.id,
            rank: updatedEntry?.rank || null,
            message: 'Leaderboard entry already exists with better or equal score',
          });
        }
      }
      
      const entry = await storage.createLeaderboardEntry({
        userId,
        gameType: session.gameType,
        mode: session.mode,
        difficulty: session.difficulty,
        puzzleDate: session.puzzleDate,
        score,
        attempts: session.attempts,
        duration: session.duration,
        won: session.won,
        submittedAt: session.completedAt || new Date().toISOString(),
      });
      
      // Get updated rank
      const { entries } = await storage.getLeaderboardEntries({
        gameType: session.gameType,
        mode: session.mode,
        difficulty: session.difficulty,
        period: 'all-time',
        puzzleDate: session.puzzleDate,
        limit: 10000,
      });
      
      const rankedEntry = entries.find(e => e.id === entry.id);
      await createAuditLog(userId, 'submit', 'leaderboard', entry.id, { gameType: session.gameType, rank: rankedEntry?.rank }, req);
      logBackend('SUBMIT_LEADERBOARD', 'success', { entryId: entry.id, rank: rankedEntry?.rank });
      res.status(201).json({
        id: entry.id,
        rank: rankedEntry?.rank || null,
        message: 'Successfully submitted to leaderboard',
      });
    } catch (err) {
      if (err instanceof z.ZodError) {
        logBackend('SUBMIT_LEADERBOARD', 'error', { validation: err.errors[0].message });
        return res.status(400).json({ message: err.errors[0].message });
      }
      if (err instanceof Error && err.message.includes('not found')) {
        return res.status(404).json({ message: err.message });
      }
      logBackend('SUBMIT_LEADERBOARD', 'error', { error: String(err) });
      res.status(500).json({ message: 'Server error' });
    }
  });

  // Get user's leaderboard rank
  app.get(api.games.leaderboard.userRank.path, requireAuth, async (req, res) => {
    const userId = req.session.userId!;
    logBackend('GET_USER_LEADERBOARD_RANK', 'start', { userId, query: req.query });
    try {
      const input = api.games.leaderboard.userRank.input.parse(req.query || {});
      const result = await storage.getUserLeaderboardRank(userId, {
        gameType: input.gameType,
        mode: input.mode,
        difficulty: input.difficulty,
        period: input.period || 'all-time',
      });
      
      logBackend('GET_USER_LEADERBOARD_RANK', 'success', { rank: result.rank });
      res.json(result);
    } catch (err) {
      if (err instanceof z.ZodError) {
        logBackend('GET_USER_LEADERBOARD_RANK', 'error', { validation: err.errors[0].message });
        return res.status(400).json({ message: err.errors[0].message });
      }
      logBackend('GET_USER_LEADERBOARD_RANK', 'error', { error: String(err) });
      res.status(500).json({ message: 'Server error' });
    }
  });

  console.log("[STORAGE] File-based storage initialized with role-based access control");

  return httpServer;
}
