import type { Express } from "express";
import { randomBytes } from "crypto";
import { api } from "@shared/routes";
import { z } from "zod";
import { storage } from "../storage";
import { rateLimit } from "../rateLimit";
import { getBcrypt } from "../bcrypt-wrapper";
import { logBackend, requireAuth, createAuditLog } from "./helpers";
import { UsernameTakenError } from "../storage/users.store";
import { generateCsrfToken } from "../index";
import {
  RATE_LIMIT_AUTH_LOGIN_MAX, RATE_LIMIT_AUTH_LOGIN_WINDOW_MS,
  RATE_LIMIT_AUTH_SIGNUP_MAX, RATE_LIMIT_AUTH_SIGNUP_WINDOW_MS,
  RATE_LIMIT_OAUTH_MAX, RATE_LIMIT_OAUTH_WINDOW_MS,
} from "../constants";

import { logger } from '../lib/logger';
/**
 * Resolve the allowed Google OAuth redirect URI from a fixed allow-list
 * (env FRONTEND_URL, which must be set). Host-header-derived fallbacks
 * are rejected to prevent Host header injection attacks.
 */
function resolveGoogleRedirectUri(): string | null {
  const frontendUrl = process.env.FRONTEND_URL;
  if (!frontendUrl) return null;
  try {
    // Validate that FRONTEND_URL parses as an absolute URL.
    const parsed = new URL(frontendUrl);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") return null;
    return `${parsed.origin}/auth/google/callback`;
  } catch {
    return null;
  }
}

