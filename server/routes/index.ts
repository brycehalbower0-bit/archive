import type { Express } from "express";
import express from "express";
import type { Server } from "http";
import { storage } from "../storage";
import { registerAuthRoutes } from "./auth.routes";
import { registerItemsRoutes } from "./items.routes";
import { registerAdminRoutes } from "./admin.routes";
import { registerSettingsRoutes } from "./settings.routes";
import { registerBudgetRoutes } from "./budget.routes";
import { registerCalendarRoutes } from "./calendar.routes";
import { registerGamesRoutes } from "./games.routes";
import { registerLeaderboardRoutes } from "./leaderboard.routes";
import { registerMoviesRoutes } from "./movies.routes";
import { registerPermissionsRoutes } from "./permissions.routes";
import { registerSusanGrantRoutes } from "./susangrant.routes";

import { logger } from '../lib/logger';
export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  // Ensure storage is initialized before accepting requests
  await storage.ensureInitialized();

  // Lightweight health check — no auth, no CSRF, no DB calls.
  // Render uses healthCheckPath: /api/health; external monitors can too.
  app.get('/api/health', (_req, res) => {
    res.json({
      status: 'ok',
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
      version: process.env.npm_package_version || '1.0.0',
    });
  });

  // Register all route modules
  registerAuthRoutes(app);
  registerSettingsRoutes(app);
  registerItemsRoutes(app);
  registerAdminRoutes(app);
  registerBudgetRoutes(app);
  registerCalendarRoutes(app);
  registerGamesRoutes(app);
  registerLeaderboardRoutes(app);
  registerMoviesRoutes(app);
  registerPermissionsRoutes(app);
  registerSusanGrantRoutes(app);

  // Serve funnies101 site
  const { join } = await import("path");
  const funniesPath = join(process.cwd(), "funnies101");
  app.get("/funnies", (req, res) => {
    res.sendFile(join(funniesPath, "site.html"));
  });
  // Serve static files from funnies101 directory (CSS, JS, etc.)
  app.use("/funnies", express.static(funniesPath));

  // Serve Misfit Games privacy policy (public, no auth required)
  const misfitGamesPath = process.env.NODE_ENV === "production"
    ? join(process.cwd(), "dist", "client", "misfit_games")
    : join(process.cwd(), "client", "misfit_games");
  app.get("/privacy", (_req, res) => {
    res.sendFile(join(misfitGamesPath, "privacy.html"));
  });

  // Serve Mother's Day site (public, no auth required)
  const mothersDayPath = join(process.cwd(), "mothersday");
  // Express's default non-strict routing makes app.get("/Mom") match both
  // "/Mom" AND "/Mom/", so an unconditional redirect creates a loop. Only
  // redirect the slash-less form; let "/Mom/" fall through to express.static.
  app.get("/Mom", (req, res, next) => {
    if (req.path.endsWith("/")) return next();
    res.redirect(301, "/Mom/");
  });
  app.use("/Mom", express.static(mothersDayPath));

  logger.info("[STORAGE] File-based storage initialized with role-based access control");

  return httpServer;
}
