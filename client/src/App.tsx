import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { PreferencesProvider } from "@/contexts/PreferencesContext";
import { AuthProvider, useAuth } from "@/contexts/AuthContext";
import { FeaturePermissionsProvider } from "@/contexts/FeaturePermissionsContext";
import { ToolSettingsProvider } from "@/contexts/ToolSettingsContext";
import { SettingsPanel } from "@/components/SettingsPanel";
import { PageTransition } from "@/components/animations/PageTransition";
import Dashboard from "@/pages/Dashboard";
import LoginPage from "@/pages/LoginPage";
import ItemDetailPage from "@/pages/ItemDetailPage";
import AdminPage from "@/pages/AdminPage";
import ToolsLandingPage from "@/pages/ToolsLandingPage";
import BudgetPage from "@/pages/BudgetPage";
import TodoListPage from "@/pages/TodoListPage";
import CalendarPage from "@/pages/CalendarPage";
import GamesPage from "@/pages/GamesPage";
import GameStatsPage from "@/pages/GameStatsPage";
import LeaderboardPage from "@/pages/LeaderboardPage";
import DailyGauntlet from "@/components/games/DailyGauntlet";
import GameContainer from "@/components/games/GameContainer";
import WordlePage from "@/pages/WordlePage";
import CrosswordPage from "@/pages/CrosswordPage";
import SudokuPage from "@/pages/SudokuPage";
import WordSearchPage from "@/pages/WordSearchPage";
import MathPuzzlePage from "@/pages/MathPuzzlePage";
import MemoryGamePage from "@/pages/MemoryGamePage";
import MinesweeperPage from "@/pages/MinesweeperPage";
import LibraryPage from "@/pages/LibraryPage";
import NotFound from "@/pages/not-found";
import ThemePlaygroundPage from "@/pages/ThemePlaygroundPage";
import MagicAmberPlayground from "@/pages/MagicAmberPlayground";
import NotebookPlayground from "@/pages/NotebookPlayground";
import { Loader2 } from "lucide-react";
import { useRoute, useLocation } from "wouter";
import { ThemeInspector } from "@/components/ThemeInspector";
import { useState, useEffect } from "react";
import { useFeaturePermissions } from "@/contexts/FeaturePermissionsContext";

function ProtectedRoute({ component: Component }: { component: React.ComponentType }) {
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!user) {
    return <LoginPage />;
  }

  return <Component />;
}

function GameRoute() {
  const { user, isLoading } = useAuth();
  const [, params] = useRoute<{ gameType: string }>("/games/:gameType");
  const [, navigate] = useLocation();

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!user) {
    return <LoginPage />;
  }

  if (!params?.gameType) {
    return <GamesPage />;
  }

  const validGameTypes = ['wordle', 'crossword', 'wordsearch', 'sudoku', 'mathpuzzle', 'memorygame', 'minesweeper'];
  if (!validGameTypes.includes(params.gameType)) {
    return <GamesPage />;
  }

  const searchParams = new URLSearchParams(window.location.search);
  
  // Validate mode parameter
  const modeParam = searchParams.get('mode');
  const validModes = ['daily', 'practice', 'gauntlet'];
  const mode = (modeParam && validModes.includes(modeParam)) 
    ? (modeParam as 'daily' | 'practice' | 'gauntlet') 
    : 'daily';
  
  // Validate difficulty parameter
  const difficultyParam = searchParams.get('difficulty');
  const validDifficulties = ['easy', 'medium', 'hard', 'expert'];
  const difficulty = (difficultyParam && validDifficulties.includes(difficultyParam))
    ? (difficultyParam as 'easy' | 'medium' | 'hard' | 'expert')
    : 'medium';
  
  const puzzleDate = searchParams.get('puzzleDate') || undefined;
  const gauntletId = searchParams.get('gauntletId') ? Number(searchParams.get('gauntletId')) : undefined;
  const gameOrder = searchParams.get('gameOrder') ? Number(searchParams.get('gameOrder')) : undefined;

  return (
    <GameContainer
      gameType={params.gameType as any}
      mode={mode}
      difficulty={difficulty}
      puzzleDate={puzzleDate}
      gauntletId={gauntletId}
      gameOrder={gameOrder}
    />
  );
}

