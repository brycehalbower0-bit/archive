import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { useAuth } from "@/contexts/AuthContext";
import { usePreferences } from "@/contexts/PreferencesContext";
import { useGameStats } from "@/hooks/use-game-stats";
import { useCurrentGauntlet } from "@/hooks/use-daily-gauntlet";
import { useQuery } from "@tanstack/react-query";
import { api, buildUrl } from "@shared/routes";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { ArrowLeft, Trophy, Flame, Target, Play, Settings, BarChart3, Crown } from "lucide-react";
import StatsDashboard from "@/components/games/StatsDashboard";
import { useToast } from "@/hooks/use-toast";
import type { GameType, Difficulty } from "@shared/schema";
import { StaggerContainer, StaggerItem } from "@/components/animations/StaggerContainer";
import { WordleIcon, CrosswordIcon, WordSearchIcon, SudokuIcon, MathPuzzleIcon, MemoryGameIcon, MinesweeperIcon } from "@/components/icons/GameIcons";

interface GameInfo {
  gameType: GameType;
  name: string;
  description: string;
  icon: string;
  color: string;
  available: boolean;
}

// Icon component mapping
const gameIconComponents: Record<GameType, React.ComponentType<{ size?: number; className?: string }>> = {
  wordle: WordleIcon,
  crossword: CrosswordIcon,
  wordsearch: WordSearchIcon,
  sudoku: SudokuIcon,
  mathpuzzle: MathPuzzleIcon,
  memorygame: MemoryGameIcon,
  minesweeper: MinesweeperIcon,
};

const games: GameInfo[] = [
  { gameType: 'wordle', name: 'Wordle', description: 'Guess the hidden word', icon: '📝', color: 'from-green-500 to-emerald-500', available: true },
  { gameType: 'crossword', name: 'Crossword', description: 'Fill in the crossword puzzle', icon: '🔤', color: 'from-blue-500 to-cyan-500', available: true },
  { gameType: 'wordsearch', name: 'Word Search', description: 'Find hidden words in the grid', icon: '🔍', color: 'from-purple-500 to-pink-500', available: true },
  { gameType: 'sudoku', name: 'Sudoku', description: 'Fill the 9x9 grid with numbers', icon: '🔢', color: 'from-orange-500 to-red-500', available: true },
  { gameType: 'mathpuzzle', name: 'Math Puzzle', description: 'Solve mathematical equations', icon: '➕', color: 'from-yellow-500 to-amber-500', available: true },
  { gameType: 'memorygame', name: 'Memory Game', description: 'Remember and repeat the sequence', icon: '🧠', color: 'from-indigo-500 to-purple-500', available: true },
  { gameType: 'minesweeper', name: 'Minesweeper', description: 'Reveal all cells without mines', icon: '💣', color: 'from-red-500 to-orange-500', available: true },
];

import { useDocumentTitle } from "@/hooks/useDocumentTitle";

