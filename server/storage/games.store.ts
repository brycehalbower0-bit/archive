import type {
  GameSession,
  GameStats,
  DailyGauntlet,
  GameLog,
  LeaderboardEntry,
  GameType,
  GameMode,
  Difficulty,
  LeaderboardPeriod,
  CreateGameSessionRequest,
  UpdateGameSessionRequest,
  UpdateDailyGauntletRequest,
} from "@shared/schema";
import type { StorageContext } from "./types";

// ==================== Game Sessions ====================

export async function getGameSession(
  ctx: StorageContext,
  id: number
): Promise<GameSession | undefined> {
  await ctx.ensureInitialized();
  return ctx.data.gameSessions.find(session => session.id === id);
}

export async function getUserGameSessions(
  ctx: StorageContext,
  userId: number,
  filters?: { gameType?: GameType; mode?: GameMode; puzzleDate?: string }
): Promise<GameSession[]> {
  await ctx.ensureInitialized();
  let sessions = ctx.data.gameSessions.filter(session => session.userId === userId);

  if (filters) {
    if (filters.gameType) {
      sessions = sessions.filter(s => s.gameType === filters.gameType);
    }
    if (filters.mode) {
      sessions = sessions.filter(s => s.mode === filters.mode);
    }
    if (filters.puzzleDate) {
      sessions = sessions.filter(s => s.puzzleDate === filters.puzzleDate);
    }
  }

  return sessions;
}

export async function createGameSession(
  ctx: StorageContext,
  userId: number,
  sessionData: CreateGameSessionRequest
): Promise<GameSession> {
  await ctx.ensureInitialized();

  const now = new Date().toISOString();
  const puzzleId =
    sessionData.puzzleId ||
    `${sessionData.gameType}-${sessionData.mode}-${sessionData.puzzleDate || now.split("T")[0]}-${Date.now()}`;
  const puzzleDate = sessionData.puzzleDate || now.split("T")[0];

  const session: GameSession = {
    id: ctx.data.nextGameSessionId++,
    userId,
    gameType: sessionData.gameType,
    mode: sessionData.mode,
    difficulty: sessionData.difficulty,
    puzzleDate,
    puzzleId,
    state: {},
    guesses: [],
    completed: false,
    won: false,
    attempts: 0,
    maxAttempts: sessionData.maxAttempts || 6,
    startedAt: now,
    completedAt: null,
    duration: null,
    createdAt: now,
    updatedAt: now,
  };

  ctx.data.gameSessions.push(session);
  await ctx.forceSave();
  return session;
}

export async function updateGameSession(
  ctx: StorageContext,
  id: number,
  updates: UpdateGameSessionRequest
): Promise<GameSession> {
  await ctx.ensureInitialized();

  const session = ctx.data.gameSessions.find(s => s.id === id);
  if (!session) {
    throw new Error(`Game session with id ${id} not found`);
  }

  if (updates.state !== undefined) session.state = updates.state;
  if (updates.guesses !== undefined) session.guesses = updates.guesses;
  if (updates.completed !== undefined) session.completed = updates.completed;
  if (updates.won !== undefined) session.won = updates.won;
  if (updates.attempts !== undefined) session.attempts = updates.attempts;
  if (updates.completedAt !== undefined) {
    session.completedAt = updates.completedAt;
    if (updates.completedAt) {
      session.completed = true;
      const startTime = new Date(session.startedAt).getTime();
      const endTime = new Date(updates.completedAt).getTime();
      session.duration = Math.floor((endTime - startTime) / 1000);
    }
  }
  if (updates.duration !== undefined) {
    session.duration = updates.duration;
  }

  session.updatedAt = new Date().toISOString();
  await ctx.forceSave();
  return session;
}

// ==================== Game Stats ====================

export async function getUserGameStats(
  ctx: StorageContext,
  userId: number
): Promise<GameStats[]> {
  await ctx.ensureInitialized();
  return ctx.data.gameStats.filter(stats => stats.userId === userId);
}

export async function getGameStats(
  ctx: StorageContext,
  userId: number,
  gameType: GameType
): Promise<GameStats | undefined> {
  await ctx.ensureInitialized();
  return ctx.data.gameStats.find(
    stats => stats.userId === userId && stats.gameType === gameType
  );
}