function HomeRoute() {
  const { user, isLoading } = useAuth();
  
  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }
  
  if (!user) {
    return <LoginPage />;
  }
  
  // All users get the tools landing page (tester features pushed to all users)
  // Dev account still has admin access via settings panel
  return <ToolsLandingPage />;
}

function AppContentInner() {
  const { user } = useAuth();
  const { hasPermission } = useFeaturePermissions();

  const canAccess = (feature: Parameters<typeof hasPermission>[0]) => !user || hasPermission(feature);
  const [themeInspectorEnabled, setThemeInspectorEnabled] = useState(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('theme-inspector-enabled') === 'true';
    }
    return false;
  });

  useEffect(() => {
    const handleToggle = (e: CustomEvent<boolean>) => {
      setThemeInspectorEnabled(e.detail);
    };

    window.addEventListener('theme-inspector-toggle', handleToggle as EventListener);
    return () => {
      window.removeEventListener('theme-inspector-toggle', handleToggle as EventListener);
    };
  }, []);

  return (
    <>
      <div className="relative min-h-screen">
        {user && (
          <div className="fixed top-4 right-4 z-50">
            <SettingsPanel />
          </div>
        )}
        {(user?.role === "admin" || user?.username === "dev") && hasPermission("feature:themeInspector") && (
          <ThemeInspector
            enabled={themeInspectorEnabled}
            onClose={() => {
              setThemeInspectorEnabled(false);
              localStorage.setItem('theme-inspector-enabled', 'false');
              window.dispatchEvent(new CustomEvent('theme-inspector-toggle', { detail: false }));
            }}
          />
        )}
        <PageTransition>
          <Switch>
          <Route path="/" component={HomeRoute} />
<<<<<<< HEAD
          <Route path="/inventory" component={() => hasPermission("tool:inventory") ? <ProtectedRoute component={Dashboard} /> : <NotFound />} />
          <Route path="/budget" component={() => hasPermission("tool:budget") ? <ProtectedRoute component={BudgetPage} /> : <NotFound />} />
          <Route path="/todo" component={() => hasPermission("tool:todo") ? <ProtectedRoute component={TodoListPage} /> : <NotFound />} />
          <Route path="/calendar" component={() => hasPermission("tool:calendar") ? <ProtectedRoute component={CalendarPage} /> : <NotFound />} />
          <Route path="/games/gauntlet" component={() => hasPermission("tool:wordle") ? <ProtectedRoute component={DailyGauntlet} /> : <NotFound />} />
          <Route path="/games/stats" component={() => hasPermission("tool:wordle") ? <ProtectedRoute component={GameStatsPage} /> : <NotFound />} />
          <Route path="/games/leaderboard" component={() => hasPermission("tool:wordle") ? <ProtectedRoute component={LeaderboardPage} /> : <NotFound />} />
          <Route path="/wordle" component={() => hasPermission("tool:wordle") ? <ProtectedRoute component={WordlePage} /> : <NotFound />} />
          <Route path="/crossword" component={() => hasPermission("tool:crossword") ? <ProtectedRoute component={CrosswordPage} /> : <NotFound />} />
          <Route path="/sudoku" component={() => hasPermission("tool:sudoku") ? <ProtectedRoute component={SudokuPage} /> : <NotFound />} />
          <Route path="/wordsearch" component={() => hasPermission("tool:wordsearch") ? <ProtectedRoute component={WordSearchPage} /> : <NotFound />} />
          <Route path="/mathpuzzle" component={() => hasPermission("tool:mathpuzzle") ? <ProtectedRoute component={MathPuzzlePage} /> : <NotFound />} />
          <Route path="/memorygame" component={() => hasPermission("tool:memorygame") ? <ProtectedRoute component={MemoryGamePage} /> : <NotFound />} />
          <Route path="/minesweeper" component={() => hasPermission("tool:minesweeper") ? <ProtectedRoute component={MinesweeperPage} /> : <NotFound />} />
          <Route path="/library" component={() => hasPermission("tool:library") ? <ProtectedRoute component={LibraryPage} /> : <NotFound />} />
=======
          <Route path="/inventory" component={() => canAccess("tool:inventory") ? <ProtectedRoute component={Dashboard} /> : <NotFound />} />
          <Route path="/budget" component={() => canAccess("tool:budget") ? <ProtectedRoute component={BudgetPage} /> : <NotFound />} />
          <Route path="/todo" component={() => canAccess("tool:todo") ? <ProtectedRoute component={TodoListPage} /> : <NotFound />} />
          <Route path="/calendar" component={() => canAccess("tool:calendar") ? <ProtectedRoute component={CalendarPage} /> : <NotFound />} />
          <Route path="/games/gauntlet" component={() => canAccess("tool:wordle") ? <ProtectedRoute component={DailyGauntlet} /> : <NotFound />} />
          <Route path="/games/stats" component={() => canAccess("tool:wordle") ? <ProtectedRoute component={GameStatsPage} /> : <NotFound />} />
          <Route path="/games/leaderboard" component={() => canAccess("tool:wordle") ? <ProtectedRoute component={LeaderboardPage} /> : <NotFound />} />
          <Route path="/wordle" component={() => canAccess("tool:wordle") ? <ProtectedRoute component={WordlePage} /> : <NotFound />} />
          <Route path="/crossword" component={() => canAccess("tool:crossword") ? <ProtectedRoute component={CrosswordPage} /> : <NotFound />} />
          <Route path="/sudoku" component={() => canAccess("tool:sudoku") ? <ProtectedRoute component={SudokuPage} /> : <NotFound />} />
          <Route path="/wordsearch" component={() => canAccess("tool:wordsearch") ? <ProtectedRoute component={WordSearchPage} /> : <NotFound />} />
          <Route path="/mathpuzzle" component={() => canAccess("tool:mathpuzzle") ? <ProtectedRoute component={MathPuzzlePage} /> : <NotFound />} />
          <Route path="/memorygame" component={() => canAccess("tool:memorygame") ? <ProtectedRoute component={MemoryGamePage} /> : <NotFound />} />
          <Route path="/minesweeper" component={() => canAccess("tool:minesweeper") ? <ProtectedRoute component={MinesweeperPage} /> : <NotFound />} />
>>>>>>> 70b74a4dd6e3c83bb186f70b116460c60c7b074f
          <Route path="/games/:gameType" component={GameRoute} />
          <Route path="/games" component={() => canAccess("tool:wordle") ? <ProtectedRoute component={GamesPage} /> : <NotFound />} />
          <Route path="/item/:id" component={() => <ProtectedRoute component={ItemDetailPage} />} />
          <Route path="/admin" component={() => <ProtectedRoute component={AdminPage} />} />
          {user && (user.role === 'tester' || user.role === 'admin') && (
            <>
              <Route path="/theme-playground" component={() => <ProtectedRoute component={ThemePlaygroundPage} />} />
              {import.meta.env.DEV && (
                <>
                  <Route path="/magic-amber-playground" component={() => <ProtectedRoute component={MagicAmberPlayground} />} />
                  <Route path="/notebook-playground" component={() => <ProtectedRoute component={NotebookPlayground} />} />
                </>
              )}
            </>
          )}
          <Route path="/login" component={LoginPage} />
          <Route component={NotFound} />
          </Switch>
        </PageTransition>
      </div>
      <Toaster />
    </>
  );
}

function AppContent() {
  const { user } = useAuth();

  return (
    <FeaturePermissionsProvider>
      <PreferencesProvider>
        <ToolSettingsProvider>
          <TooltipProvider>
            <AppContentInner />
          </TooltipProvider>
        </ToolSettingsProvider>
      </PreferencesProvider>
    </FeaturePermissionsProvider>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <AppContent />
      </AuthProvider>
    </QueryClientProvider>
  );
}

export default App;
