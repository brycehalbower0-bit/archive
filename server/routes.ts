import type { Express, Request, Response, NextFunction } from "express";
import type { Server } from "http";
import { storage } from "./storage";
import { api } from "@shared/routes";
import { z } from "zod";

function logBackend(action: string, phase: 'start' | 'success' | 'error', details?: Record<string, unknown>) {
  const timestamp = new Date().toISOString();
  const prefix = phase === 'start' ? '[BACKEND START]' : phase === 'success' ? '[BACKEND COMPLETE]' : '[BACKEND ERROR]';
  console.log(`${prefix} ${timestamp} | ${action}`, details ? JSON.stringify(details) : '');
}

function requireAuth(req: Request, res: Response, next: NextFunction) {
  if (!req.session.userId) {
    return res.status(401).json({ message: 'Not authenticated' });
  }
  next();
}

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  // Auth routes
  app.post(api.auth.login.path, async (req, res) => {
    logBackend('LOGIN', 'start', { username: req.body.username });
    try {
      const input = api.auth.login.input.parse(req.body);
      const user = await storage.getUserByUsername(input.username);
      
      if (!user || user.password !== input.password) {
        logBackend('LOGIN', 'error', { reason: 'Invalid credentials' });
        return res.status(401).json({ message: 'Invalid username or password' });
      }
      
      req.session.userId = user.id;
      logBackend('LOGIN', 'success', { userId: user.id, username: user.username });
      res.json({ id: user.id, username: user.username });
    } catch (err) {
      if (err instanceof z.ZodError) {
        logBackend('LOGIN', 'error', { validation: err.errors[0].message });
        return res.status(400).json({ message: err.errors[0].message });
      }
      logBackend('LOGIN', 'error', { error: String(err) });
      res.status(500).json({ message: 'Server error' });
    }
  });

  app.post(api.auth.signup.path, async (req, res) => {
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
      res.status(201).json({ id: user.id, username: user.username });
    } catch (err) {
      if (err instanceof z.ZodError) {
        logBackend('SIGNUP', 'error', { validation: err.errors[0].message });
        return res.status(400).json({ message: err.errors[0].message });
      }
      logBackend('SIGNUP', 'error', { error: String(err) });
      res.status(500).json({ message: 'Server error' });
    }
  });

  app.post(api.auth.logout.path, (req, res) => {
    logBackend('LOGOUT', 'start', { userId: req.session.userId });
    req.session.destroy((err) => {
      if (err) {
        logBackend('LOGOUT', 'error', { error: String(err) });
        return res.status(500).json({ message: 'Failed to logout' });
      }
      logBackend('LOGOUT', 'success', {});
      res.json({ message: 'Logged out successfully' });
    });
  });

  app.get(api.auth.googleUrl.path, (req, res) => {
    logBackend('GOOGLE_URL', 'start', {});
    try {
      const clientId = process.env.GOOGLE_CLIENT_ID;
      const frontendUrl = process.env.FRONTEND_URL || `${req.protocol}://${req.get('host')}`;
      const redirectUri = `${frontendUrl}/auth/google/callback`;
      const scope = 'openid email profile';
      
      if (!clientId) {
        logBackend('GOOGLE_URL', 'error', { reason: 'GOOGLE_CLIENT_ID not configured' });
        return res.status(500).json({ message: 'Google OAuth not configured' });
      }
      
      const authUrl = `https://accounts.google.com/o/oauth2/v2/auth?` +
        `client_id=${encodeURIComponent(clientId)}&` +
        `redirect_uri=${encodeURIComponent(redirectUri)}&` +
        `response_type=code&` +
        `scope=${encodeURIComponent(scope)}&` +
        `access_type=offline&` +
        `prompt=consent`;
      
      logBackend('GOOGLE_URL', 'success', {});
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
      const redirectUri = `${frontendUrl}/auth/google/callback`;
      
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
      let user = await storage.getUserByGoogleId(googleId);
      if (!user) {
        user = await storage.createGoogleUser(googleId, email, name || email.split('@')[0]);
        logBackend('GOOGLE_LOGIN', 'success', { userId: user.id, username: user.username, action: 'created' });
      } else {
        logBackend('GOOGLE_LOGIN', 'success', { userId: user.id, username: user.username, action: 'existing' });
      }
      
      req.session.userId = user.id;
      res.json({ id: user.id, username: user.username });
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
      res.json({ id: user.id, username: user.username });
    } catch (err) {
      logBackend('GET_ME', 'error', { error: String(err) });
      res.status(500).json({ message: 'Server error' });
    }
  });

  // Preferences routes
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

  // Item routes (now require authentication)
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
      logBackend('DELETE_ITEM', 'success', { id, name: existing.name });
      res.sendStatus(204);
    } catch (err) {
      logBackend('DELETE_ITEM', 'error', { id, error: String(err) });
      res.status(500).json({ message: 'Server error' });
    }
  });

  console.log("[STORAGE] Authentication and in-memory storage initialized");

  return httpServer;
}
