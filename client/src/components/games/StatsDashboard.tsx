import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Flame, Clock, Trophy } from "lucide-react";
import type { GameStats } from "@shared/schema";
import "./StatsDashboard.css";

interface StatsDashboardProps {
  stats: GameStats[] | undefined;
  isLoading: boolean;
}

export default function StatsDashboard({ stats, isLoading }: StatsDashboardProps) {
  if (isLoading) {
    return <div>Loading statistics...</div>;
  }

  if (!stats || stats.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Statistics</CardTitle>
          <CardDescription>No game statistics yet. Start playing to see your stats!</CardDescription>
        </CardHeader>
      </Card>
    );
  }

  const gameNames: Record<string, string> = {
    wordle: 'Wordle',
    crossword: 'Crossword',
    wordsearch: 'Word Search',
    sudoku: 'Sudoku',
    mathpuzzle: 'Math Puzzle',
    memorygame: 'Memory Game',
  };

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

  return (
    <div className="stats-dashboard">
      <h2 className="stats-dashboard__title">Game Statistics</h2>
      <div className="stats-dashboard__grid">
        {stats.map((stat) => (
          <Card key={stat.gameType}>
            <CardHeader>
              <CardTitle>
                <div className="stats-card__header-row">
                  <span>{gameNames[stat.gameType] || stat.gameType}</span>
                  {stat.currentStreak > 0 && (
                    <Badge variant="secondary" className="stats-card__streak-badge">
                      <Flame style={{ width: '0.75rem', height: '0.75rem' }} />
                      {stat.currentStreak}
                    </Badge>
                  )}
                </div>
              </CardTitle>
            </CardHeader>
            <CardContent className="stats-card__content">
              <div className="stats-card__numbers">
                <div>
                  <p className="stats-card__stat-label">Games Played</p>
                  <p className="stats-card__stat-value">{stat.totalGames}</p>
                </div>
                <div>
                  <p className="stats-card__stat-label">Games Won</p>
                  <p className="stats-card__stat-value">{stat.gamesWon}</p>
                </div>
                <div>
                  <p className="stats-card__stat-label">Win Rate</p>
                  <p className="stats-card__stat-value">
                    {stat.totalGames > 0 ? Math.round((stat.gamesWon / stat.totalGames) * 100) : 0}%
                  </p>
                </div>
                <div>
                  <p className="stats-card__stat-label">Max Streak</p>
                  <p className="stats-card__stat-value--flex">
                    <Flame className="stats-card__flame-icon" style={{ width: '1rem', height: '1rem' }} />
                    {stat.maxStreak}
                  </p>
                </div>
              </div>

              {stat.totalGames > 0 && (
                <>
                  <div>
                    <p className="stats-card__avg-label">Average Attempts (Wins)</p>
                    <p className="stats-card__avg-value">{stat.averageAttempts.toFixed(1)}</p>
                  </div>
                  {stat.averageTime !== null && (
                    <div>
                      <p className="stats-card__time-label">
                        <Clock style={{ width: '0.75rem', height: '0.75rem' }} />
                        Average Time (Wins)
                      </p>
                      <p className="stats-card__time-value">
                        {formatTime(Math.round(stat.averageTime))}
                      </p>
                    </div>
                  )}
                  {stat.bestTime !== null && (
                    <div>
                      <p className="stats-card__time-label">
                        <Trophy style={{ width: '0.75rem', height: '0.75rem' }} />
                        Best Time
                      </p>
                      <p className="stats-card__time-value">
                        {formatTime(stat.bestTime)}
                      </p>
                    </div>
                  )}
                </>
              )}

              {/* Difficulty Breakdown */}
              <div className="stats-card__difficulty">
                <p className="stats-card__difficulty-title">Difficulty Stats</p>
                <div className="stats-card__difficulty-list">
                  {Object.entries(stat.difficultyStats).map(([difficulty, diffStat]) => {
                    if (diffStat.gamesPlayed === 0) return null;
                    return (
                      <div key={difficulty} className="stats-card__difficulty-row">
                        <span className="stats-card__difficulty-name">{difficulty}:</span>
                        <span>
                          {diffStat.gamesWon}/{diffStat.gamesPlayed} wins
                          {diffStat.gamesWon > 0 && ` (${diffStat.averageAttempts.toFixed(1)} avg`}
                          {diffStat.gamesWon > 0 && diffStat.averageTime !== null && `, ${formatTime(Math.round(diffStat.averageTime))} avg`}
                          {diffStat.gamesWon > 0 && `)`}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
