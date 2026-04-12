import { useLocation } from "wouter";
import { useAuth } from "@/contexts/AuthContext";
import { usePreferences } from "@/contexts/PreferencesContext";
import { useGameStats } from "@/hooks/use-game-stats";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ArrowLeft, Trophy, Flame, Target, TrendingUp, BarChart3, Loader2 } from "lucide-react";
import StatsDashboard from "@/components/games/StatsDashboard";
import "./GameStatsPage.css";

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
    <div className="game-stats-page">
      <div className="game-stats-inner">
        {/* Header */}
        <header className="game-stats-header">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => navigate("/games")}
            className="game-stats-back-btn"
          >
            <ArrowLeft className="icon-sm" />
          </Button>
          <div className="game-stats-title-group">
            <h1 className="game-stats-title">
              <BarChart3 className="game-stats-title-icon" />
              Game Statistics
            </h1>
            <p className="game-stats-subtitle">
              Detailed performance metrics and achievements
            </p>
          </div>
        </header>

        {/* Overall Stats Summary */}
        <div className="game-stats-summary-grid">
          <Card className="game-stats-card--blue">
            <CardHeader className="game-stats-card-header-row">
              <CardTitle className="game-stats-card-label">Total Games</CardTitle>
              <Target className="game-stats-icon--blue" />
            </CardHeader>
            <CardContent>
              <div className="game-stats-big-number">{statsLoading ? <Loader2 className="game-stats-spinner animate-spin" /> : totalGames}</div>
              <p className="game-stats-card-footnote">Games played across all modes</p>
            </CardContent>
          </Card>

          <Card className="game-stats-card--green">
            <CardHeader className="game-stats-card-header-row">
              <CardTitle className="game-stats-card-label">Games Won</CardTitle>
              <Trophy className="game-stats-icon--green" />
            </CardHeader>
            <CardContent>
              <div className="game-stats-big-number">{statsLoading ? <Loader2 className="game-stats-spinner animate-spin" /> : totalWins}</div>
              <p className="game-stats-card-footnote">
                {winRate}% win rate
              </p>
            </CardContent>
          </Card>

          <Card className="game-stats-card--orange">
            <CardHeader className="game-stats-card-header-row">
              <CardTitle className="game-stats-card-label">Current Streak</CardTitle>
              <Flame className="game-stats-icon--orange" />
            </CardHeader>
            <CardContent>
              <div className="game-stats-big-number--streak">
                {statsLoading ? <Loader2 className="game-stats-spinner animate-spin" /> : (
                  <>
                    <Flame className="game-stats-flame--orange" />
                    {currentStreak}
                  </>
                )}
              </div>
              <p className="game-stats-card-footnote">Consecutive wins</p>
            </CardContent>
          </Card>

          <Card className="game-stats-card--purple">
            <CardHeader className="game-stats-card-header-row">
              <CardTitle className="game-stats-card-label">Max Streak</CardTitle>
              <TrendingUp className="game-stats-icon--purple" />
            </CardHeader>
            <CardContent>
              <div className="game-stats-big-number--streak">
                {statsLoading ? <Loader2 className="game-stats-spinner animate-spin" /> : (
                  <>
                    <Flame className="game-stats-flame--purple" />
                    {maxStreak}
                  </>
                )}
              </div>
              <p className="game-stats-card-footnote">Best consecutive wins</p>
            </CardContent>
          </Card>
        </div>

        {/* Performance Metrics */}
        {!statsLoading && stats && stats.length > 0 && (
          <div className="game-stats-metrics-grid">
            <Card>
              <CardHeader>
                <CardTitle>Performance Overview</CardTitle>
                <CardDescription>Key metrics across all games</CardDescription>
              </CardHeader>
              <CardContent className="game-stats-metrics-list">
                <div className="game-stats-metric-row">
                  <span className="game-stats-metric-label">Average Win Rate</span>
                  <span className="game-stats-metric-value">{winRate}%</span>
                </div>
                <div className="game-stats-metric-row">
                  <span className="game-stats-metric-label">Average Attempts per Win</span>
                  <span className="game-stats-metric-value">{averageAttempts.toFixed(1)}</span>
                </div>
                {averageTime !== null && (
                  <div className="game-stats-metric-row">
                    <span className="game-stats-metric-label">Average Time per Win</span>
                    <span className="game-stats-metric-value">{formatTime(Math.round(averageTime))}</span>
                  </div>
                )}
                <div className="game-stats-metric-row">
                  <span className="game-stats-metric-label">Total Time Played</span>
                  <span className="game-stats-metric-value">{formatTime(totalTime)}</span>
                </div>
                <div className="game-stats-metric-row">
                  <span className="game-stats-metric-label">Total Losses</span>
                  <span className="game-stats-metric-value">{totalGames - totalWins}</span>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Game Distribution</CardTitle>
                <CardDescription>Games played by type</CardDescription>
              </CardHeader>
              <CardContent className="game-stats-distribution-list">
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
                    <div key={stat.gameType} className="game-stats-dist-item">
                      <div className="game-stats-dist-row">
                        <span className="game-stats-dist-name">{gameNames[stat.gameType] || stat.gameType}</span>
                        <span className="game-stats-dist-count">{stat.totalGames} ({percentage}%)</span>
                      </div>
                      <div className="game-stats-progress-track">
                        <div
                          className="game-stats-progress-bar"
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