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
import "./GamesPage.css";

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

// Gradient styles for each game (used inline since they reference dynamic color values)
const gameGradients: Record<string, string> = {
  'from-green-500 to-emerald-500': 'linear-gradient(to bottom right, #22c55e, #10b981)',
  'from-blue-500 to-cyan-500': 'linear-gradient(to bottom right, #3b82f6, #06b6d4)',
  'from-purple-500 to-pink-500': 'linear-gradient(to bottom right, #a855f7, #ec4899)',
  'from-orange-500 to-red-500': 'linear-gradient(to bottom right, #f97316, #ef4444)',
  'from-yellow-500 to-amber-500': 'linear-gradient(to bottom right, #eab308, #f59e0b)',
  'from-indigo-500 to-purple-500': 'linear-gradient(to bottom right, #6366f1, #a855f7)',
  'from-red-500 to-orange-500': 'linear-gradient(to bottom right, #ef4444, #f97316)',
};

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
    <div className="games-page texture-noise">
      <div className="games-page__inner">
        {/* Header */}
        <header className="games-page__header">
          <div className="games-page__header-left">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => navigate("/")}
              className="games-page__back-btn"
            >
              <ArrowLeft className="games-page__icon-md" />
            </Button>
            <div>
              <h1 className="games-page__title">
                Daily Games
              </h1>
              <p className="games-page__subtitle">
                Challenge yourself with daily puzzles and games
              </p>
            </div>
          </div>
          <Button
            variant="outline"
            onClick={() => navigate("/games/stats")}
            className="games-page__stats-btn"
          >
            <BarChart3 className="games-page__icon-sm" />
            View Full Stats
          </Button>
        </header>

        {/* Stats Overview */}
        <StaggerContainer className="games-page__stats-grid">
          <StaggerItem>
            <Card
              enableHover
              className="games-page__stat-card texture-paper"
              onClick={() => navigate("/games/stats")}
            >
              <CardHeader className="games-page__stat-card-header">
                <CardTitle className="games-page__stat-card-title">Total Games</CardTitle>
                <Play className="games-page__stat-icon icon-xs" />
              </CardHeader>
              <CardContent>
                <div className="games-page__stat-value">{statsLoading ? '...' : totalGames}</div>
              </CardContent>
            </Card>
          </StaggerItem>
          <StaggerItem>
            <Card
              enableHover
              className="games-page__stat-card texture-paper"
              onClick={() => navigate("/games/stats")}
            >
              <CardHeader className="games-page__stat-card-header">
                <CardTitle className="games-page__stat-card-title">Games Won</CardTitle>
                <Trophy className="games-page__stat-icon icon-xs" />
              </CardHeader>
              <CardContent>
                <div className="games-page__stat-value">{statsLoading ? '...' : totalWins}</div>
              </CardContent>
            </Card>
          </StaggerItem>
          <StaggerItem>
            <Card
              enableHover
              className="games-page__stat-card texture-paper"
              onClick={() => navigate("/games/stats")}
            >
              <CardHeader className="games-page__stat-card-header">
                <CardTitle className="games-page__stat-card-title">Max Streak</CardTitle>
                <Flame className="games-page__stat-icon icon-xs" />
              </CardHeader>
              <CardContent>
                <div className="games-page__stat-value">{statsLoading ? '...' : maxStreak}</div>
              </CardContent>
            </Card>
          </StaggerItem>
        </StaggerContainer>

        {/* Daily Gauntlet Card */}
        {!gauntletLoading && currentGauntlet && (
          <Card enableHover className="games-page__gauntlet-card texture-paper">
            <CardHeader>
              <CardTitle className="games-page__gauntlet-title">
                <Target className="games-page__primary-icon icon-sm" />
                Daily Gauntlet
              </CardTitle>
              <CardDescription>
                Complete 4 random games with increasing difficulty
              </CardDescription>
            </CardHeader>
            <CardContent>
              {currentGauntlet.completed ? (
                <div className="games-page__gauntlet-complete">
                  <Trophy className="games-page__gauntlet-trophy" />
                  <p className="games-page__gauntlet-msg">Congratulations! You completed today's gauntlet!</p>
                </div>
              ) : (
                <div className="games-page__gauntlet-progress">
                  <div className="games-page__gauntlet-progress-row">
                    <span className="games-page__gauntlet-label">Progress</span>
                    <span className="games-page__gauntlet-count">
                      {currentGauntlet.gamesCompleted} / 4 games completed
                    </span>
                  </div>
                  <div className="games-page__progress-track">
                    <div
                      className="games-page__progress-fill"
                      style={{ width: `${(currentGauntlet.gamesCompleted / 4) * 100}%` }}
                    />
                  </div>
                  <Button
                    onClick={() => navigate("/games/gauntlet")}
                    className="games-page__gauntlet-btn"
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
        <Tabs defaultValue="games" className="games-page__tabs">
          <TabsList>
            <TabsTrigger value="games">Games</TabsTrigger>
            <TabsTrigger value="stats">Statistics</TabsTrigger>
          </TabsList>

          <TabsContent value="games" className="games-page__games-section">
            {/* Game Selection Grid */}
            <div className="games-page__games-section">
              <h2 className="games-page__section-title">Available Games</h2>
              <StaggerContainer className="games-page__game-grid">
                {games.map((game) => {
                  const gameStats = stats?.find((s: any) => s.gameType === game.gameType);
                  const IconComponent = gameIconComponents[game.gameType];
                  return (
                    <StaggerItem key={game.gameType}>
                      <Card
                        enableHover
                        className={`games-page__game-card texture-paper ${
                          game.available
                            ? 'games-page__game-card--available'
                            : 'games-page__game-card--unavailable'
                        }`}
                        onClick={() => game.available && handlePlayGame(game.gameType, 'daily')}
                      >
                        <div
                          className="games-page__game-card-overlay"
                          style={{ background: gameGradients[game.color] }}
                        />
                        {!game.available && (
                          <div style={{ position: 'absolute', top: '0.5rem', right: '0.5rem', zIndex: 10 }}>
                            <Badge variant="secondary" className="games-page__coming-soon-badge">
                              Coming Soon
                            </Badge>
                          </div>
                        )}
                        <CardHeader>
                          <div
                            className={`games-page__game-icon-wrap ${!game.available ? 'games-page__game-icon-wrap--faded' : ''}`}
                            style={{ background: gameGradients[game.color] }}
                          >
                            {IconComponent && <IconComponent size={32} className="games-page__game-icon" />}
                          </div>
                        </CardHeader>
                        <CardContent>
                          <div className="games-page__game-info">
                            <div className="games-page__game-title-row">
                              <CardTitle className="games-page__game-name">{game.name}</CardTitle>
                              {game.available && gameStats && gameStats.currentStreak > 0 && (
                                <Badge variant="secondary" className="games-page__streak-badge">
                                  <Flame className="games-page__icon-xs" />
                                  {gameStats.currentStreak}
                                </Badge>
                              )}
                            </div>
                            <CardDescription className="games-page__game-desc">
                              {game.description}
                            </CardDescription>
                            {game.available ? (
                              <div className="games-page__game-actions">
                                <Button
                                  variant="default"
                                  size="sm"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handlePlayGame(game.gameType, 'daily');
                                  }}
                                >
                                  <Play className="games-page__btn-icon" />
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
                                      <Settings className="games-page__btn-icon" />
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
                                    <div className="games-page__dialog-body">
                                      <div className="games-page__dialog-field">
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
                                        className="games-page__dialog-play-btn"
                                      >
                                        <Play className="games-page__btn-icon" />
                                        Start Practice Game
                                      </Button>
                                    </div>
                                  </DialogContent>
                                </Dialog>
                              </div>
                            ) : (
                              <div className="games-page__coming-soon-btn">
                                <Button
                                  variant="outline"
                                  size="sm"
                                  disabled
                                  className="games-page__coming-soon-full-btn"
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
            <div className="games-page__stats-tab">
              <div className="games-page__stats-tab-header">
                <p className="games-page__stats-tab-desc">View detailed statistics for each game</p>
                <Button
                  variant="outline"
                  onClick={() => navigate("/games/stats")}
                  className="games-page__full-stats-btn"
                >
                  <BarChart3 className="games-page__icon-sm" />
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