export async function getOrCreateGameStats(
  ctx: StorageContext,
  userId: number,
  gameType: GameType
): Promise<GameStats> {
  await ctx.ensureInitialized();

  let stats = ctx.data.gameStats.find(
    s => s.userId === userId && s.gameType === gameType
  );

  if (!stats) {
    const now = new Date().toISOString();
    const defaultDifficultyStats = {
      easy:   { gamesPlayed: 0, gamesWon: 0, averageAttempts: 0, averageTime: null, bestTime: null },
      medium: { gamesPlayed: 0, gamesWon: 0, averageAttempts: 0, averageTime: null, bestTime: null },
      hard:   { gamesPlayed: 0, gamesWon: 0, averageAttempts: 0, averageTime: null, bestTime: null },
      expert: { gamesPlayed: 0, gamesWon: 0, averageAttempts: 0, averageTime: null, bestTime: null },
    };

    stats = {
      id: ctx.data.nextGameStatsId++,
      userId,
      gameType,
      totalGames: 0,
      gamesWon: 0,
      currentStreak: 0,
      maxStreak: 0,
      lastPlayedDate: null,
      lastWonDate: null,
      averageAttempts: 0,
      averageTime: null,
      bestTime: null,
      totalTime: 0,
      difficultyStats: defaultDifficultyStats,
      updatedAt: now,
    };

    ctx.data.gameStats.push(stats);
    await ctx.forceSave();
  }

  return stats;
}

export async function updateGameStats(
  ctx: StorageContext,
  userId: number,
  gameType: GameType,
  updates: Partial<GameStats>
): Promise<GameStats> {
  await ctx.ensureInitialized();

  const stats = await getOrCreateGameStats(ctx, userId, gameType);

  if (updates.totalGames !== undefined) stats.totalGames = updates.totalGames;
  if (updates.gamesWon !== undefined) stats.gamesWon = updates.gamesWon;
  if (updates.currentStreak !== undefined) stats.currentStreak = updates.currentStreak;
  if (updates.maxStreak !== undefined) stats.maxStreak = updates.maxStreak;
  if (updates.lastPlayedDate !== undefined) stats.lastPlayedDate = updates.lastPlayedDate;
  if (updates.lastWonDate !== undefined) stats.lastWonDate = updates.lastWonDate;
  if (updates.averageAttempts !== undefined) stats.averageAttempts = updates.averageAttempts;
  if (updates.averageTime !== undefined) stats.averageTime = updates.averageTime;
  if (updates.bestTime !== undefined) stats.bestTime = updates.bestTime;
  if (updates.totalTime !== undefined) stats.totalTime = updates.totalTime;
  if (updates.difficultyStats !== undefined) stats.difficultyStats = updates.difficultyStats;

  stats.updatedAt = new Date().toISOString();
  await ctx.forceSave();
  return stats;
}

// ==================== Daily Gauntlets ====================

export async function getDailyGauntlet(
  ctx: StorageContext,
  id: number
): Promise<DailyGauntlet | undefined> {
  await ctx.ensureInitialized();
  return ctx.data.dailyGauntlets.find(gauntlet => gauntlet.id === id);
}

export async function getUserDailyGauntlets(
  ctx: StorageContext,
  userId: number,
  filters?: { date?: string }
): Promise<DailyGauntlet[]> {
  await ctx.ensureInitialized();
  let gauntlets = ctx.data.dailyGauntlets.filter(g => g.userId === userId);
  if (filters?.date) {
    gauntlets = gauntlets.filter(g => g.date === filters.date);
  }
  return gauntlets;
}

export async function getOrCreateDailyGauntlet(
  ctx: StorageContext,
  userId: number,
  date: string
): Promise<DailyGauntlet> {
  await ctx.ensureInitialized();

  let gauntlet = ctx.data.dailyGauntlets.find(
    g => g.userId === userId && g.date === date
  );

  if (!gauntlet) {
    const now = new Date().toISOString();
    gauntlet = {
      id: ctx.data.nextDailyGauntletId++,
      userId,
      date,
      games: [],
      completed: false,
      gamesCompleted: 0,
      startedAt: now,
      completedAt: null,
    };

    ctx.data.dailyGauntlets.push(gauntlet);
    await ctx.forceSave();
  }

  return gauntlet;
}

