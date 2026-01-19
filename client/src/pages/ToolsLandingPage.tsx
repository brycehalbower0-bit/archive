import type { ReactNode } from "react";
import { useLocation } from "wouter";
import { useAuth } from "@/contexts/AuthContext";
import { usePreferences } from "@/contexts/PreferencesContext";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";
import { MagicToolsLayout } from "./components/MagicToolsLayout";
import { NotebookToolsLayout } from "./components/NotebookToolsLayout";
import { useQuery } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { api } from "@shared/routes";
import { 
  Package, 
  Boxes,
  Wallet,
  Calendar,
  CheckSquare,
  Type,
  Grid3x3,
  Search,
  Calculator,
  Brain,
  Bomb,
  Film,
  ExternalLink
} from "lucide-react";

interface Tool {
  id: string;
  name: string;
  description: string;
  icon: ReactNode;
  color: string;
  route: string;
  available: boolean;
}

const tools: Tool[] = [
  {
    id: "inventory",
    name: "Inventory Manager",
    description: "Manage your assets and track quantities",
    icon: <Package className="h-8 w-8" />,
    color: "from-blue-500 to-cyan-500",
    route: "/inventory",
    available: true,
  },
  {
    id: "budget",
    name: "Budget Manager",
    description: "Track spending with categories, sub-categories, and visual charts",
    icon: <Wallet className="h-8 w-8" />,
    color: "from-green-500 to-emerald-500",
    route: "/budget",
    available: true,
  },
  {
    id: "calendar",
    name: "Calendar",
    description: "Schedule events, manage appointments, and track important dates",
    icon: <Calendar className="h-8 w-8" />,
    color: "from-purple-500 to-pink-500",
    route: "/calendar",
    available: true,
  },
  {
    id: "todo",
    name: "To-Do List",
    description: "Organize tasks, set priorities, and track your progress",
    icon: <CheckSquare className="h-8 w-8" />,
    color: "from-orange-500 to-red-500",
    route: "/todo",
    available: true,
  },
  {
    id: "wordle",
    name: "Wordle",
    description: "Guess the hidden word in 6 tries",
    icon: <Type className="h-8 w-8" />,
    color: "from-green-500 to-emerald-500",
    route: "/wordle",
    available: true,
  },
  {
    id: "sudoku",
    name: "Sudoku",
    description: "Fill the 9x9 grid with numbers 1-9",
    icon: <Grid3x3 className="h-8 w-8" />,
    color: "from-orange-500 to-red-500",
    route: "/sudoku",
    available: true,
  },
  {
    id: "crossword",
    name: "Crossword",
    description: "Solve crossword puzzles with clues",
    icon: <Type className="h-8 w-8" />,
    color: "from-blue-500 to-cyan-500",
    route: "/crossword",
    available: true,
  },
  {
    id: "wordsearch",
    name: "Word Search",
    description: "Find hidden words in the grid",
    icon: <Search className="h-8 w-8" />,
    color: "from-purple-500 to-pink-500",
    route: "/wordsearch",
    available: true,
  },
  {
    id: "mathpuzzle",
    name: "Math Puzzle",
    description: "Solve mathematical equations",
    icon: <Calculator className="h-8 w-8" />,
    color: "from-yellow-500 to-amber-500",
    route: "/mathpuzzle",
    available: true,
  },
  {
    id: "memorygame",
    name: "Memory Game",
    description: "Remember and repeat the sequence",
    icon: <Brain className="h-8 w-8" />,
    color: "from-indigo-500 to-purple-500",
    route: "/memorygame",
    available: true,
  },
  {
    id: "minesweeper",
    name: "Minesweeper",
    description: "Reveal all cells without mines",
    icon: <Bomb className="h-8 w-8" />,
    color: "from-red-500 to-orange-500",
    route: "/minesweeper",
    available: true,
  },
];

interface Movie {
  id: number;
  userId: number;
  name: string;
  type: string;
  ranking: string | null;
  date: string | null;
  genre: string | null;
  comment: string | null;
  createdAt: string;
  updatedAt: string;
}

