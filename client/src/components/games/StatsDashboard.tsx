import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Trophy, Flame, Target, TrendingUp, Clock } from "lucide-react";
import type { GameStats } from "@shared/schema";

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
    <div className="space-y-6">
      <h2 className="text-2xl font-semibold">Game Statistics</h2>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {stats.map((stat) => (
          <Card key={stat.gameType}>
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                <span>{gameNames[stat.gameType] || stat.gameType}</span>
                {stat.currentStreak > 0 && (
                  <Badge variant="secondary" className="flex items-center gap-1">
                    <Flame className="h-3 w-3" />
                    {stat.currentStreak}
                  </Badge>
                )}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-sm text-muted-foreground">Games Played</p>
                  <p className="text-2xl font-bold">{stat.totalGames}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Games Won</p>
                  <p className="text-2xl font-bold">{stat.gamesWon}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Win Rate</p>
                  <p className="text-2xl font-bold">
                    {stat.totalGames > 0 ? Math.round((stat.gamesWon / stat.totalGames) * 100) : 0}%
                  </p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Max Streak</p>
                  <p className="text-2xl font-bold flex items-center gap-1">
                    <Flame className="h-4 w-4 text-orange-500" />
                    {stat.maxStreak}
                  </p>
                </div>
              </div>
              
              {stat.totalGames > 0 && (
                <>
                  <div>
                    <p className="text-sm text-muted-foreground mb-2">Average Attempts (Wins)</p>
                    <p className="text-lg font-semibold">{stat.averageAttempts.toFixed(1)}</p>
                  </div>
                  {stat.averageTime !== null && (
                    <div>
                      <p className="text-sm text-muted-foreground mb-2 flex items-center gap-1">
                        <Clock className="h-3 w-3" />
                        Average Time (Wins)
                      </p>
                      <p className="text-lg font-semibold">
                        {formatTime(Math.round(stat.averageTime))}
                      </p>
                    </div>
                  )}
                  {stat.bestTime !== null && (
                    <div>
                      <p className="text-sm text-muted-foreground mb-2 flex items-center gap-1">
                        <Trophy className="h-3 w-3" />
                        Best Time
                      </p>
                      <p className="text-lg font-semibold">
                        {formatTime(stat.bestTime)}
                      </p>
                    </div>
                  )}
                </>
              )}

              {/* Difficulty Breakdown */}
              <div className="pt-4 border-t">
                <p className="text-sm font-semibold mb-2">Difficulty Stats</p>
                <div className="space-y-1 text-xs">
                  {Object.entries(stat.difficultyStats).map(([difficulty, diffStat]) => {
                    if (diffStat.gamesPlayed === 0) return null;
                    return (
                      <div key={difficulty} className="flex justify-between">
                        <span className="capitalize">{difficulty}:</span>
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
