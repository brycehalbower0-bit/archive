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
  easy: 'bg-green-500',
  medium: 'bg-yellow-500',
  hard: 'bg-orange-500',
  expert: 'bg-red-500',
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
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Card className="w-full max-w-md">
          <CardContent className="pt-6 text-center">
            <p className="text-destructive">Failed to load leaderboard</p>
            <Button onClick={() => navigate("/games")} variant="outline" className="mt-4">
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
    if (rank === 1) return <Crown className="h-5 w-5 text-yellow-500" />;
    if (rank === 2) return <Medal className="h-5 w-5 text-muted-foreground" />;
    if (rank === 3) return <Medal className="h-5 w-5 text-orange-400" />;
    return null;
  };

  return (
    <div className="min-h-screen bg-background p-4 sm:p-8">
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold flex items-center gap-2">
              <Trophy className="h-8 w-8 text-yellow-500" />
              Leaderboard
            </h1>
            <p className="text-muted-foreground">
              Compete with players worldwide and see how you rank!
            </p>
          </div>
          <Button variant="outline" onClick={() => navigate("/games")}>
            <ArrowLeft className="h-4 w-4 mr-2" />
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
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div>
                <label className="text-sm font-medium mb-2 block">Game Type</label>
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
              <div>
                <label className="text-sm font-medium mb-2 block">Mode</label>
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
              <div>
                <label className="text-sm font-medium mb-2 block">Difficulty</label>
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
              <div>
                <label className="text-sm font-medium mb-2 block">Period</label>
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
          <Card className="border-primary bg-primary/5">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="p-3 rounded-full bg-primary/10">
                    <Trophy className="h-8 w-8 text-primary" />
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Your Rank</p>
                    <p className="text-3xl font-bold">#{userRankData.rank}</p>
                    <p className="text-sm text-muted-foreground">
                      Out of {userRankData.totalEntries} entries
                    </p>
                  </div>
                </div>
                {userRankData.entry && (
                  <div className="text-right space-y-1">
                    <p className="text-sm text-muted-foreground">
                      {(gameNames[userRankData.entry.gameType] || userRankData.entry.gameType)} • {userRankData.entry.difficulty}
                    </p>
                    <p className="text-sm font-medium">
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
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="flex items-center gap-2">
                  <Users className="h-5 w-5" />
                  Rankings
                </CardTitle>
                <CardDescription>
                  {totalEntries} total entries • {periodNames[period]}
                </CardDescription>
              </div>
              <div className="flex items-center gap-2">
                <Select value={limit.toString()} onValueChange={(value) => setLimit(Number(value))}>
                  <SelectTrigger className="w-32">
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
              <div className="text-center py-12">
                <Trophy className="h-12 w-12 mx-auto mb-4 text-muted-foreground opacity-50" />
                <p className="text-lg font-medium text-muted-foreground">No entries yet</p>
                <p className="text-sm text-muted-foreground mt-2">
                  Be the first to complete a game and submit to the leaderboard!
                </p>
              </div>
            ) : (
              <div className="space-y-2">
                {entries.map((entry: LeaderboardEntry, index: number) => {
                  const isCurrentUser = user && entry.userId === user.id;
                  return (
                    <div
                      key={entry.id}
                      className={`
                        p-4 rounded-lg border transition-colors
                        ${isCurrentUser ? 'bg-primary/10 border-primary' : 'bg-muted/30 border-border'}
                        ${(entry.rank ?? 0) === 1 ? 'bg-gradient-to-r from-yellow-500/10 to-yellow-500/5 border-yellow-500/30' : ''}
                        ${(entry.rank ?? 0) === 2 ? 'bg-gradient-to-r from-gray-400/10 to-gray-400/5 border-gray-400/30' : ''}
                        ${(entry.rank ?? 0) === 3 ? 'bg-gradient-to-r from-orange-400/10 to-orange-400/5 border-orange-400/30' : ''}
                      `}
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-4 flex-1">
                          <div className="flex items-center justify-center w-12 h-12 rounded-full bg-background border-2 border-border">
                            {getRankIcon(entry.rank) || (
                              <span className="text-lg font-bold">#{entry.rank || index + 1}</span>
                            )}
                          </div>
                          <div className="flex-1">
                            <div className="flex items-center gap-2">
                              <p className="font-semibold text-lg">
                                {entry.username}
                                {isCurrentUser && (
                                  <Badge variant="secondary" className="ml-2">You</Badge>
                                )}
                              </p>
                            </div>
                            <div className="flex items-center gap-2 mt-1">
                              <Badge className={difficultyColors[entry.difficulty] || 'bg-muted'}>
                                {entry.difficulty}
                              </Badge>
                              <span className="text-sm text-muted-foreground">
                                {gameNames[entry.gameType] || entry.gameType} • {entry.mode}
                              </span>
                            </div>
                          </div>
                        </div>
                        <div className="text-right space-y-1">
                          <div className="flex items-center gap-2 justify-end">
                            <Award className="h-4 w-4 text-muted-foreground" />
                            <span className="font-bold text-lg">Score: {entry.score.toLocaleString()}</span>
                          </div>
                          <div className="flex items-center gap-4 text-sm text-muted-foreground">
                            <span>{entry.attempts} attempt{entry.attempts !== 1 ? 's' : ''}</span>
                            {entry.duration !== null && (
                              <span className="flex items-center gap-1">
                                <TrendingUp className="h-3 w-3" />
                                {formatTime(entry.duration)}
                              </span>
                            )}
                          </div>
                          {entry.puzzleDate && (
                            <p className="text-xs text-muted-foreground">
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
