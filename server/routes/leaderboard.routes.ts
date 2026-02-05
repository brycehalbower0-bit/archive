import type { Express } from "express";
import { api } from "@shared/routes";
import { z } from "zod";
import { storage } from "../storage";
import { logBackend, requireAuth, createAuditLog } from "./helpers";

export function registerLeaderboardRoutes(app: Express): void {
// Leaderboard endpoints
// Get leaderboard entries
app.get(api.games.leaderboard.list.path, requireAuth, async (req, res) => {
  const userId = req.session.userId!;
  logBackend('GET_LEADERBOARD', 'start', { userId, query: req.query });
  try {
    const input = api.games.leaderboard.list.input.parse(req.query || {});
    const { entries, totalEntries } = await storage.getLeaderboardEntries({
      gameType: input?.gameType,
      mode: input?.mode,
      difficulty: input?.difficulty,
      period: input?.period || 'all-time',
      limit: input?.limit || 100,
    });
    
    // Get user's rank
    const { rank: userRank } = await storage.getUserLeaderboardRank(userId, {
      gameType: input?.gameType,
      mode: input?.mode,
      difficulty: input?.difficulty,
      period: input?.period || 'all-time',
    });
    
    logBackend('GET_LEADERBOARD', 'success', { count: entries.length, totalEntries });
    res.json({ entries, userRank, totalEntries });
  } catch (err) {
    if (err instanceof z.ZodError) {
      logBackend('GET_LEADERBOARD', 'error', { validation: err.errors[0].message });
      return res.status(400).json({ message: err.errors[0].message });
    }
    logBackend('GET_LEADERBOARD', 'error', { error: String(err) });
    res.status(500).json({ message: 'Server error' });
  }
});

// Submit game to leaderboard
app.post(api.games.leaderboard.submit.path, requireAuth, async (req, res) => {
  const userId = req.session.userId!;
  logBackend('SUBMIT_LEADERBOARD', 'start', { userId, body: req.body });
  try {
    const input = api.games.leaderboard.submit.input.parse(req.body);
    
    if (!input.optIn) {
      return res.status(200).json({ 
        id: 0,
        rank: null,
        message: 'Leaderboard submission skipped (opt-out)' 
      });
    }
    
    const session = await storage.getGameSession(input.sessionId);
    if (!session) {
      return res.status(404).json({ message: 'Game session not found' });
    }
    if (session.userId !== userId) {
      return res.status(403).json({ message: 'Access denied' });
    }
    if (!session.completed || !session.won) {
      return res.status(400).json({ message: 'Only completed winning games can be submitted to leaderboard' });
    }
    
    // Calculate score (lower is better: attempts + time penalty)
    // Score formula: attempts * 1000 + (duration in seconds || max penalty)
    const durationPenalty = session.duration ? session.duration : 3600; // 1 hour max penalty if no duration
    const score = (session.attempts * 1000) + durationPenalty;
    
    // Check if entry already exists for this session
    const existingEntries = await storage.getLeaderboardEntries({ 
      gameType: session.gameType,
      mode: session.mode,
      difficulty: session.difficulty,
      period: 'all-time',
      puzzleDate: session.puzzleDate,
      limit: 10000, // Get all to check for duplicates
    });
    
    const existingEntry = existingEntries.entries.find(e => 
      e.userId === userId && 
      e.gameType === session.gameType &&
      e.mode === session.mode &&
      e.difficulty === session.difficulty &&
      e.puzzleDate === session.puzzleDate
    );
    
    if (existingEntry) {
      // Update if new score is better (lower)
      if (score < existingEntry.score) {
        await storage.deleteLeaderboardEntry(existingEntry.id);
        // Create new entry below
      } else {
        // Already have better or equal score
        const { entries } = await storage.getLeaderboardEntries({
          gameType: session.gameType,
          mode: session.mode,
          difficulty: session.difficulty,
          period: 'all-time',
          puzzleDate: session.puzzleDate,
          limit: 10000,
        });
        const updatedEntry = entries.find(e => e.id === existingEntry.id);
        return res.status(200).json({
          id: existingEntry.id,
          rank: updatedEntry?.rank || null,
          message: 'Leaderboard entry already exists with better or equal score',
        });
      }
    }
    
    const entry = await storage.createLeaderboardEntry({
      userId,
      gameType: session.gameType,
      mode: session.mode,
      difficulty: session.difficulty,
      puzzleDate: session.puzzleDate,
      score,
      attempts: session.attempts,
      duration: session.duration,
      won: session.won,
      submittedAt: session.completedAt || new Date().toISOString(),
    });
    
    // Get updated rank
    const { entries } = await storage.getLeaderboardEntries({
      gameType: session.gameType,
      mode: session.mode,
      difficulty: session.difficulty,
      period: 'all-time',
      puzzleDate: session.puzzleDate,
      limit: 10000,
    });
    
    const rankedEntry = entries.find(e => e.id === entry.id);
    await createAuditLog(userId, 'submit', 'leaderboard', entry.id, { gameType: session.gameType, rank: rankedEntry?.rank }, req);
    logBackend('SUBMIT_LEADERBOARD', 'success', { entryId: entry.id, rank: rankedEntry?.rank });
    res.status(201).json({
      id: entry.id,
      rank: rankedEntry?.rank || null,
      message: 'Successfully submitted to leaderboard',
    });
  } catch (err) {
    if (err instanceof z.ZodError) {
      logBackend('SUBMIT_LEADERBOARD', 'error', { validation: err.errors[0].message });
      return res.status(400).json({ message: err.errors[0].message });
    }
    if (err instanceof Error && err.message.includes('not found')) {
      return res.status(404).json({ message: err.message });
    }
    logBackend('SUBMIT_LEADERBOARD', 'error', { error: String(err) });
    res.status(500).json({ message: 'Server error' });
  }
});

// Get user's leaderboard rank
app.get(api.games.leaderboard.userRank.path, requireAuth, async (req, res) => {
  const userId = req.session.userId!;
  logBackend('GET_USER_LEADERBOARD_RANK', 'start', { userId, query: req.query });
  try {
    const input = api.games.leaderboard.userRank.input.parse(req.query || {});
    const result = await storage.getUserLeaderboardRank(userId, {
      gameType: input?.gameType,
      mode: input?.mode,
      difficulty: input?.difficulty,
      period: input?.period || 'all-time',
    });
    
    logBackend('GET_USER_LEADERBOARD_RANK', 'success', { rank: result.rank });
    res.json(result);
  } catch (err) {
    if (err instanceof z.ZodError) {
      logBackend('GET_USER_LEADERBOARD_RANK', 'error', { validation: err.errors[0].message });
      return res.status(400).json({ message: err.errors[0].message });
    }
    logBackend('GET_USER_LEADERBOARD_RANK', 'error', { error: String(err) });
    res.status(500).json({ message: 'Server error' });
  }
});

}