export default function ToolsLandingPage() {
  const [, navigate] = useLocation();
  const { toast } = useToast();
  const { user } = useAuth();
  const { uiStyle, notebookPreferences } = usePreferences();
  
  // Fetch movies for admin users
  const { data: movies = [], isLoading: moviesLoading } = useQuery<Movie[]>({
    queryKey: [api.movies.list.path],
    queryFn: async () => {
      const res = await apiRequest("GET", api.movies.list.path);
      return res.json();
    },
    enabled: user?.role === "admin",
  });

  const handleToolClick = (tool: Tool) => {
    if (tool.available) {
      navigate(tool.route);
    } else {
      toast({
        title: "Not Ready Yet",
        description: "This tool is not ready for testing yet. Please check back later.",
        variant: "default",
      });
    }
  };

  // Magic Amber UI Mode
  if (uiStyle === "magic-amber") {
    return <MagicToolsLayout />;
  }

  // Notebook UI Mode
  if (uiStyle === "notebook") {
    return <NotebookToolsLayout />;
  }

  // Default UI
  return (
    <div className="min-h-screen p-4 sm:p-8 font-sans bg-background text-foreground">
      <div className="max-w-7xl mx-auto space-y-8">
        {/* Header */}
        <header className="text-center space-y-4">
          <div className="flex items-center justify-center gap-3">
            <Boxes className="h-10 w-10 text-primary" />
            <h1 className="text-5xl font-display font-bold text-foreground tracking-tight">
              Tools
            </h1>
          </div>
          <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
            {user?.role === "admin" || user?.username === "dev" 
              ? "Development tools and user features" 
              : "Available tools and features"}
          </p>
        </header>

        {/* Quick Access Section */}
        <Card className="bg-gradient-to-br from-primary/5 to-primary/10 border-primary/20">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Package className="h-5 w-5 text-primary" />
              Quick Access
            </CardTitle>
            <CardDescription>
              Jump directly to your most-used tools
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-3">
              <Button
                variant="outline"
                onClick={() => navigate("/inventory")}
                className="flex-1 min-w-[200px]"
              >
                <Boxes className="mr-2 h-4 w-4" />
                Inventory Manager
              </Button>
              <Button
                variant="outline"
                onClick={() => navigate("/budget")}
                className="flex-1 min-w-[200px]"
              >
                <Wallet className="mr-2 h-4 w-4" />
                Budget Manager
              </Button>
              {(user?.role === "admin" || user?.username === "dev") && (
                <Button
                  variant="outline"
                  onClick={() => window.open("/funnies", "_blank")}
                  className="flex-1 min-w-[200px]"
                >
                  <Film className="mr-2 h-4 w-4" />
                  Funnie's Movie List
                  <ExternalLink className="ml-2 h-3 w-3" />
                </Button>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Available Tools Section */}
        <div className="space-y-4">
          <h2 className="text-2xl font-semibold text-foreground">Available Tools</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {tools.map((tool) => (
              <Card
                key={tool.id}
                className={cn(
                  "relative overflow-hidden border-2 transition-all duration-300 cursor-pointer",
                  tool.available 
                    ? "hover:border-primary/50 hover:shadow-xl hover:shadow-primary/20" 
                    : "opacity-60 cursor-not-allowed"
                )}
                onClick={() => handleToolClick(tool)}
              >
                {/* Gradient Background */}
                <div
                  className={`
                    absolute inset-0 bg-gradient-to-br ${tool.color} opacity-0 transition-opacity duration-300
                    ${tool.available ? "group-hover:opacity-10" : ""}
                  `}
                />
                
                <CardHeader>
                  <div
                    className={`
                      w-16 h-16 rounded-2xl bg-gradient-to-br ${tool.color} 
                      flex items-center justify-center text-white shadow-lg
                    `}
                  >
                    {tool.icon}
                  </div>
                </CardHeader>
                
                <CardContent>
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <CardTitle className="text-xl font-bold">{tool.name}</CardTitle>
                      {!tool.available && (
                        <span className="text-xs px-2 py-1 rounded-full bg-muted text-muted-foreground">
                          Coming Soon
                        </span>
                      )}
                    </div>
                    <CardDescription className="text-base">
                      {tool.description}
                    </CardDescription>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>

        {/* Movie List Section - Admin Only */}
        {user?.role === "admin" && (
          <div className="space-y-4">
            <h2 className="text-2xl font-semibold text-foreground flex items-center gap-2">
              <Film className="h-6 w-6" />
              Movie List
            </h2>
            {moviesLoading ? (
              <Card>
                <CardContent className="p-6">
                  <p className="text-muted-foreground">Loading movies...</p>
                </CardContent>
              </Card>
            ) : movies.length === 0 ? (
              <Card>
                <CardContent className="p-6">
                  <p className="text-muted-foreground">No movies found.</p>
                </CardContent>
              </Card>
            ) : (
              <Card>
                <CardContent className="p-0">
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead>
                        <tr className="border-b">
                          <th className="text-left p-4 font-semibold">Movie Title</th>
                          <th className="text-left p-4 font-semibold">Genre</th>
                          <th className="text-left p-4 font-semibold">Date Watched</th>
                          <th className="text-left p-4 font-semibold">Rating</th>
                          <th className="text-left p-4 font-semibold">Type</th>
                          <th className="text-left p-4 font-semibold">Comment</th>
                        </tr>
                      </thead>
                      <tbody>
                        {movies.map((movie) => (
                          <tr key={movie.id} className="border-b hover:bg-muted/50">
                            <td className="p-4">{movie.name}</td>
                            <td className="p-4">{movie.genre || "N/A"}</td>
                            <td className="p-4">{movie.date || "N/A"}</td>
                            <td className="p-4">{movie.ranking || "N/A"}</td>
                            <td className="p-4">{movie.type || "N/A"}</td>
                            <td className="p-4">{movie.comment || "No comment"}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </CardContent>
              </Card>
            )}
          </div>
        )}
      </div>
    </div>
  );
}