// Validate environment variables before anything else. This throws and
// exits the process on invalid/missing config so we never bring up an
// insecure server.
import { env } from "./env";

import express, { type Request, Response, NextFunction } from "express";
import session from "express-session";
import connectSQLite3 from "connect-sqlite3";
import cookieParser from "cookie-parser";
import { doubleCsrf } from "csrf-csrf";
import { mkdirSync } from "fs";
import { registerRoutes } from "./routes";
import { serveStatic } from "./static";
import { createServer } from "http";
import { gameWebSocketManager } from "./websocket";
import { DATA_DIR } from "./storage/types";
import { SESSION_MAX_AGE_MS } from "./constants";

import compression from "compression";
import { logger } from './lib/logger';
const app = express();
const httpServer = createServer(app);

// Render (and many other hosts) run Node apps behind a reverse proxy.
// Without trusting the proxy, `req.secure` stays false and secure session
// cookies won't be set, which makes login look successful but the browser
// never stays authenticated.
app.set("trust proxy", 1);

// Gzip/deflate compression for all responses. Mount before routes so every
// response — API JSON and static assets — benefits. Skips already-compressed
// content-types automatically (images, pre-compressed bundles, etc.).
app.use(compression());

declare module "http" {
  interface IncomingMessage {
    rawBody: unknown;
  }
}

declare module "express-session" {
  interface SessionData {
    userId?: number;
    oauthState?: string;
    oauthNonce?: string;
  }
}

// SESSION_SECRET is guaranteed to be present and meet minimum length by
// env.ts at boot; just pull it through a const for readability.
const SESSION_SECRET = env.SESSION_SECRET;

// Ensure data directory exists before creating the session store
mkdirSync(DATA_DIR, { recursive: true });

const SQLiteStore = connectSQLite3(session);

// Exported so the WebSocket server can run it on upgrade requests to
// authenticate connections via the session cookie instead of query params.
export const sessionMiddleware = session({
  secret: SESSION_SECRET,
  resave: false,
  saveUninitialized: false,
  store: new SQLiteStore({
    db: "sessions.db",
    dir: DATA_DIR,
    table: "sessions",
    concurrentDB: "true",
  }) as session.Store,
  cookie: {
    // Use "auto" so secure cookies work correctly behind proxies (Render, etc.)
    // when X-Forwarded-Proto is set.
    secure: process.env.NODE_ENV === "production" ? "auto" : false,
    sameSite: "lax",
    httpOnly: true,
    maxAge: SESSION_MAX_AGE_MS,
  },
});

app.use(sessionMiddleware);

// cookie-parser must come after session (which also reads cookies) and
// before csrf-csrf (which needs req.cookies populated).
app.use(cookieParser());

// CSRF protection — double-submit cookie pattern via csrf-csrf.
// Using "csrf-token" as the cookie name to avoid the __Host- prefix which
// requires HTTPS (breaks local dev). Header name stays "x-csrf-token".
const csrfInstance = doubleCsrf({
  getSecret: () => SESSION_SECRET as string,
  getSessionIdentifier: (req) => (req as Request).session?.id ?? "",
  cookieName: "csrf-token",
  cookieOptions: {
    sameSite: "lax",
    httpOnly: false, // Must be JS-readable for the double-submit pattern
    secure: process.env.NODE_ENV === "production",
    path: "/",
  },
});

export const generateCsrfToken = csrfInstance.generateCsrfToken;
const { doubleCsrfProtection } = csrfInstance;

// Ensure a CSRF cookie is set on every GET so the client always has a
// token available before it makes its first mutation.
app.use("/api", (req, _res, next) => {
  if (req.method === "GET") {
    generateCsrfToken(req, _res);
  }
  next();
});

