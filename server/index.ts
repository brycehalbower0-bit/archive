import express, { type Request, Response, NextFunction } from "express";
import session from "express-session";
import connectSQLite3 from "connect-sqlite3";
import { mkdirSync } from "fs";
import { registerRoutes } from "./routes";
import { serveStatic } from "./static";
import { createServer } from "http";
import { gameWebSocketManager } from "./websocket";
import { DATA_DIR } from "./storage/types";

const app = express();
const httpServer = createServer(app);

// Render (and many other hosts) run Node apps behind a reverse proxy.
// Without trusting the proxy, `req.secure` stays false and secure session
// cookies won't be set, which makes login look successful but the browser
// never stays authenticated.
app.set("trust proxy", 1);

declare module "http" {
  interface IncomingMessage {
    rawBody: unknown;
  }
}

declare module "express-session" {
  interface SessionData {
    userId?: number;
  }
}

// Fail fast if SESSION_SECRET is not set — a missing secret means all sessions
// share a known, guessable signing key and can be forged.
const SESSION_SECRET = process.env.SESSION_SECRET;
if (!SESSION_SECRET) {
  console.error("[FATAL] SESSION_SECRET environment variable is not set. Refusing to start.");
  process.exit(1);
}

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
    concurrentDB: true,
  }) as session.Store,
  cookie: {
    // Use "auto" so secure cookies work correctly behind proxies (Render, etc.)
    // when X-Forwarded-Proto is set.
    secure: process.env.NODE_ENV === "production" ? "auto" : false,
    sameSite: "lax",
    httpOnly: true,
    maxAge: 24 * 60 * 60 * 1000,
  },
});

app.use(sessionMiddleware);

app.use(
  express.json({
    verify: (req, _res, buf) => {
      req.rawBody = buf;
    },
  }),
);

app.use(express.urlencoded({ extended: false }));

export function log(message: string, source = "express") {
  const formattedTime = new Date().toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
    second: "2-digit",
    hour12: true,
  });

  console.log(`${formattedTime} [${source}] ${message}`);
}

app.use((req, res, next) => {
  const start = Date.now();
  const path = req.path;
  let capturedJsonResponse: Record<string, any> | undefined = undefined;

  const originalResJson = res.json;
  res.json = function (bodyJson, ...args) {
    capturedJsonResponse = bodyJson;
    return originalResJson.apply(res, [bodyJson, ...args]);
  };

  res.on("finish", () => {
    const duration = Date.now() - start;
    if (path.startsWith("/api")) {
      let logLine = `${req.method} ${path} ${res.statusCode} in ${duration}ms`;
      if (capturedJsonResponse) {
        logLine += ` :: ${JSON.stringify(capturedJsonResponse)}`;
      }

      log(logLine);
    }
  });

  next();
});

(async () => {
  try {
    // Initialize WebSocket server — pass session middleware so WS connections
    // are authenticated via the session cookie, not untrusted query params.
    gameWebSocketManager.initialize(httpServer, sessionMiddleware);

    await registerRoutes(httpServer, app);

    app.use((err: any, _req: Request, res: Response, _next: NextFunction) => {
      const status = err.status || err.statusCode || 500;
      const message = err.message || "Internal Server Error";

      // Log error before sending response
      console.error(`[ERROR] ${status} ${message}`, err);
      
      // Send response
      res.status(status).json({ message });
      // Don't throw after sending response - the error has been handled
    });

    if (process.env.NODE_ENV === "production") {
      try {
        serveStatic(app);
        log("Static files configured successfully");
      } catch (staticError: any) {
        console.error("[STARTUP] Failed to configure static file serving:", staticError);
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
      console.error('[UNHANDLED REJECTION]', reason);
      console.error('[PROMISE]', promise);
    });

    // Handle uncaught exceptions
    process.on('uncaughtException', (error: Error) => {
      console.error('[UNCAUGHT EXCEPTION]', error);
      // Don't exit immediately - log the error so we can see it on Render
    });
  } catch (error: any) {
    console.error('[STARTUP ERROR]', error);
    console.error('[STACK]', error.stack);
    // Exit with error code so Render knows the process failed
    process.exit(1);
  }
})();