export function registerAuthRoutes(app: Express): void {
  // ==================== CSRF Bootstrap ====================
  // SPA pages are served as static files, so a fresh visitor never fires a
  // GET /api/* before their first POST. Without this endpoint the session
  // stays uninitialized (saveUninitialized: false), no session cookie is
  // sent, and the CSRF token — which is HMAC'd to the session ID — no longer
  // matches on the subsequent POST (new session = new ID = 403).
  //
  // Calling this endpoint:
  //  1. writes a small flag to req.session so express-session saves it and
  //     sends the session cookie to the browser
  //  2. lets the existing GET /api/* middleware call generateCsrfToken, which
  //     now binds the token to a stable, persisted session ID
  //
  // The client (AuthProvider) fetches this once on mount so the session +
  // CSRF cookie are ready before the first login or signup POST.
  app.get('/api/csrf-token', (req, res) => {
    // Writing to the session marks it as modified so express-session saves
    // it and sets the session cookie (saveUninitialized: false only skips
    // sessions that were never modified).
    (req.session as any)._csrfReady = true;
    // generateCsrfToken was already called by the GET /api/* middleware above;
    // calling it again here is a no-op if overwrite is false (default) and the
    // cookie is already present, but keeps this handler self-contained.
    generateCsrfToken(req, res);
    res.json({ ok: true });
  });

  // ==================== Authentication Routes ====================
  app.post(api.auth.login.path, rateLimit(RATE_LIMIT_AUTH_LOGIN_MAX, RATE_LIMIT_AUTH_LOGIN_WINDOW_MS), async (req, res) => {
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
          // Plaintext password in storage — refuse login entirely rather
          // than silently migrating. Silent migration lets an attacker with
          // a stolen copy of the old plaintext database keep using the
          // credentials indefinitely. Users in this state must have their
          // password reset by an admin via
          // POST /api/admin/users/:id/reset-password.
          logBackend('LOGIN', 'error', {
            reason: 'Password requires reset',
            userId: user.id,
          });
          await createAuditLog(user.id, 'login_blocked', 'auth', user.id, {
            username: input.username,
            reason: 'plaintext_password_requires_reset',
          }, req);
          return res.status(403).json({
            message: 'Your password must be reset by an administrator before you can log in.',
          });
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
      generateCsrfToken(req, res, { overwrite: true, validateOnReuse: false });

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

  app.post(api.auth.signup.path, rateLimit(RATE_LIMIT_AUTH_SIGNUP_MAX, RATE_LIMIT_AUTH_SIGNUP_WINDOW_MS), async (req, res) => {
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
      generateCsrfToken(req, res, { overwrite: true, validateOnReuse: false });

      logBackend('SIGNUP', 'success', { userId: user.id, username: user.username });
      await createAuditLog(user.id, 'signup', 'auth', undefined, { method: 'password' }, req);
      res.status(201).json({ id: user.id, username: user.username, role: user.role });
    } catch (err) {
      if (err instanceof z.ZodError) {
        logBackend('SIGNUP', 'error', { validation: err.errors[0].message });
        return res.status(400).json({ message: err.errors[0].message });
      }
      if (err instanceof UsernameTakenError) {
        logBackend('SIGNUP', 'error', { reason: 'Username already exists (race)' });
        return res.status(409).json({ message: 'Username already taken' });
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
        logger.error('Failed to create logout audit log:', logErr);
      });
      logBackend('LOGOUT', 'success', {});
      res.json({ message: 'Logged out successfully' });
    });
  });

  app.get(api.auth.googleUrl.path, (req, res) => {
    logBackend('GOOGLE_URL', 'start', {});
    try {
      const clientId = process.env.GOOGLE_CLIENT_ID;
      const redirectUri = resolveGoogleRedirectUri();

      if (!clientId) {
        logBackend('GOOGLE_URL', 'error', { reason: 'GOOGLE_CLIENT_ID not configured' });
        return res.status(500).json({ message: 'Google OAuth not configured' });
      }
      if (!redirectUri) {
        logBackend('GOOGLE_URL', 'error', { reason: 'FRONTEND_URL not configured' });
        return res.status(500).json({ message: 'Google OAuth not configured' });
      }

      // Generate a cryptographically random state and nonce bound to this
      // session. Google echoes state back on the callback (CSRF protection)
      // and embeds nonce in the id_token (replay protection).
      const state = randomBytes(32).toString('hex');
      const nonce = randomBytes(32).toString('hex');
      req.session.oauthState = state;
      req.session.oauthNonce = nonce;
      req.session.save((saveErr) => {
        if (saveErr) {
          logBackend('GOOGLE_URL', 'error', { error: String(saveErr) });
          return res.status(500).json({ message: 'Server error' });
        }

        const scope = 'openid email profile';
        const authUrl = `https://accounts.google.com/o/oauth2/v2/auth?` +
          `client_id=${encodeURIComponent(clientId)}&` +
          `redirect_uri=${encodeURIComponent(redirectUri)}&` +
          `response_type=code&` +
          `scope=${encodeURIComponent(scope)}&` +
          `state=${encodeURIComponent(state)}&` +
          `nonce=${encodeURIComponent(nonce)}&` +
          `access_type=offline&` +
          `prompt=consent`;

        logBackend('GOOGLE_URL', 'success', { redirectUri });
        res.json({ url: authUrl });
      });
    } catch (err) {
      logBackend('GOOGLE_URL', 'error', { error: String(err) });
      res.status(500).json({ message: 'Server error' });
    }
  });

  app.get('/auth/google/callback', rateLimit(RATE_LIMIT_OAUTH_MAX, RATE_LIMIT_OAUTH_WINDOW_MS), async (req, res) => {
    const code = req.query.code as string | undefined;
    const state = req.query.state as string | undefined;
    const error = req.query.error as string | undefined;

    if (error) {
      logBackend('GOOGLE_CALLBACK', 'error', { error });
      return res.redirect(`/?oauth_error=${encodeURIComponent(error)}`);
    }

    if (!code) {
      logBackend('GOOGLE_CALLBACK', 'error', { reason: 'No code provided' });
      return res.redirect('/?oauth_error=no_code');
    }

    // Validate state against the value stored on the session at authorize
    // time. Missing or mismatched state means the callback did not
    // originate from an authorize request this browser initiated.
    const expectedState = req.session.oauthState;
    if (!expectedState || !state || expectedState !== state) {
      logBackend('GOOGLE_CALLBACK', 'error', {
        reason: 'Invalid or missing state',
        hasExpected: Boolean(expectedState),
        hasActual: Boolean(state),
      });
      // Consume whatever state was there, regardless.
      delete req.session.oauthState;
      req.session.save(() => {
        res.redirect('/?oauth_error=invalid_state');
      });
      return;
    }

    // One-time use: clear the state before continuing so the same value
    // cannot be replayed.
    delete req.session.oauthState;
    req.session.save((saveErr) => {
      if (saveErr) {
        logBackend('GOOGLE_CALLBACK', 'error', { error: String(saveErr) });
        return res.redirect('/?oauth_error=server_error');
      }
      res.redirect(`/?oauth_code=${encodeURIComponent(code)}`);
    });
  });

  app.post(api.auth.google.path, async (req, res) => {
    logBackend('GOOGLE_LOGIN', 'start', {});
    try {
      const input = api.auth.google.input.parse(req.body);
      const clientId = process.env.GOOGLE_CLIENT_ID;
      const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
      const redirectUri = resolveGoogleRedirectUri();

      if (!clientId || !clientSecret || !redirectUri) {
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

      // Verify the nonce embedded in the id_token against the value stored
      // in the session at authorize time. The token came directly from Google
      // over TLS so we skip signature verification and just decode the payload.
      const expectedNonce = req.session.oauthNonce;
      delete req.session.oauthNonce;
      await new Promise<void>((resolve) => req.session.save(() => resolve()));

      if (tokenData.id_token) {
        try {
          const parts = (tokenData.id_token as string).split('.');
          const payload = JSON.parse(Buffer.from(parts[1], 'base64url').toString('utf8'));
          if (!expectedNonce || payload.nonce !== expectedNonce) {
            logBackend('GOOGLE_LOGIN', 'error', { reason: 'Nonce mismatch' });
            return res.status(401).json({ message: 'OAuth nonce validation failed' });
          }
        } catch {
          logBackend('GOOGLE_LOGIN', 'error', { reason: 'Failed to decode id_token' });
          return res.status(401).json({ message: 'OAuth token validation failed' });
        }
      }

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
      generateCsrfToken(req, res, { overwrite: true, validateOnReuse: false });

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
