import { useLocation } from "wouter";
import { useCurrentGauntlet } from "@/hooks/use-daily-gauntlet";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Trophy, CheckCircle2, XCircle, Play, Loader2 } from "lucide-react";
import type { GameType, Difficulty } from "@shared/schema";
import "./DailyGauntlet.css";

const gameNames: Record<GameType, string> = {
  wordle: 'Wordle',
  crossword: 'Crossword',
  wordsearch: 'Word Search',
  sudoku: 'Sudoku',
  mathpuzzle: 'Math Puzzle',
  memorygame: 'Memory Game',
  minesweeper: 'Minesweeper',
};

const difficultyBadgeClass: Record<Difficulty, string> = {
  easy: 'daily-gauntlet__badge--easy',
  medium: 'daily-gauntlet__badge--medium',
  hard: 'daily-gauntlet__badge--hard',
  expert: 'daily-gauntlet__badge--expert',
};

export default function DailyGauntlet() {
  const [, navigate] = useLocation();
  const { data: gauntlet, isLoading } = useCurrentGauntlet();

  if (isLoading) {
    return (
      <div className="daily-gauntlet__loading">
        <Loader2 style={{ width: '2rem', height: '2rem', animation: 'spin 1s linear infinite', color: 'hsl(var(--primary))' }} />
      </div>
    );
  }

  if (!gauntlet) {
    return <div>Failed to load gauntlet</div>;
  }

  const handlePlayGame = (gameType: GameType, difficulty: Difficulty, order: number) => {
    navigate(`/games/${gameType}?mode=gauntlet&difficulty=${difficulty}&gauntletId=${gauntlet.id}&gameOrder=${order}`);
  };

  return (
    <div className="daily-gauntlet">
      <div className="daily-gauntlet__inner">
        {/* Header */}
        <div className="daily-gauntlet__header">
          <div>
            <h1 className="daily-gauntlet__heading">Daily Gauntlet</h1>
            <p className="daily-gauntlet__subheading">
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
            <Progress value={(gauntlet.gamesCompleted / gauntlet.games.length) * 100} className="daily-gauntlet__progress" />
          </CardContent>
        </Card>

        {/* Games List */}
        <div className="daily-gauntlet__games-section">
          <h2 className="daily-gauntlet__games-title">Games</h2>
          <div className="daily-gauntlet__games-grid">
            {gauntlet.games.map((game: { gameType: GameType; difficulty: Difficulty; order: number; completed: boolean; won?: boolean; attempts?: number }, index: number) => {
              const isPreviousCompleted = index === 0 || gauntlet.games[index - 1].completed;
              const canPlay = isPreviousCompleted && !game.completed && !gauntlet.completed;

              let cardClass = '';
              if (game.completed) {
                cardClass = game.won
                  ? 'daily-gauntlet__game-card--completed-won'
                  : 'daily-gauntlet__game-card--completed-lost';
              } else if (canPlay) {
                cardClass = 'daily-gauntlet__game-card--active';
              } else {
                cardClass = 'daily-gauntlet__game-card--locked';
              }

              return (
                <Card key={index} className={cardClass}>
                  <CardHeader>
                    <div className="daily-gauntlet__game-header">
                      <CardTitle className="daily-gauntlet__game-title">
                        Game {index + 1}
                        {game.completed && (
                          game.won ? (
                            <CheckCircle2 style={{ width: '1.25rem', height: '1.25rem', color: '#22c55e' }} />
                          ) : (
                            <XCircle style={{ width: '1.25rem', height: '1.25rem', color: '#ef4444' }} />
                          )
                        )}
                      </CardTitle>
                      <Badge className={difficultyBadgeClass[game.difficulty]}>
                        {game.difficulty}
                      </Badge>
                    </div>
                    <CardDescription>
                      {gameNames[game.gameType]}
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    {game.completed ? (
                      <div className="daily-gauntlet__game-result">
                        <p className="daily-gauntlet__game-result-text">
                          {game.won ? 'Completed' : 'Failed'} in {game.attempts} attempt{game.attempts !== 1 ? 's' : ''}
                        </p>
                      </div>
                    ) : canPlay ? (
                      <Button
                        onClick={() => handlePlayGame(game.gameType, game.difficulty, game.order)}
                        className="daily-gauntlet__play-btn"
                      >
                        <Play style={{ marginRight: '0.5rem', width: '1rem', height: '1rem' }} />
                        Play Game
                      </Button>
                    ) : (
                      <p className="daily-gauntlet__locked-text">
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
          <Card className="daily-gauntlet__completion">
            <CardContent className="daily-gauntlet__completion-content">
              <Trophy className="daily-gauntlet__trophy-icon" />
              <h3 className="daily-gauntlet__completion-title">Congratulations!</h3>
              <p className="daily-gauntlet__completion-text">
                You completed today's gauntlet!
              </p>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