export default function GamesPage() {
  useDocumentTitle("Games");
  const [, navigate] = useLocation();
  const { user } = useAuth();
  const { t } = usePreferences();
  const { toast } = useToast();
  const { data: stats, isLoading: statsLoading } = useGameStats();
  const { data: currentGauntlet, isLoading: gauntletLoading } = useCurrentGauntlet();
  const [practiceConfig, setPracticeConfig] = useState<Record<GameType, Difficulty>>({
    wordle: 'medium',
    crossword: 'medium',
    wordsearch: 'medium',
    sudoku: 'medium',
    mathpuzzle: 'medium',
    memorygame: 'medium',
    minesweeper: 'medium',
  });
  const [configDialogOpen, setConfigDialogOpen] = useState<GameType | null>(null);

  const gameNames: Record<GameType, string> = {
    wordle: 'Wordle',
    crossword: 'Crossword',
    wordsearch: 'Word Search',
    sudoku: 'Sudoku',
    mathpuzzle: 'Math Puzzle',
    memorygame: 'Memory Game',
    minesweeper: 'Minesweeper',
  };

  // Load practice configs from localStorage
  useEffect(() => {
    const saved = localStorage.getItem('practiceConfig');
    if (saved) {
      try {
        setPracticeConfig(JSON.parse(saved));
      } catch (e) {
        console.error('Failed to load practice config:', e);
      }
    }
  }, []);

  // Save practice config to localStorage
  const savePracticeConfig = (gameType: GameType, difficulty: Difficulty) => {
    const newConfig = { ...practiceConfig, [gameType]: difficulty };
    setPracticeConfig(newConfig);
    localStorage.setItem('practiceConfig', JSON.stringify(newConfig));
    toast({
      title: "Settings saved",
      description: `${gameNames[gameType]} practice difficulty set to ${difficulty}`,
    });
    setConfigDialogOpen(null);
  };

  const handlePlayGame = (gameType: GameType, mode: 'daily' | 'practice' = 'daily') => {
    const game = games.find(g => g.gameType === gameType);
    if (!game || !game.available) {
      toast({
        title: "Coming Soon",
        description: `${game?.name || gameType} is not available yet. Check back soon!`,
        variant: "default",
      });
      return;
    }
    
    if (mode === 'practice') {
      const difficulty = practiceConfig[gameType];
      navigate(`/games/${gameType}?mode=practice&difficulty=${difficulty}`);
    } else {
      navigate(`/games/${gameType}?mode=${mode}`);
    }
  };

  // Calculate overall stats
  const totalGames = stats?.reduce((sum: number, s: any) => sum + s.totalGames, 0) || 0;
  const totalWins = stats?.reduce((sum: number, s: any) => sum + s.gamesWon, 0) || 0;
  const maxStreak = stats?.reduce((max: number, s: any) => Math.max(max, s.maxStreak), 0) || 0;

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-slate-50 to-slate-100 dark:from-background dark:to-slate-900/50 p-4 sm:p-8 font-sans texture-noise">
      <div className="max-w-7xl mx-auto space-y-8">
        {/* Header */}
        <header className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => navigate("/")}
              className="h-9 w-9"
            >
              <ArrowLeft className="h-5 w-5" />
            </Button>
            <div>
              <h1 className="text-4xl font-display font-bold text-foreground tracking-tight">
                Daily Games
              </h1>
              <p className="text-muted-foreground mt-1 text-lg">
                Challenge yourself with daily puzzles and games
              </p>
            </div>
          </div>
          <Button
            variant="outline"
            onClick={() => navigate("/games/stats")}
            className="flex items-center gap-2"
          >
            <BarChart3 className="h-4 w-4" />
            View Full Stats
          </Button>
        </header>

        {/* Stats Overview */}
        <StaggerContainer className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <StaggerItem>
            <Card 
              enableHover
              className="cursor-pointer hover:border-primary/50 transition-colors texture-paper"
              onClick={() => navigate("/games/stats")}
            >
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Total Games</CardTitle>
                <Play className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{statsLoading ? '...' : totalGames}</div>
              </CardContent>
            </Card>
          </StaggerItem>
          <StaggerItem>
            <Card 
              enableHover
              className="cursor-pointer hover:border-primary/50 transition-colors texture-paper"
              onClick={() => navigate("/games/stats")}
            >
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Games Won</CardTitle>
                <Trophy className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{statsLoading ? '...' : totalWins}</div>
              </CardContent>
            </Card>
          </StaggerItem>
          <StaggerItem>
            <Card 
              enableHover
              className="cursor-pointer hover:border-primary/50 transition-colors texture-paper"
              onClick={() => navigate("/games/stats")}
            >
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Max Streak</CardTitle>
                <Flame className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{statsLoading ? '...' : maxStreak}</div>
              </CardContent>
            </Card>
          </StaggerItem>
        </StaggerContainer>

        {/* Daily Gauntlet Card */}
        {!gauntletLoading && currentGauntlet && (
          <Card enableHover className="bg-gradient-to-br from-primary/10 to-primary/5 border-primary/20 texture-paper">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Target className="h-5 w-5 text-primary" />
                Daily Gauntlet
              </CardTitle>
              <CardDescription>
                Complete 4 random games with increasing difficulty
              </CardDescription>
            </CardHeader>
            <CardContent>
              {currentGauntlet.completed ? (
                <div className="text-center py-8">
                  <Trophy className="h-12 w-12 mx-auto mb-4 text-primary" />
                  <p className="text-lg font-semibold">Congratulations! You completed today's gauntlet!</p>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-muted-foreground">Progress</span>
                    <span className="text-sm font-semibold">
                      {currentGauntlet.gamesCompleted} / 4 games completed
                    </span>
                  </div>
                  <div className="w-full bg-muted rounded-full h-2">
                    <div
                      className="bg-primary h-2 rounded-full transition-all"
                      style={{ width: `${(currentGauntlet.gamesCompleted / 4) * 100}%` }}
                    />
                  </div>
                  <Button
                    onClick={() => navigate("/games/gauntlet")}
                    className="w-full"
                    disabled={currentGauntlet.completed}
                  >
                    {currentGauntlet.gamesCompleted === 0 ? 'Start Gauntlet' : 'Continue Gauntlet'}
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {/* Tabs for Games and Stats */}
        <Tabs defaultValue="games" className="space-y-6">
          <TabsList>
            <TabsTrigger value="games">Games</TabsTrigger>
            <TabsTrigger value="stats">Statistics</TabsTrigger>
          </TabsList>

          <TabsContent value="games" className="space-y-6">
            {/* Game Selection Grid */}
            <div className="space-y-4">
              <h2 className="text-2xl font-semibold text-foreground">Available Games</h2>
              <StaggerContainer className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {games.map((game) => {
                  const gameStats = stats?.find((s: any) => s.gameType === game.gameType);
                  const IconComponent = gameIconComponents[game.gameType];
                  return (
                    <StaggerItem key={game.gameType}>
                      <Card
                        enableHover
                        className={`relative overflow-hidden border-2 transition-all duration-300 texture-paper ${
                          game.available 
                            ? 'cursor-pointer hover:border-primary/50 hover:shadow-xl' 
                            : 'opacity-75 cursor-not-allowed'
                        }`}
                        onClick={() => game.available && handlePlayGame(game.gameType, 'daily')}
                      >
                        <div className={`absolute inset-0 bg-gradient-to-br ${game.color} opacity-0 transition-opacity duration-300 group-hover:opacity-10`} />
                        {!game.available && (
                          <div className="absolute top-2 right-2 z-10">
                            <Badge variant="secondary" className="bg-amber-500 text-white">
                              Coming Soon
                            </Badge>
                          </div>
                        )}
                        <CardHeader>
                          <div className={`w-16 h-16 rounded-2xl bg-gradient-to-br ${game.color} flex items-center justify-center text-white shadow-lg mb-4 ${!game.available ? 'opacity-60' : ''}`}>
                            {IconComponent && <IconComponent size={32} className="text-white" />}
                          </div>
                        </CardHeader>
                      <CardContent>
                        <div className="space-y-2">
                          <div className="flex items-center justify-between">
                            <CardTitle className="text-xl font-bold">{game.name}</CardTitle>
                            {game.available && gameStats && gameStats.currentStreak > 0 && (
                              <Badge variant="secondary" className="flex items-center gap-1">
                                <Flame className="h-3 w-3" />
                                {gameStats.currentStreak}
                              </Badge>
                            )}
                          </div>
                          <CardDescription className="text-base">
                            {game.description}
                          </CardDescription>
                          {game.available ? (
                            <div className="flex gap-2 pt-2">
                              <Button
                                variant="default"
                                size="sm"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handlePlayGame(game.gameType, 'daily');
                                }}
                              >
                                <Play className="mr-2 h-4 w-4" />
                                Daily
                              </Button>
                              <Dialog open={configDialogOpen === game.gameType} onOpenChange={(open) => setConfigDialogOpen(open ? game.gameType : null)}>
                                <DialogTrigger asChild>
                                  <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      setConfigDialogOpen(game.gameType);
                                    }}
                                  >
                                    <Settings className="mr-2 h-4 w-4" />
                                    Practice
                                  </Button>
                                </DialogTrigger>
                                <DialogContent>
                                  <DialogHeader>
                                    <DialogTitle>Practice Mode Settings</DialogTitle>
                                    <DialogDescription>
                                      Configure difficulty for {game.name} practice mode
                                    </DialogDescription>
                                  </DialogHeader>
                                  <div className="space-y-4 py-4">
                                    <div className="space-y-2">
                                      <Label>Difficulty</Label>
                                      <Select
                                        value={practiceConfig[game.gameType]}
                                        onValueChange={(value) => savePracticeConfig(game.gameType, value as Difficulty)}
                                      >
                                        <SelectTrigger>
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
                                      onClick={() => handlePlayGame(game.gameType, 'practice')}
                                      className="w-full"
                                    >
                                      <Play className="mr-2 h-4 w-4" />
                                      Start Practice Game
                                    </Button>
                                  </div>
                                </DialogContent>
                              </Dialog>
                            </div>
                          ) : (
                            <div className="pt-2">
                              <Button
                                variant="outline"
                                size="sm"
                                disabled
                                className="w-full"
                              >
                                Coming Soon
                              </Button>
                            </div>
                          )}
                        </div>
                      </CardContent>
                    </Card>
                    </StaggerItem>
                  );
                })}
              </StaggerContainer>
            </div>
          </TabsContent>

          <TabsContent value="stats">
            <div className="space-y-4">
              <div className="flex justify-between items-center">
                <p className="text-muted-foreground">View detailed statistics for each game</p>
                <Button
                  variant="outline"
                  onClick={() => navigate("/games/stats")}
                  className="flex items-center gap-2"
                >
                  <BarChart3 className="h-4 w-4" />
                  Full Stats Page
                </Button>
              </div>
              <StatsDashboard stats={stats} isLoading={statsLoading} />
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
