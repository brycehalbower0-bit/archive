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
 * Checks if a user should see detailed error messages.
 * Only tester, admin roles, or username "dev" can see detailed errors.
 */
function canSeeDetailedErrors(user: { role: UserRole; username: string } | null): boolean {
  if (!user) return false;
  return user.role === 'tester' || user.role === 'admin' || user.username === 'dev';
}

/**
 * Sanitizes error messages for non-tester/dev/admin users.
 * Returns generic error messages for regular users.
 * 
 * NOTE: This only sanitizes messages sent to the client in API responses.
 * Console logs (logBackend) and audit logs (createAuditLog) always contain
 * detailed error information for debugging and security purposes.
 */
function sanitizeErrorMessage(errorMessage: string, user: { role: UserRole; username: string } | null): string {
  if (canSeeDetailedErrors(user)) {
    return errorMessage;
  }

  // Generic error messages for regular users
  const lowerMessage = errorMessage.toLowerCase();
  
  // Authentication errors
  if (lowerMessage.includes('not authenticated') || lowerMessage.includes('invalid username') || lowerMessage.includes('invalid password')) {
    return 'Invalid credentials. Please check your username and password.';
  }
  
  // Network/timeout errors
  if (lowerMessage.includes('timeout') || lowerMessage.includes('network')) {
    return 'Connection error. Please check your internet connection and try again.';
  }
  
  // Rate limiting
  if (lowerMessage.includes('too many')) {
    return 'Too many requests. Please wait a moment and try again.';
  }
  
  // Server errors
  if (lowerMessage.includes('server error')) {
    return 'An error occurred. Please try again later.';
  }
  
  // Not found errors
  if (lowerMessage.includes('not found')) {
    return 'The requested resource was not found.';
  }
  
  // Validation errors
  if (lowerMessage.includes('validation')) {
    return 'Invalid input. Please check your data and try again.';
  }
  
  // Generic fallback
  return 'An error occurred. Please try again.';
}

/**
 * Gets the current user from the request session.
 */
async function getRequestUser(req: Request): Promise<{ role: UserRole; username: string } | null> {
  if (!req.session || !req.session.userId) {
    return null;
  }
  try {
    const user = await storage.getUserById(req.session.userId);
    if (!user) return null;
    return { role: user.role, username: user.username };
  } catch {
    return null;
  }
}

/**
 * Middleware to require authentication.
 */
function requireAuth(req: Request, res: Response, next: NextFunction): void {
  if (!req.session || !req.session.userId) {
    return res.status(401).json({ message: 'Not authenticated' });
  }
  next();
}

/**
 * Middleware factory to require specific user roles.
 */