// Apply CSRF validation to all state-changing routes (POST/PUT/PATCH/DELETE).
// GET/HEAD/OPTIONS are automatically exempt. /api/health is explicitly skipped
// so Render's health-check pings don't need a CSRF token.
// CSRF is bypassed for two explicit non-browser paths:
//   /api/health                       — Render's healthcheck
//   /api/susangrant/square-webhook    — Square's webhook callback; auth is the
//                                       HMAC signature header, not a session.
app.use((req, res, next) => {
  if (req.path === '/api/health') return next();
  if (req.path === '/api/susangrant/square-webhook') return next();
  doubleCsrfProtection(req, res, next);
});

app.use(
  express.json({
    verify: (req, _res, buf) => {
      req.rawBody = buf;
    },
  }),
);

app.use(express.urlencoded({ extended: false }));

export function log(message: string, source = "express") {
  logger.info(`[${source}] ${message}`, { source });
}

app.use((req, res, next) => {
  const start = Date.now();
  const path = req.path;

  res.on("finish", () => {
    const duration = Date.now() - start;
    if (path.startsWith("/api")) {
      // Deliberately never log the response body. Response bodies can
      // contain user PII, session-bearing tokens, password-reset links,
      // audit log contents, etc., and request logs are the wrong place
      // for that to end up. Status + method + path + duration is enough
      // for normal operational logging.
      log(`${req.method} ${path} ${res.statusCode} in ${duration}ms`);
    }
  });

  next();
});

(async () => {
  try {
    // Initialize SQLite DB + run pending Drizzle migrations.
    // Phase 1 is schema-only — JSON storage remains the source of truth.
    // A native-module load failure (e.g., missing better-sqlite3 binding on
    // some platforms) is logged as a warning and does NOT abort startup,
    // since no request path reads from or writes to SQLite in Phase 1.
    try {
      await import("./db/client");
    } catch (dbErr) {
      logger.warn("[DB] SQLite client failed to load — continuing without SQLite", { err: String(dbErr) });
    }

    // Initialize WebSocket server — pass session middleware so WS connections
    // are authenticated via the session cookie, not untrusted query params.
    gameWebSocketManager.initialize(httpServer, sessionMiddleware);

    await registerRoutes(httpServer, app);

    app.use((err: any, _req: Request, res: Response, _next: NextFunction) => {
      const status = err.status || err.statusCode || 500;
      const message = err.message || "Internal Server Error";

      // Log error before sending response
      logger.error(`[ERROR] ${status} ${message}`, err);
      
      // Send response
      res.status(status).json({ message });
      // Don't throw after sending response - the error has been handled
    });

    if (process.env.NODE_ENV === "production") {
      try {
        serveStatic(app);
        log("Static files configured successfully");
      } catch (staticError: any) {
        logger.error("[STARTUP] Failed to configure static file serving:", staticError);
        // Don't throw - allow server to start even if static files fail
        // This allows debugging on Render
        log("WARNING: Static file serving failed, but continuing startup");
      }
    } else {
      const { setupVite } = await import("./vite");
      await setupVite(httpServer, app);
    }

    const port = parseInt(process.env.PORT || "5000", 10);
    httpServer.listen(
      {
        port,
        host: "0.0.0.0",
        reusePort: true,
      },
      () => {
        log(`serving on port ${port}`);
      },
    );

    // Graceful shutdown
    process.on('SIGTERM', () => {
      log('SIGTERM received, closing WebSocket server...');
      gameWebSocketManager.close();
      httpServer.close(() => {
        log('HTTP server closed');
        process.exit(0);
      });
    });

    // Handle unhandled promise rejections
    process.on('unhandledRejection', (reason: any, promise: Promise<any>) => {
      logger.error('[UNHANDLED REJECTION]', reason);
      logger.error('[PROMISE]', promise);
    });

    // Handle uncaught exceptions
    process.on('uncaughtException', (error: Error) => {
      logger.error('[UNCAUGHT EXCEPTION]', error);
      // Don't exit immediately - log the error so we can see it on Render
    });
  } catch (error: any) {
    logger.error('[STARTUP ERROR]', error);
    logger.error('[STACK]', error.stack);
    // Exit with error code so Render knows the process failed
    process.exit(1);
  }
})();
