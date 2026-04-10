import type { Express } from "express";
import { api } from "@shared/routes";
import { z } from "zod";
import { storage } from "../storage";
import { rateLimit } from "../rateLimit";
import { getBcrypt } from "../bcrypt-wrapper";
import { logBackend, requireAuth, createAuditLog } from "./helpers";

export function registerAuthRoutes(app: Express): void {
  // ==================== Authentication Routes ====================
  app.post(api.auth.login.path, rateLimit(5, 15 * 60 * 1000), async (req, res) => {
    logBackend('LOGIN', 'start', { username: req.body.username });
    try {
      const input = api.auth.login.input.parse(req.body);
      const user = await storage.getUserByUsername(input.username);
      
      if (!user) {
        logBackend('LOGIN', 'error', { reason: 'Invalid credentials' });
        await createAuditLog(0, 'login_failed', 'auth', undefined, { 
          username: input.username, 
          reason: 'Invalid credentials' 
        }, req);
        return res.status(401).json({ message: 'Invalid username or password' });
      }

      const bcrypt = await getBcrypt();
      let passwordMatch = false;
      
      if (user.password) {
        if (user.password.startsWith('$2a$') || user.password.startsWith('$2b$') || user.password.startsWith('$2y$')) {
          passwordMatch = await bcrypt.compare(input.password, user.password);
        } else {
          if (user.password === input.password) {
            passwordMatch = true;
            const hashedPassword = await bcrypt.hash(input.password, 10);
            await storage.updateUserPassword(user.id, hashedPassword);
            console.log(`[AUTH] Migrated password for user ${user.id} to bcrypt hash`);
          }
        }
      }
      
      if (!passwordMatch) {
        logBackend('LOGIN', 'error', { reason: 'Invalid credentials' });
        await createAuditLog(0, 'login_failed', 'auth', undefined, {
          username: input.username,
          reason: 'Invalid credentials'
        }, req);
        return res.status(401).json({ message: 'Invalid username or password' });
      }

      // Regenerate the session on login to prevent session fixation: any
      // pre-login session ID the attacker may have planted is discarded.
      await new Promise<void>((resolve, reject) => {
        req.session.regenerate((err) => (err ? reject(err) : resolve()));
      });
      req.session.userId = user.id;
      await new Promise<void>((resolve, reject) => {
        req.session.save((err) => (err ? reject(err) : resolve()));
      });
      // Issue a fresh CSRF token bound to the new session ID so the client's
      // next mutation doesn't fail against the old token.
      (req as any).csrfToken?.({ overwrite: true });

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
        role: "user",
      });

      // Regenerate the session on signup — same reasoning as login.
      await new Promise<void>((resolve, reject) => {
        req.session.regenerate((err) => (err ? reject(err) : resolve()));
      });
      req.session.userId = user.id;
      await new Promise<void>((resolve, reject) => {
        req.session.save((err) => (err ? reject(err) : resolve()));
      });
      (req as any).csrfToken?.({ overwrite: true });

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
      const baseUrl = frontendUrl.replace(/\/$/, '');
      const redirectUri = `${baseUrl}/auth/google/callback`;
      const scope = 'openid email profile';
      
      if (!clientId) {
        logBackend('GOOGLE_URL', 'error', { reason: 'GOOGLE_CLIENT_ID not configured' });
        return res.status(500).json({ message: 'Google OAuth not configured' });
      }
      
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
    
    res.redirect(`/?oauth_code=${encodeURIComponent(code)}`);
  });

  app.post(api.auth.google.path, async (req, res) => {
    logBackend('GOOGLE_LOGIN', 'start', {});
    try {
      const input = api.auth.google.input.parse(req.body);
      const clientId = process.env.GOOGLE_CLIENT_ID;
      const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
      const frontendUrl = process.env.FRONTEND_URL || `${req.protocol}://${req.get('host')}`;
      const baseUrl = frontendUrl.replace(/\/$/, '');
      const redirectUri = `${baseUrl}/auth/google/callback`;
      
      if (!clientId || !clientSecret) {
        logBackend('GOOGLE_LOGIN', 'error', { reason: 'Google OAuth not configured' });
        return res.status(500).json({ message: 'Google OAuth not configured' });
      }
      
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
      
      let isNewUser = false;
      let user = await storage.getUserByGoogleId(googleId);
      if (!user) {
        user = await storage.createGoogleUser(googleId, email, name || email.split('@')[0]);
        isNewUser = true;
        logBackend('GOOGLE_LOGIN', 'success', { userId: user.id, username: user.username, action: 'created' });
        await createAuditLog(user.id, 'create', 'user', user.id, { method: 'google', email }, req);
      } else {
        user = await storage.updateGoogleUserInfo(user.id, email, name || email.split('@')[0]);
        logBackend('GOOGLE_LOGIN', 'success', { userId: user.id, username: user.username, action: 'existing', updated: true });
      }
      
      // Regenerate the session on Google login — same session fixation
      // reasoning as the password login path.
      await new Promise<void>((resolve, reject) => {
        req.session.regenerate((err) => (err ? reject(err) : resolve()));
      });
      req.session.userId = user.id;
      await new Promise<void>((resolve, reject) => {
        req.session.save((err) => (err ? reject(err) : resolve()));
      });
      (req as any).csrfToken?.({ overwrite: true });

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
}