function requireRole(allowedRoles: UserRole[]) {
  return async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    if (!req.session || !req.session.userId) {
      res.status(401).json({ message: 'Not authenticated' });
      return;
    }
    
    try {
      const user = await storage.getUserById(req.session.userId);
      if (!user) {
        // Session has invalid userId, clear it
        req.session.destroy(() => {});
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
      logBackend('REQUIRE_ROLE', 'error', { error: String(err) });
      const user = await getRequestUser(req);
      res.status(500).json({ message: sanitizeErrorMessage('Server error', user) });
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
      
      if (!user) {
        logBackend('LOGIN', 'error', { reason: 'User not found' });
        // Log failed login attempt (use 0 for userId when user doesn't exist)
        await createAuditLog(0, 'login_failed', 'auth', undefined, { 
          username: input.username, 
          reason: 'User not found' 
        }, req);
        // Use same message to prevent username enumeration (always generic for login)
        return res.status(401).json({ message: 'Invalid username or password' });
      }
      
      if (user.password !== input.password) {
        logBackend('LOGIN', 'error', { reason: 'Invalid password', userId: user.id });
        // Log failed login attempt
        await createAuditLog(user.id, 'login_failed', 'auth', undefined, { 
          username: input.username, 
          reason: 'Invalid password' 
        }, req);
        // Always use generic message for login failures
        return res.status(401).json({ message: 'Invalid username or password' });
      }
      
      req.session.userId = user.id;
      
      // Save session explicitly to ensure it's persisted
      await new Promise<void>((resolve, reject) => {
        const timeout = setTimeout(() => {
          reject(new Error('Session save timeout'));
        }, 5000);
        
        req.session.save((err) => {
          clearTimeout(timeout);
          if (err) {
            logBackend('LOGIN', 'error', { reason: 'Session save failed', error: String(err) });
            reject(err);
          } else {
            resolve();
          }
        });
      });
      
      logBackend('LOGIN', 'success', { userId: user.id, username: user.username });
      await createAuditLog(user.id, 'login', 'auth', undefined, { method: 'password' }, req);
      res.json({ id: user.id, username: user.username, role: user.role });
    } catch (err) {
      if (err instanceof z.ZodError) {
        logBackend('LOGIN', 'error', { validation: err.errors[0].message });
        const errorMsg = err.errors[0].message;
        // During login, user is not authenticated yet, so always show generic
        return res.status(400).json({ message: sanitizeErrorMessage(errorMsg, null) });
      }
      logBackend('LOGIN', 'error', { error: String(err) });
      res.status(500).json({ message: sanitizeErrorMessage('Server error', null) });
    }
  });

  app.post(api.auth.signup.path, rateLimit(3, 60 * 60 * 1000), async (req, res) => {
    logBackend('SIGNUP', 'start', { username: req.body.username });
    try {
      const input = api.auth.signup.input.parse(req.body);
      
      const existingUser = await storage.getUserByUsername(input.username);
      if (existingUser) {
        logBackend('SIGNUP', 'error', { reason: 'Username already exists' });
        // During signup, user is not authenticated yet, so always show generic
        return res.status(400).json({ message: sanitizeErrorMessage('Username already taken', null) });
      }
      
      const user = await storage.createUser({
        username: input.username,
        password: input.password,
      });
      
      req.session.userId = user.id;
      
      // Save session explicitly to ensure it's persisted
      await new Promise<void>((resolve, reject) => {
        const timeout = setTimeout(() => {
          reject(new Error('Session save timeout'));
        }, 5000);
        
        req.session.save((err) => {
          clearTimeout(timeout);
          if (err) {
            logBackend('SIGNUP', 'error', { reason: 'Session save failed', error: String(err) });
            reject(err);
          } else {
            resolve();
          }
        });
      });
      
      logBackend('SIGNUP', 'success', { userId: user.id, username: user.username });
      await createAuditLog(user.id, 'signup', 'auth', undefined, { method: 'password' }, req);
      res.status(201).json({ id: user.id, username: user.username, role: user.role });
    } catch (err) {
      if (err instanceof z.ZodError) {
        logBackend('SIGNUP', 'error', { validation: err.errors[0].message });
        const errorMsg = err.errors[0].message;
        // During signup, user is not authenticated yet, so always show generic
        return res.status(400).json({ message: sanitizeErrorMessage(errorMsg, null) });
      }
      logBackend('SIGNUP', 'error', { error: String(err) });
      res.status(500).json({ message: sanitizeErrorMessage('Server error', null) });
    }
  });

  app.post(api.auth.logout.path, requireAuth, async (req, res) => {
    const userId = req.session.userId!;
    logBackend('LOGOUT', 'start', { userId });
    
    // Create audit log before destroying session
    try {
      await createAuditLog(userId, 'logout', 'auth', undefined, {}, req);
    } catch (err) {
      // Log but don't fail logout if audit log fails
      console.error('Failed to create audit log on logout:', err);
    }
    
    // Destroy session with timeout
    await new Promise<void>((resolve) => {
      const timeout = setTimeout(() => {
        // If session destroy times out, still respond successfully
        logBackend('LOGOUT', 'error', { error: 'Session destroy timeout' });
        resolve();
      }, 3000); // 3 second timeout
      
      req.session.destroy((err) => {
        clearTimeout(timeout);
        if (err) {
          logBackend('LOGOUT', 'error', { error: String(err) });
          // Still respond successfully even if destroy fails
        }
        resolve();
      });
    });
    
    logBackend('LOGOUT', 'success', {});
    res.json({ message: 'Logged out successfully' });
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
      // User not authenticated yet, so show generic error
      res.status(500).json({ message: sanitizeErrorMessage('Server error', null) });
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
      
      // Exchange code for token with timeout
      const tokenController = new AbortController();
      const tokenTimeout = setTimeout(() => tokenController.abort(), 10000); // 10 second timeout
      
      let tokenResponse: Response;
      try {
        tokenResponse = await fetch('https://oauth2.googleapis.com/token', {
          method: 'POST',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          body: new URLSearchParams({
            code: input.code,
            client_id: clientId,
            client_secret: clientSecret,
            redirect_uri: redirectUri,
            grant_type: 'authorization_code',
          }),
          signal: tokenController.signal,
        });
        clearTimeout(tokenTimeout);
      } catch (err: any) {
        clearTimeout(tokenTimeout);
        if (err.name === 'AbortError') {
          logBackend('GOOGLE_LOGIN', 'error', { reason: 'Token exchange timeout' });
          return res.status(504).json({ message: 'Request timeout. Please try again.' });
        }
        throw err;
      }
      
      if (!tokenResponse.ok) {
        const errorData = await tokenResponse.text();
        logBackend('GOOGLE_LOGIN', 'error', { reason: 'Token exchange failed', details: errorData });
        return res.status(401).json({ message: 'Invalid authorization code' });
      }
      
      const tokenData = await tokenResponse.json();
      const accessToken = tokenData.access_token;
      
      if (!accessToken) {
        logBackend('GOOGLE_LOGIN', 'error', { reason: 'No access token in response' });
        return res.status(401).json({ message: 'Failed to get access token' });
      }
      
      // Get user info from Google with timeout
      const userInfoController = new AbortController();
      const userInfoTimeout = setTimeout(() => userInfoController.abort(), 10000); // 10 second timeout
      
      let userInfoResponse: Response;
      try {
        userInfoResponse = await fetch('https://www.googleapis.com/oauth2/v2/userinfo', {
          headers: { Authorization: `Bearer ${accessToken}` },
          signal: userInfoController.signal,
        });
        clearTimeout(userInfoTimeout);
      } catch (err: any) {
        clearTimeout(userInfoTimeout);
        if (err.name === 'AbortError') {
          logBackend('GOOGLE_LOGIN', 'error', { reason: 'User info request timeout' });
          return res.status(504).json({ message: 'Request timeout. Please try again.' });
        }
        throw err;
      }
      
      if (!userInfoResponse.ok) {
        logBackend('GOOGLE_LOGIN', 'error', { reason: 'Failed to get user info', status: userInfoResponse.status });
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
      
      // Save session explicitly to ensure it's persisted with timeout
      await new Promise<void>((resolve, reject) => {
        const timeout = setTimeout(() => {
          reject(new Error('Session save timeout'));
        }, 5000); // 5 second timeout for session save
        
        req.session.save((err) => {
          clearTimeout(timeout);
          if (err) {
            logBackend('GOOGLE_LOGIN', 'error', { reason: 'Session save failed', error: String(err) });
            reject(err);
          } else {
            resolve();
          }
        });
      });
      
      // Log successful login
      await createAuditLog(user.id, 'login', 'auth', undefined, { method: 'google', isNewUser }, req);
      
      res.json({ id: user.id, username: user.username, role: user.role });
    } catch (err) {
      if (err instanceof z.ZodError) {
        logBackend('GOOGLE_LOGIN', 'error', { validation: err.errors[0].message });
        // User not authenticated yet, so show generic error
        return res.status(400).json({ message: sanitizeErrorMessage(err.errors[0].message, null) });
      }
      logBackend('GOOGLE_LOGIN', 'error', { error: String(err) });
      // User not authenticated yet, so show generic error
      res.status(500).json({ message: sanitizeErrorMessage('Server error', null) });
    }
  });

  app.get(api.auth.me.path, async (req, res) => {
    logBackend('GET_ME', 'start', { userId: req.session?.userId });
    if (!req.session || !req.session.userId) {
      logBackend('GET_ME', 'error', { reason: 'Not authenticated' });
      return res.status(401).json({ message: 'Not authenticated' });
    }
    
    try {
      const user = await storage.getUserById(req.session.userId);
      if (!user) {
        // User was deleted or doesn't exist, clear session
        req.session.destroy(() => {});
        logBackend('GET_ME', 'error', { reason: 'User not found' });
        return res.status(401).json({ message: 'User not found' });
      }
      logBackend('GET_ME', 'success', { userId: user.id, username: user.username });
      res.json({ id: user.id, username: user.username, role: user.role });
    } catch (err) {
      logBackend('GET_ME', 'error', { error: String(err) });
      // User not authenticated yet, so show generic error
      res.status(500).json({ message: sanitizeErrorMessage('Server error', null) });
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
      const user = await getRequestUser(req);
      res.status(500).json({ message: sanitizeErrorMessage('Server error', user) });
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
        const user = await getRequestUser(req);
        return res.status(400).json({ message: sanitizeErrorMessage(err.errors[0].message, user) });
      }
      logBackend('SAVE_PREFERENCES', 'error', { error: String(err) });
      const user = await getRequestUser(req);
      res.status(500).json({ message: sanitizeErrorMessage('Server error', user) });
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
      const user = await getRequestUser(req);
      res.status(500).json({ message: sanitizeErrorMessage('Server error', user) });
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
      const user = await getRequestUser(req);
      res.status(500).json({ message: sanitizeErrorMessage('Server error', user) });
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
        const user = await getRequestUser(req);
        return res.status(400).json({
          message: sanitizeErrorMessage(err.errors[0].message, user),
          field: err.errors[0].path.join('.'),
        });
      }
      logBackend('CREATE_ITEM', 'error', { error: String(err) });
      const user = await getRequestUser(req);
      res.status(500).json({ message: sanitizeErrorMessage('Server error', user) });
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
        const user = await getRequestUser(req);
        return res.status(400).json({
          message: sanitizeErrorMessage(err.errors[0].message, user),
          field: err.errors[0].path.join('.'),
        });
      }
      logBackend('UPDATE_ITEM', 'error', { id, error: String(err) });
      const user = await getRequestUser(req);
      res.status(500).json({ message: sanitizeErrorMessage('Server error', user) });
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
      const user = await getRequestUser(req);
      res.status(500).json({ message: sanitizeErrorMessage('Server error', user) });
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
      const user = await getRequestUser(req);
      res.status(500).json({ message: sanitizeErrorMessage('Server error', user) });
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
      const user = await getRequestUser(req);
      res.status(500).json({ message: sanitizeErrorMessage('Server error', user) });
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
      const user = await getRequestUser(req);
      res.status(500).json({ message: sanitizeErrorMessage('Server error', user) });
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
      const user = await getRequestUser(req);
      res.status(500).json({ message: sanitizeErrorMessage('Server error', user) });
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
      const user = await getRequestUser(req);
      res.status(500).json({ message: sanitizeErrorMessage('Server error', user) });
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
      const user = await getRequestUser(req);
      res.status(500).json({ message: sanitizeErrorMessage('Server error', user) });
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
      const user = await getRequestUser(req);
      res.status(500).json({ message: sanitizeErrorMessage('Server error', user) });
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
      const user = await getRequestUser(req);
      res.status(500).json({ message: sanitizeErrorMessage('Server error', user) });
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
      const user = await getRequestUser(req);
      res.status(500).json({ message: sanitizeErrorMessage('Server error', user) });
    }
  });

  app.delete('/api/finance/categories/:id', requireAuth, async (req, res) => {
    const userId = req.session.userId!;
    const categoryId = Number(req.params.id);
    logBackend('DELETE_CATEGORY', 'start', { userId, categoryId });
    try {
      const category = await storage.getCategories(userId).then(cats => cats.find(c => c.id === categoryId));
      if (!category) {
        return res.status(404).json({ message: 'Category not found' });
      }
      await storage.deleteCategory(categoryId);
      await createAuditLog(userId, 'delete', 'category', categoryId, { name: category.name }, req);
      logBackend('DELETE_CATEGORY', 'success', { categoryId });
      res.status(204).send();
    } catch (err) {
      logBackend('DELETE_CATEGORY', 'error', { error: String(err) });
      const user = await getRequestUser(req);
      res.status(500).json({ message: sanitizeErrorMessage('Server error', user) });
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
      const user = await getRequestUser(req);
      res.status(500).json({ message: sanitizeErrorMessage('Server error', user) });
    }
  });

  app.post('/api/finance/sub-categories', requireAuth, async (req, res) => {
    const userId = req.session.userId!;
    logBackend('CREATE_SUB_CATEGORY', 'start', { userId, body: req.body });
    try {
      const input = api.finance.subCategories.create.input.parse(req.body);
      const category = await storage.getCategories(userId).then(cats => cats.find(c => c.id === input.categoryId));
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
      const user = await getRequestUser(req);
      res.status(500).json({ message: sanitizeErrorMessage('Server error', user) });
    }
  });

  app.delete('/api/finance/sub-categories/:id', requireAuth, async (req, res) => {
    const userId = req.session.userId!;
    const subCategoryId = Number(req.params.id);
    logBackend('DELETE_SUB_CATEGORY', 'start', { userId, subCategoryId });
    try {
      const subCategory = await storage.getSubCategories(userId).then(subs => subs.find(s => s.id === subCategoryId));
      if (!subCategory) {
        return res.status(404).json({ message: 'SubCategory not found' });
      }
      await storage.deleteSubCategory(subCategoryId);
      await createAuditLog(userId, 'delete', 'sub_category', subCategoryId, { name: subCategory.name }, req);
      logBackend('DELETE_SUB_CATEGORY', 'success', { subCategoryId });
      res.status(204).send();
    } catch (err) {
      logBackend('DELETE_SUB_CATEGORY', 'error', { error: String(err) });
      const user = await getRequestUser(req);
      res.status(500).json({ message: sanitizeErrorMessage('Server error', user) });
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
      const user = await getRequestUser(req);
      res.status(500).json({ message: sanitizeErrorMessage('Server error', user) });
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
      const user = await getRequestUser(req);
      res.status(500).json({ message: sanitizeErrorMessage('Server error', user) });
    }
  });

  console.log("[STORAGE] File-based storage initialized with role-based access control");

  return httpServer;
}