export async function updateDailyGauntlet(
  ctx: StorageContext,
  id: number,
  updates: UpdateDailyGauntletRequest
): Promise<DailyGauntlet> {
  await ctx.ensureInitialized();

  const gauntlet = ctx.data.dailyGauntlets.find(g => g.id === id);
  if (!gauntlet) {
    throw new Error(`Daily gauntlet with id ${id} not found`);
  }

  if (updates.games !== undefined) gauntlet.games = updates.games;
  if (updates.completed !== undefined) gauntlet.completed = updates.completed;
  if (updates.gamesCompleted !== undefined) gauntlet.gamesCompleted = updates.gamesCompleted;
  if (updates.completedAt !== undefined) {
    gauntlet.completedAt = updates.completedAt;
    if (updates.completedAt) {
      gauntlet.completed = true;
    }
  }

  await ctx.forceSave();
  return gauntlet;
}

// ==================== Game Logs ====================

export async function createGameLog(
  ctx: StorageContext,
  logData: Omit<GameLog, "id" | "timestamp">
): Promise<GameLog> {
  await ctx.ensureInitialized();

  const log: GameLog = {
    id: ctx.data.nextGameLogId++,
    ...logData,
    timestamp: new Date().toISOString(),
  };

  ctx.data.gameLogs.push(log);
  await ctx.forceSave();
  return log;
}

export async function getGameLogs(
  ctx: StorageContext,
  filters?: { userId?: number; sessionId?: number; gameType?: GameType; limit?: number }
): Promise<GameLog[]> {
  await ctx.ensureInitialized();

  let logs = [...ctx.data.gameLogs];

  if (filters) {
    if (filters.userId !== undefined) {
      logs = logs.filter(log => log.userId === filters.userId);
    }
    if (filters.sessionId !== undefined) {
      logs = logs.filter(log => log.sessionId === filters.sessionId);
    }
    if (filters.gameType) {
      logs = logs.filter(log => log.gameType === filters.gameType);
    }
  }

  logs.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());

  if (filters?.limit !== undefined && filters.limit > 0) {
    logs = logs.slice(0, filters.limit);
  }

  return logs;
}

// ==================== Leaderboards ====================

export async function createLeaderboardEntry(
  ctx: StorageContext,
  entryData: Omit<LeaderboardEntry, "id" | "createdAt" | "rank" | "username">
): Promise<LeaderboardEntry> {
  await ctx.ensureInitialized();

  const user = ctx.data.users.find(u => u.id === entryData.userId);
  if (!user) {
    throw new Error(`User ${entryData.userId} not found`);
  }

  const entry: LeaderboardEntry = {
    id: ctx.data.nextLeaderboardEntryId++,
    userId: entryData.userId,
    username: user.username,
    gameType: entryData.gameType,
    mode: entryData.mode,
    difficulty: entryData.difficulty,
    puzzleDate: entryData.puzzleDate,
    score: entryData.score,
    attempts: entryData.attempts,
    duration: entryData.duration,
    won: entryData.won,
    submittedAt: entryData.submittedAt,
    rank: 0, // calculated on retrieval
    createdAt: new Date().toISOString(),
  };

  ctx.data.leaderboardEntries.push(entry);
  await ctx.forceSave();
  return entry;
}

