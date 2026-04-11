import type { Movie, CreateMovieRequest, UpdateMovieRequest } from "@shared/schema";
import type { StorageContext } from "./types";

export async function getMovies(ctx: StorageContext, userId: number): Promise<Movie[]> {
  await ctx.ensureInitialized();
  return ctx.data.movies.filter(movie => movie.userId === userId);
}

export async function getMovie(
  ctx: StorageContext,
  id: number
): Promise<Movie | undefined> {
  await ctx.ensureInitialized();
  return ctx.data.movies.find(movie => movie.id === id);
}

export async function createMovie(
  ctx: StorageContext,
  userId: number,
  movie: CreateMovieRequest
): Promise<Movie> {
  await ctx.ensureInitialized();
  const now = new Date().toISOString();
  const newMovie: Movie = {
    id: ctx.data.nextMovieId++,
    userId,
    name: movie.name,
    type: movie.type,
    ranking: movie.ranking ?? null,
    date: movie.date ?? null,
    genre: movie.genre ?? null,
    comment: movie.comment ?? null,
    createdAt: now,
    updatedAt: now,
  };
  ctx.data.movies.push(newMovie);
  await ctx.forceSave();
  return newMovie;
}

export async function updateMovie(
  ctx: StorageContext,
  id: number,
  updates: UpdateMovieRequest
): Promise<Movie> {
  await ctx.ensureInitialized();
  const index = ctx.data.movies.findIndex(movie => movie.id === id);
  if (index === -1) {
    throw new Error(`Movie with id ${id} not found`);
  }
  const existing = ctx.data.movies[index];
  const updated: Movie = {
    ...existing,
    ...updates,
    id,
    userId: existing.userId,
    createdAt: existing.createdAt,
    updatedAt: new Date().toISOString(),
  };
  ctx.data.movies[index] = updated;
  await ctx.forceSave();
  return updated;
}

export async function deleteMovie(ctx: StorageContext, id: number): Promise<void> {
  await ctx.ensureInitialized();
  const index = ctx.data.movies.findIndex(movie => movie.id === id);
  if (index === -1) {
    throw new Error(`Movie with id ${id} not found`);
  }
  ctx.data.movies.splice(index, 1);
  await ctx.forceSave();
}
