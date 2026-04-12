import { useLocation } from "wouter";
import { useCurrentGauntlet } from "@/hooks/use-daily-gauntlet";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Trophy, CheckCircle2, XCircle, Play, Loader2, ArrowLeft } from "lucide-react";
import type { GameType, Difficulty } from "@shared/schema";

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

export default function DailyGauntlet() {
  const [, navigate] = useLocation();
  const { data: gauntlet, isLoading } = useCurrentGauntlet();

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!gauntlet) {
    return <div>Failed to load gauntlet</div>;
  }

  const handlePlayGame = (gameType: GameType, difficulty: Difficulty, order: number) => {
    // Navigate to game page with gauntlet parameters
    navigate(`/games/${gameType}?mode=gauntlet&difficulty=${difficulty}&gauntletId=${gauntlet.id}&gameOrder=${order}`);
  };

  return (
    <div className="min-h-screen bg-background p-4 sm:p-8">
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold">Daily Gauntlet</h1>
            <p className="text-muted-foreground">
              Complete 4 games in sequence with increasing difficulty
            </p>
          </div>
          <Button variant="outline" onClick={() => navigate("/games")}>
            Back to Games
          </Button>
        </div>

        {/* Progress */}
        <Card>
          <CardHeader>
            <CardTitle>Progress</CardTitle>
            <CardDescription>
              {gauntlet.gamesCompleted} of {gauntlet.games.length} games completed
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Progress value={(gauntlet.gamesCompleted / gauntlet.games.length) * 100} className="h-2" />
          </CardContent>
        </Card>

        {/* Games List */}
        <div className="space-y-4">
          <h2 className="text-xl font-semibold">Games</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {gauntlet.games.map((game: { gameType: GameType; difficulty: Difficulty; order: number; completed: boolean; won?: boolean; attempts?: number }, index: number) => {
              const isPreviousCompleted = index === 0 || gauntlet.games[index - 1].completed;
              const canPlay = isPreviousCompleted && !game.completed && !gauntlet.completed;

              return (
                <Card
                  key={index}
                  className={`
                    ${game.completed ? 'border-green-500' : canPlay ? 'border-primary' : 'border-muted opacity-60'}
                    ${game.completed && game.won ? 'bg-green-50 dark:bg-green-950' : game.completed && !game.won ? 'bg-red-50 dark:bg-red-950' : ''}
                  `}
                >
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <CardTitle className="flex items-center gap-2">
                        Game {index + 1}
                        {game.completed && (
                          game.won ? (
                            <CheckCircle2 className="h-5 w-5 text-green-500" />
                          ) : (
                            <XCircle className="h-5 w-5 text-red-500" />
                          )
                        )}
                      </CardTitle>
                      <Badge className={difficultyColors[game.difficulty]}>
                        {game.difficulty}
                      </Badge>
                    </div>
                    <CardDescription>
                      {gameNames[game.gameType]}
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    {game.completed ? (
                      <div className="space-y-2">
                        <p className="text-sm">
                          {game.won ? 'Completed' : 'Failed'} in {game.attempts} attempt{game.attempts !== 1 ? 's' : ''}
                        </p>
                      </div>
                    ) : canPlay ? (
                      <Button
                        onClick={() => handlePlayGame(game.gameType, game.difficulty, game.order)}
                        className="w-full"
                      >
                        <Play className="mr-2 h-4 w-4" />
                        Play Game
                      </Button>
                    ) : (
                      <p className="text-sm text-muted-foreground">
                        Complete previous games first
                      </p>
                    )}
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </div>

        {/* Completion Message */}
        {gauntlet.completed && (
          <Card className="bg-gradient-to-br from-green-500/10 to-green-500/5 border-green-500/20">
            <CardContent className="pt-6 text-center">
              <Trophy className="h-12 w-12 mx-auto mb-4 text-green-500" />
              <h3 className="text-2xl font-bold mb-2">Congratulations!</h3>
              <p className="text-muted-foreground">
                You completed today's gauntlet!
              </p>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
