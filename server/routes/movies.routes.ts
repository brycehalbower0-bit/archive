import type { Express } from "express";
import { api } from "@shared/routes";
import { storage } from "../storage";
import { requireAuth, createAuditLog, validateIdParam, asyncHandler } from "./helpers";

export function registerMoviesRoutes(app: Express): void {
  // ==================== Movie Routes ====================
  app.get(api.movies.list.path, requireAuth, asyncHandler('GET_MOVIES', async (req, res) => {
    const userId = req.session.userId!;
    const movies = await storage.getMovies(userId);
    res.json(movies);
  }));

  app.get(api.movies.get.path, requireAuth, asyncHandler('GET_MOVIE', async (req, res) => {
    const userId = req.session.userId!;
    const id = validateIdParam(req, res, 'id');
    if (id === null) return;
    const movie = await storage.getMovie(id);
    if (!movie) {
      res.status(404).json({ message: 'Movie not found' });
      return;
    }
    if (movie.userId !== userId) {
      res.status(404).json({ message: 'Movie not found' });
      return;
    }
    res.json(movie);
  }));

  app.post(api.movies.create.path, requireAuth, asyncHandler('CREATE_MOVIE', async (req, res) => {
    const userId = req.session.userId!;
    const input = api.movies.create.input.parse(req.body);
    const movie = await storage.createMovie(userId, input);
    await createAuditLog(userId, 'create', 'movie', movie.id, { name: movie.name }, req);
    res.status(201).json(movie);
    return;
  }));

  app.put(api.movies.update.path, requireAuth, asyncHandler('UPDATE_MOVIE', async (req, res) => {
    const userId = req.session.userId!;
    const id = validateIdParam(req, res);
    if (id === null) return;
    const input = api.movies.update.input.parse(req.body);
    const existing = await storage.getMovie(id);
    if (!existing) {
      res.status(404).json({ message: 'Movie not found' });
      return;
    }
    if (existing.userId !== userId) {
      res.status(404).json({ message: 'Movie not found' });
      return;
    }
    const updated = await storage.updateMovie(id, input);
    await createAuditLog(userId, 'update', 'movie', id, { name: updated.name }, req);
    res.json(updated);
    return;
  }));

  app.delete(api.movies.delete.path, requireAuth, asyncHandler('DELETE_MOVIE', async (req, res) => {
    const userId = req.session.userId!;
    const id = validateIdParam(req, res);
    if (id === null) return;
    const existing = await storage.getMovie(id);
    if (!existing) {
      res.status(404).json({ message: 'Movie not found' });
      return;
    }
    if (existing.userId !== userId) {
      res.status(404).json({ message: 'Movie not found' });
      return;
    }
    await storage.deleteMovie(id);
    await createAuditLog(userId, 'delete', 'movie', id, { name: existing.name }, req);
    res.sendStatus(204);
    return;
  }));
}
