import { useLocation } from "wouter";
import { useAuth } from "@/contexts/AuthContext";
import { usePreferences } from "@/contexts/PreferencesContext";
import { useGameStats } from "@/hooks/use-game-stats";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ArrowLeft, Trophy, Flame, Target, TrendingUp, BarChart3, Loader2 } from "lucide-react";
import StatsDashboard from "@/components/games/StatsDashboard";

export default function GameStatsPage() {
  const [, navigate] = useLocation();
  const { user } = useAuth();
  const { t } = usePreferences();
  const { data: stats, isLoading: statsLoading } = useGameStats();

  // Calculate overall stats
  const totalGames = stats?.reduce((sum: number, s: any) => sum + s.totalGames, 0) || 0;
  const totalWins = stats?.reduce((sum: number, s: any) => sum + s.gamesWon, 0) || 0;
  const maxStreak = stats?.reduce((max: number, s: any) => Math.max(max, s.maxStreak), 0) || 0;
  const currentStreak = stats?.reduce((max: number, s: any) => Math.max(max, s.currentStreak), 0) || 0;
  const winRate = totalGames > 0 ? Math.round((totalWins / totalGames) * 100) : 0;
  const averageAttempts = stats?.length 
    ? stats.reduce((sum: number, s: any) => sum + (s.averageAttempts || 0), 0) / stats.length 
    : 0;
  const totalTime = stats?.reduce((sum: number, s: any) => sum + (s.totalTime || 0), 0) || 0;
  const averageTime = stats?.filter((s: any) => s.averageTime !== null).length > 0
    ? stats
        .filter((s: any) => s.averageTime !== null)
        .reduce((sum: number, s: any) => sum + (s.averageTime || 0), 0) / stats.filter((s: any) => s.averageTime !== null).length
    : null;
  
  const formatTime = (seconds: number): string => {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;
    if (hours > 0) {
      return `${hours}h ${minutes}m ${secs}s`;
    }
    if (minutes > 0) {
      return `${minutes}m ${secs}s`;
    }
    return `${secs}s`;
  };

  if (!user) {
    return null;
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-slate-50 to-slate-100 dark:from-background dark:to-slate-900/50 p-4 sm:p-8 font-sans">
      <div className="max-w-7xl mx-auto space-y-8">
        {/* Header */}
        <header className="flex items-center gap-4">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => navigate("/games")}
            className="h-9 w-9"
          >
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div className="flex-1">
            <h1 className="text-4xl font-display font-bold text-foreground tracking-tight flex items-center gap-3">
              <BarChart3 className="h-8 w-8 text-primary" />
              Game Statistics
            </h1>
            <p className="text-muted-foreground mt-1 text-lg">
              Detailed performance metrics and achievements
            </p>
          </div>
        </header>

        {/* Overall Stats Summary */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <Card className="bg-gradient-to-br from-blue-500/10 to-blue-600/5 border-blue-500/20">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Games</CardTitle>
              <Target className="h-4 w-4 text-blue-500" />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold">{statsLoading ? <Loader2 className="h-6 w-6 animate-spin" /> : totalGames}</div>
              <p className="text-xs text-muted-foreground mt-1">Games played across all modes</p>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-green-500/10 to-green-600/5 border-green-500/20">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Games Won</CardTitle>
              <Trophy className="h-4 w-4 text-green-500" />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold">{statsLoading ? <Loader2 className="h-6 w-6 animate-spin" /> : totalWins}</div>
              <p className="text-xs text-muted-foreground mt-1">
                {winRate}% win rate
              </p>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-orange-500/10 to-orange-600/5 border-orange-500/20">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Current Streak</CardTitle>
              <Flame className="h-4 w-4 text-orange-500" />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold flex items-center gap-2">
                {statsLoading ? <Loader2 className="h-6 w-6 animate-spin" /> : (
                  <>
                    <Flame className="h-6 w-6 text-orange-500" />
                    {currentStreak}
                  </>
                )}
              </div>
              <p className="text-xs text-muted-foreground mt-1">Consecutive wins</p>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-purple-500/10 to-purple-600/5 border-purple-500/20">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Max Streak</CardTitle>
              <TrendingUp className="h-4 w-4 text-purple-500" />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold flex items-center gap-2">
                {statsLoading ? <Loader2 className="h-6 w-6 animate-spin" /> : (
                  <>
                    <Flame className="h-6 w-6 text-purple-500" />
                    {maxStreak}
                  </>
                )}
              </div>
              <p className="text-xs text-muted-foreground mt-1">Best consecutive wins</p>
            </CardContent>
          </Card>
        </div>

        {/* Performance Metrics */}
        {!statsLoading && stats && stats.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle>Performance Overview</CardTitle>
                <CardDescription>Key metrics across all games</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex justify-between items-center">
                  <span className="text-sm text-muted-foreground">Average Win Rate</span>
                  <span className="text-lg font-semibold">{winRate}%</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm text-muted-foreground">Average Attempts per Win</span>
                  <span className="text-lg font-semibold">{averageAttempts.toFixed(1)}</span>
                </div>
                {averageTime !== null && (
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-muted-foreground">Average Time per Win</span>
                    <span className="text-lg font-semibold">{formatTime(Math.round(averageTime))}</span>
                  </div>
                )}
                <div className="flex justify-between items-center">
                  <span className="text-sm text-muted-foreground">Total Time Played</span>
                  <span className="text-lg font-semibold">{formatTime(totalTime)}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm text-muted-foreground">Total Losses</span>
                  <span className="text-lg font-semibold">{totalGames - totalWins}</span>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Game Distribution</CardTitle>
                <CardDescription>Games played by type</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                {stats.map((stat: any) => {
                  const gameNames: Record<string, string> = {
                    wordle: 'Wordle',
                    crossword: 'Crossword',
                    wordsearch: 'Word Search',
                    sudoku: 'Sudoku',
                    mathpuzzle: 'Math Puzzle',
                    memorygame: 'Memory Game',
                  };
                  const percentage = totalGames > 0 ? Math.round((stat.totalGames / totalGames) * 100) : 0;
                  return (
                    <div key={stat.gameType} className="space-y-1">
                      <div className="flex justify-between text-sm">
                        <span>{gameNames[stat.gameType] || stat.gameType}</span>
                        <span className="font-semibold">{stat.totalGames} ({percentage}%)</span>
                      </div>
                      <div className="w-full bg-muted rounded-full h-2">
                        <div
                          className="bg-primary h-2 rounded-full transition-all"
                          style={{ width: `${percentage}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </CardContent>
            </Card>
          </div>
        )}

        {/* Detailed Stats by Game */}
        <StatsDashboard stats={stats} isLoading={statsLoading} />
      </div>
    </div>
  );
}