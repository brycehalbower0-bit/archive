import { useState } from "react";
import { useLocation } from "wouter";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Trophy, Medal, Award, Loader2, ArrowLeft, Crown, Users, TrendingUp } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { api, buildUrl } from "@shared/routes";
import { apiRequest } from "@/lib/queryClient";
import type { GameType, Difficulty, GameMode, LeaderboardPeriod, LeaderboardEntry } from "@shared/schema";
import "./LeaderboardPage.css";

const gameNames: Record<GameType, string> = {
  wordle: 'Wordle',
  crossword: 'Crossword',
  wordsearch: 'Word Search',
  sudoku: 'Sudoku',
  mathpuzzle: 'Math Puzzle',
  memorygame: 'Memory Game',
  minesweeper: 'Minesweeper',
};

const difficultyColors: Record<Difficulty, string> = {
  easy: 'leaderboard-page__badge--easy',
  medium: 'leaderboard-page__badge--medium',
  hard: 'leaderboard-page__badge--hard',
  expert: 'leaderboard-page__badge--expert',
};

const periodNames: Record<LeaderboardPeriod, string> = {
  'daily': 'Today',
  'weekly': 'This Week',
  'monthly': 'This Month',
  'all-time': 'All Time',
};

function formatTime(seconds: number | null): string {
  if (seconds === null) return 'N/A';
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

import { useDocumentTitle } from "@/hooks/useDocumentTitle";

export default function LeaderboardPage() {
  useDocumentTitle("Leaderboard");
  const { user } = useAuth();
  const [, navigate] = useLocation();
  const [gameType, setGameType] = useState<GameType | undefined>(undefined);
  const [mode, setMode] = useState<GameMode | undefined>(undefined);
  const [difficulty, setDifficulty] = useState<Difficulty | undefined>(undefined);
  const [period, setPeriod] = useState<LeaderboardPeriod>('all-time');
  const [limit, setLimit] = useState(100);

  const { data, isLoading, error } = useQuery<{ entries: LeaderboardEntry[]; userRank: number | null; totalEntries: number }>({
    queryKey: ['/api/games/leaderboard', { gameType, mode, difficulty, period, limit }],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (gameType) params.append('gameType', gameType);
      if (mode) params.append('mode', mode);
      if (difficulty) params.append('difficulty', difficulty);
      if (period) params.append('period', period);
      if (limit) params.append('limit', limit.toString());

      const url = params.toString()
        ? `${api.games.leaderboard.list.path}?${params.toString()}`
        : api.games.leaderboard.list.path;

      const res = await fetch(url, { credentials: "include" });
      if (!res.ok) {
        throw new Error("Failed to fetch leaderboard");
      }
      return res.json();
    },
  });

  const { data: userRankData } = useQuery<{ rank: number | null; entry: LeaderboardEntry | null; totalEntries: number }>({
    queryKey: ['/api/games/leaderboard/rank', { gameType, mode, difficulty, period }],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (gameType) params.append('gameType', gameType);
      if (mode) params.append('mode', mode);
      if (difficulty) params.append('difficulty', difficulty);
      if (period) params.append('period', period);

      const url = params.toString()
        ? `${api.games.leaderboard.userRank.path}?${params.toString()}`
        : api.games.leaderboard.userRank.path;

      const res = await fetch(url, { credentials: "include" });
      if (!res.ok) {
        throw new Error("Failed to fetch user rank");
      }
      return res.json();
    },
    enabled: !!user,
  });

  if (isLoading) {
    return (
      <div className="leaderboard-page__loading">
        <Loader2 className="leaderboard-page__loading-spinner" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="leaderboard-page__error">
        <Card className="leaderboard-page__error-card">
          <CardContent className="leaderboard-page__error-content">
            <p className="leaderboard-page__error-text">Failed to load leaderboard</p>
            <Button onClick={() => navigate("/games")} variant="outline" className="leaderboard-page__error-btn">
              Back to Games
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  const entries = data?.entries || [];
  const userRank = data?.userRank || null;
  const totalEntries = data?.totalEntries || 0;

  const getRankIcon = (rank: number | undefined) => {
    if (!rank) return null;
    if (rank === 1) return <Crown className="leaderboard-page__rank-icon leaderboard-page__title-icon" />;
    if (rank === 2) return <Medal className="leaderboard-page__rank-icon leaderboard-page__rank-icon--silver" />;
    if (rank === 3) return <Medal className="leaderboard-page__rank-icon leaderboard-page__rank-icon--bronze" />;
    return null;
  };

  const getEntryClass = (entry: LeaderboardEntry, isCurrentUser: boolean) => {
    const rank = entry.rank ?? 0;
    if (isCurrentUser) return 'leaderboard-page__entry leaderboard-page__entry--current-user';
    if (rank === 1) return 'leaderboard-page__entry leaderboard-page__entry--rank-1';
    if (rank === 2) return 'leaderboard-page__entry leaderboard-page__entry--rank-2';
    if (rank === 3) return 'leaderboard-page__entry leaderboard-page__entry--rank-3';
    return 'leaderboard-page__entry leaderboard-page__entry--default';
  };

  return (
    <div className="leaderboard-page">
      <div className="leaderboard-page__inner">
        {/* Header */}
        <div className="leaderboard-page__header">
          <div className="leaderboard-page__title-block">
            <h1 className="leaderboard-page__title">
              <Trophy className="leaderboard-page__header-trophy leaderboard-page__title-icon" />
              Leaderboard
            </h1>
            <p className="leaderboard-page__subtitle">
              Compete with players worldwide and see how you rank!
            </p>
          </div>
          <Button variant="outline" onClick={() => navigate("/games")}>
            <ArrowLeft className="leaderboard-page__back-icon" />
            Back to Games
          </Button>
        </div>

        {/* Filters */}
        <Card>
          <CardHeader>
            <CardTitle>Filters</CardTitle>
            <CardDescription>
              Filter leaderboard by game type, mode, difficulty, and time period
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="leaderboard-page__filters-grid">
              <div className="leaderboard-page__filter-field">
                <label className="leaderboard-page__filter-label">Game Type</label>
                <Select value={gameType || 'all'} onValueChange={(value) => setGameType(value === 'all' ? undefined : value as GameType)}>
                  <SelectTrigger>
                    <SelectValue placeholder="All Games" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Games</SelectItem>
                    {Object.entries(gameNames).map(([type, name]) => (
                      <SelectItem key={type} value={type}>{name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="leaderboard-page__filter-field">
                <label className="leaderboard-page__filter-label">Mode</label>
                <Select value={mode || 'all'} onValueChange={(value) => setMode(value === 'all' ? undefined : value as GameMode)}>
                  <SelectTrigger>
                    <SelectValue placeholder="All Modes" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Modes</SelectItem>
                    <SelectItem value="daily">Daily</SelectItem>
                    <SelectItem value="practice">Practice</SelectItem>
                    <SelectItem value="gauntlet">Gauntlet</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="leaderboard-page__filter-field">
                <label className="leaderboard-page__filter-label">Difficulty</label>
                <Select value={difficulty || 'all'} onValueChange={(value) => setDifficulty(value === 'all' ? undefined : value as Difficulty)}>
                  <SelectTrigger>
                    <SelectValue placeholder="All Difficulties" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Difficulties</SelectItem>
                    <SelectItem value="easy">Easy</SelectItem>
                    <SelectItem value="medium">Medium</SelectItem>
                    <SelectItem value="hard">Hard</SelectItem>
                    <SelectItem value="expert">Expert</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="leaderboard-page__filter-field">
                <label className="leaderboard-page__filter-label">Period</label>
                <Select value={period} onValueChange={(value) => setPeriod(value as LeaderboardPeriod)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="daily">Today</SelectItem>
                    <SelectItem value="weekly">This Week</SelectItem>
                    <SelectItem value="monthly">This Month</SelectItem>
                    <SelectItem value="all-time">All Time</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* User Rank Card */}
        {userRankData && userRankData.rank !== null && (
          <Card className="leaderboard-page__user-rank-card">
            <CardContent className="leaderboard-page__user-rank-content">
              <div className="leaderboard-page__user-rank-inner">
                <div className="leaderboard-page__user-rank-left">
                  <div className="leaderboard-page__user-rank-icon">
                    <Trophy className="leaderboard-page__user-rank-trophy" />
                  </div>
                  <div>
                    <p className="leaderboard-page__user-rank-label">Your Rank</p>
                    <p className="leaderboard-page__user-rank-number">#{userRankData.rank}</p>
                    <p className="leaderboard-page__user-rank-total">
                      Out of {userRankData.totalEntries} entries
                    </p>
                  </div>
                </div>
                {userRankData.entry && (
                  <div className="leaderboard-page__user-rank-right">
                    <p className="leaderboard-page__user-rank-game">
                      {(gameNames[userRankData.entry.gameType] || userRankData.entry.gameType)} • {userRankData.entry.difficulty}
                    </p>
                    <p className="leaderboard-page__user-rank-score">
                      {userRankData.entry.attempts} attempts
                      {userRankData.entry.duration !== null && ` • ${formatTime(userRankData.entry.duration)}`}
                    </p>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Leaderboard Entries */}
        <Card>
          <CardHeader>
            <div className="leaderboard-page__rankings-header">
              <div className="leaderboard-page__rankings-title-block">
                <CardTitle className="leaderboard-page__rankings-card-title">
                  <Users className="leaderboard-page__rankings-icon" />
                  Rankings
                </CardTitle>
                <CardDescription>
                  {totalEntries} total entries • {periodNames[period]}
                </CardDescription>
              </div>
              <div className="leaderboard-page__rankings-controls">
                <Select value={limit.toString()} onValueChange={(value) => setLimit(Number(value))}>
                  <SelectTrigger className="leaderboard-page__limit-select">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="10">Top 10</SelectItem>
                    <SelectItem value="25">Top 25</SelectItem>
                    <SelectItem value="50">Top 50</SelectItem>
                    <SelectItem value="100">Top 100</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            {entries.length === 0 ? (
              <div className="leaderboard-page__empty">
                <Trophy className="leaderboard-page__empty-icon" />
                <p className="leaderboard-page__empty-title">No entries yet</p>
                <p className="leaderboard-page__empty-subtitle">
                  Be the first to complete a game and submit to the leaderboard!
                </p>
              </div>
            ) : (
              <div className="leaderboard-page__entries">
                {entries.map((entry: LeaderboardEntry, index: number) => {
                  const isCurrentUser = !!(user && entry.userId === user.id);
                  return (
                    <div
                      key={entry.id}
                      className={getEntryClass(entry, isCurrentUser)}
                    >
                      <div className="leaderboard-page__entry-row">
                        <div className="leaderboard-page__entry-left">
                          <div className="leaderboard-page__entry-rank">
                            {getRankIcon(entry.rank) || (
                              <span className="leaderboard-page__entry-rank-num">#{entry.rank || index + 1}</span>
                            )}
                          </div>
                          <div className="leaderboard-page__entry-info">
                            <div className="leaderboard-page__entry-username-row">
                              <p className="leaderboard-page__entry-username">
                                {entry.username}
                                {isCurrentUser && (
                                  <Badge variant="secondary" className="leaderboard-page__entry-you-badge">You</Badge>
                                )}
                              </p>
                            </div>
                            <div className="leaderboard-page__entry-meta">
                              <Badge className={difficultyColors[entry.difficulty] || 'leaderboard-page__badge--default'}>
                                {entry.difficulty}
                              </Badge>
                              <span className="leaderboard-page__entry-game">
                                {gameNames[entry.gameType] || entry.gameType} • {entry.mode}
                              </span>
                            </div>
                          </div>
                        </div>
                        <div className="leaderboard-page__entry-right">
                          <div className="leaderboard-page__entry-score-row">
                            <Award className="leaderboard-page__entry-score-icon" />
                            <span className="leaderboard-page__entry-score">Score: {entry.score.toLocaleString()}</span>
                          </div>
                          <div className="leaderboard-page__entry-stats">
                            <span>{entry.attempts} attempt{entry.attempts !== 1 ? 's' : ''}</span>
                            {entry.duration !== null && (
                              <span className="leaderboard-page__entry-duration">
                                <TrendingUp className="leaderboard-page__entry-trend-icon" />
                                {formatTime(entry.duration)}
                              </span>
                            )}
                          </div>
                          {entry.puzzleDate && (
                            <p className="leaderboard-page__entry-date">
                              {new Date(entry.puzzleDate).toLocaleDateString()}
                            </p>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
