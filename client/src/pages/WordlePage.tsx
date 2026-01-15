import { useState } from "react";
import { useLocation } from "wouter";
import { useAuth } from "@/contexts/AuthContext";
import { useGameStats } from "@/hooks/use-game-stats";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { ArrowLeft, Play, Trophy, Flame, Target } from "lucide-react";
import GameContainer from "@/components/games/GameContainer";
import type { GameType, Difficulty } from "@shared/schema";

export default function WordlePage() {
  const [, navigate] = useLocation();
  const { user } = useAuth();
  const { data: stats } = useGameStats();
  const [mode, setMode] = useState<'daily' | 'practice' | null>(null);
  const [difficulty, setDifficulty] = useState<Difficulty>('medium');

  const gameType: GameType = 'wordle';
  const gameStats = stats?.find(s => s.gameType === gameType);
  const gameName = 'Wordle';

  // If mode is set, show the game
  if (mode) {
    return (
      <GameContainer
        gameType={gameType}
        mode={mode}
        difficulty={difficulty}
      />
    );
  }

  return (
    <div className="min-h-screen bg-background p-4 sm:p-8">
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={() => navigate("/games")}>
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div>
            <h1 className="text-4xl font-bold">{gameName}</h1>
            <p className="text-muted-foreground">
              Guess the hidden word! Each guess reveals which letters are correct, in the wrong position, or not in the word.
            </p>
          </div>
        </div>

        {/* Stats */}
        {gameStats && (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">Games Played</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{gameStats.totalGames}</div>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-1">
                  <Flame className="h-4 w-4" />
                  Current Streak
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{gameStats.currentStreak}</div>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-1">
                  <Trophy className="h-4 w-4" />
                  Max Streak
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{gameStats.maxStreak}</div>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">Win Rate</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {gameStats.totalGames > 0 
                    ? Math.round((gameStats.gamesWon / gameStats.totalGames) * 100) 
                    : 0}%
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Play Options */}
        <div className="grid md:grid-cols-2 gap-6">
          {/* Daily Mode */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Target className="h-5 w-5" />
                Daily Puzzle
              </CardTitle>
              <CardDescription>
                Play today's unique puzzle. One puzzle per day!
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Button 
                className="w-full" 
                size="lg"
                onClick={() => setMode('daily')}
              >
                <Play className="h-4 w-4 mr-2" />
                Play Daily
              </Button>
            </CardContent>
          </Card>

          {/* Practice Mode */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Target className="h-5 w-5" />
                Practice Mode
              </CardTitle>
              <CardDescription>
                Practice with unlimited random puzzles. Choose your difficulty.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="practice-difficulty">Difficulty</Label>
                <Select
                  value={difficulty}
                  onValueChange={(value) => setDifficulty(value as Difficulty)}
                >
                  <SelectTrigger id="practice-difficulty">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="easy">Easy</SelectItem>
                    <SelectItem value="medium">Medium</SelectItem>
                    <SelectItem value="hard">Hard</SelectItem>
                    <SelectItem value="expert">Expert</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <Button 
                className="w-full" 
                size="lg"
                variant="outline"
                onClick={() => setMode('practice')}
              >
                <Play className="h-4 w-4 mr-2" />
                Start Practice
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