export async function getLeaderboardEntries(
  ctx: StorageContext,
  filters?: {
    gameType?: GameType;
    mode?: GameMode;
    difficulty?: Difficulty;
    period?: LeaderboardPeriod;
    puzzleDate?: string;
    limit?: number;
  }
): Promise<{ entries: LeaderboardEntry[]; totalEntries: number }> {
  await ctx.ensureInitialized();

  let entries = [...ctx.data.leaderboardEntries];

  if (filters?.period) {
    const now = new Date();
    let startDate: Date;

    switch (filters.period) {
      case "daily":
        startDate = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        break;
      case "weekly": {
        const dayOfWeek = now.getDay();
        startDate = new Date(now);
        startDate.setDate(now.getDate() - dayOfWeek);
        startDate.setHours(0, 0, 0, 0);
        break;
      }
      case "monthly":
        startDate = new Date(now.getFullYear(), now.getMonth(), 1);
        break;
      case "all-time":
      default:
        startDate = new Date(0);
    }

    entries = entries.filter(entry => new Date(entry.submittedAt) >= startDate);
  }

  if (filters?.gameType) {
    entries = entries.filter(e => e.gameType === filters.gameType);
  }
  if (filters?.mode) {
    entries = entries.filter(e => e.mode === filters.mode);
  }
  if (filters?.difficulty) {
    entries = entries.filter(e => e.difficulty === filters.difficulty);
  }
  if (filters?.puzzleDate) {
    entries = entries.filter(e => e.puzzleDate === filters.puzzleDate);
  }

  // Only include won games
  entries = entries.filter(e => e.won);

  // Sort: higher score better, faster duration better, fewer attempts better, earlier submission wins ties
  entries.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    if (a.duration !== null && b.duration !== null && a.duration !== b.duration) {
      return a.duration - b.duration;
    } else if (a.duration === null && b.duration !== null) return 1;
    else if (a.duration !== null && b.duration === null) return -1;
    if (a.attempts !== b.attempts) return a.attempts - b.attempts;
    return new Date(a.submittedAt).getTime() - new Date(b.submittedAt).getTime();
  });

  const totalEntries = entries.length;

  entries = entries.map((entry, index) => ({ ...entry, rank: index + 1 }));

  if (filters?.limit !== undefined && filters.limit > 0) {
    entries = entries.slice(0, filters.limit);
  }

  return { entries, totalEntries };
}

export async function getUserLeaderboardRank(
  ctx: StorageContext,
  userId: number,
  filters?: {
    gameType?: GameType;
    mode?: GameMode;
    difficulty?: Difficulty;
    period?: LeaderboardPeriod;
  }
): Promise<{ rank: number | null; entry: LeaderboardEntry | null; totalEntries: number }> {
  await ctx.ensureInitialized();

  const { entries, totalEntries } = await getLeaderboardEntries(ctx, {
    ...filters,
    limit: undefined,
  });

  const userEntries = entries.filter(e => e.userId === userId);
  if (userEntries.length === 0) {
    return { rank: null, entry: null, totalEntries };
  }

  const bestEntry = userEntries[0];
  return {
    rank: bestEntry.rank || null,
    entry: bestEntry,
    totalEntries,
  };
}

export async function deleteLeaderboardEntry(
  ctx: StorageContext,
  id: number
): Promise<void> {
  await ctx.ensureInitialized();

  const index = ctx.data.leaderboardEntries.findIndex(e => e.id === id);
  if (index === -1) {
    throw new Error(`Leaderboard entry ${id} not found`);
  }

  ctx.data.leaderboardEntries.splice(index, 1);
  await ctx.forceSave();
}

export async function deleteLeaderboardEntries(
  ctx: StorageContext,
  filters?: { userId?: number; gameType?: GameType; period?: LeaderboardPeriod }
): Promise<void> {
  await ctx.ensureInitialized();

  let entries = [...ctx.data.leaderboardEntries];

  if (filters?.userId !== undefined) {
    entries = entries.filter(e => e.userId === filters.userId);
  }
  if (filters?.gameType) {
    entries = entries.filter(e => e.gameType === filters.gameType);
  }

  if (filters?.period) {
    const now = new Date();
    let startDate: Date;

    switch (filters.period) {
      case "daily":
        startDate = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        break;
      case "weekly": {
        const dayOfWeek = now.getDay();
        startDate = new Date(now);
        startDate.setDate(now.getDate() - dayOfWeek);
        startDate.setHours(0, 0, 0, 0);
        break;
      }
      case "monthly":
        startDate = new Date(now.getFullYear(), now.getMonth(), 1);
        break;
      case "all-time":
        // Delete all matching entries with no date filter
        ctx.data.leaderboardEntries = ctx.data.leaderboardEntries.filter(e => {
          if (filters.userId !== undefined && e.userId !== filters.userId) return true;
          if (filters.gameType && e.gameType !== filters.gameType) return true;
          return false;
        });
        await ctx.forceSave();
        return;
      default:
        await ctx.forceSave();
        return;
    }

    entries = entries.filter(entry => new Date(entry.submittedAt) >= startDate);
  }

  const entryIds = new Set(entries.map(e => e.id));
  ctx.data.leaderboardEntries = ctx.data.leaderboardEntries.filter(e => !entryIds.has(e.id));
  await ctx.forceSave();
}
