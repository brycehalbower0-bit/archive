import express, { type Express } from "express";
import fs from "fs";
import path from "path";

export function serveStatic(app: Express) {
  const distPath = path.resolve(__dirname, "public");
  if (!fs.existsSync(distPath)) {
    throw new Error(
      `Could not find the build directory: ${distPath}, make sure to build the client first`,
    );
  }

  app.use(express.static(distPath));

  // Serve Misfit Games privacy policy without auth.
  app.get("/privacy", (_req, res) => {
    res.sendFile(path.resolve(process.cwd(), "dist/client/misfit_games/privacy.html"));
  });

  // /susangrant is served by registerSusanGrantRoutes (SSR with live catalog).

  // fall through to index.html if the file doesn't exist
  app.use("*", (_req, res) => {
    res.sendFile(path.resolve(distPath, "index.html"));
  });
}
