import type { ReactNode } from "react";
import { useLocation } from "wouter";
import { useAuth } from "@/contexts/AuthContext";
import { usePreferences } from "@/contexts/PreferencesContext";
import { isLiquidGlassMode } from "@/lib/liquidglass/utils";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { GlassToolTile, GlassHeader, GlassPanel, GlassButton } from "@/ui/liquidglass";
import { 
  Package, 
  ArrowRight,
  Boxes,
  Wallet,
  Calendar,
  CheckSquare,
  Type,
  Grid3x3,
  Search,
  Calculator,
  Brain,
  Bomb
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

export default function ToolsLandingPage() {
  const [, navigate] = useLocation();
  const { toast } = useToast();
  const { user } = useAuth();
  const { uiStyle } = usePreferences();
  const isLG = isLiquidGlassMode(uiStyle);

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

  // Liquid Glass UI Mode
  if (isLG) {
    return (
      <div className="min-h-screen p-4 sm:p-8">
        <div className="max-w-7xl mx-auto space-y-12">
          {/* Glass Header */}
          <GlassHeader
            icon={<Boxes className="h-8 w-8" />}
            title="Tools"
            subtitle={user?.role === "admin" || user?.username === "dev" 
              ? "Development tools and user features" 
              : "Available tools and features"}
            gradient="bg-gradient-to-br from-primary to-primary/80"
          />
          
          {/* Quick Access Glass Panel */}
          <GlassPanel elevation={2}>
            <div className="space-y-4">
              <div className="flex items-center gap-2">
                <Package className="h-5 w-5 text-primary" />
                <h2 className="text-xl font-semibold">Quick Access</h2>
              </div>
              <p className="text-muted-foreground">
                Jump directly to your most-used tools
              </p>
              <div className="flex flex-wrap gap-3">
                <GlassButton
                  variant="outline"
                  onClick={() => navigate("/inventory")}
                  className="flex-1 min-w-[200px]"
                >
                  <Boxes className="mr-2 h-4 w-4" />
                  Inventory Manager
                </GlassButton>
                <GlassButton
                  variant="outline"
                  onClick={() => navigate("/budget")}
                  className="flex-1 min-w-[200px]"
                >
                  <Wallet className="mr-2 h-4 w-4" />
                  Budget Manager
                </GlassButton>
              </div>
            </div>
          </GlassPanel>
          
          {/* Tool Tiles Grid */}
          <div className="space-y-6">
            <h2 className="text-2xl font-semibold">Available Tools</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              {tools.map((tool) => (
                <GlassToolTile
                  key={tool.id}
                  icon={tool.icon}
                  title={tool.name}
                  subtitle={tool.description}
                  color={tool.color}
                  available={tool.available}
                  onOpen={() => handleToolClick(tool)}
                />
              ))}
            </div>
          </div>
        </div>
      </div>
    );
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
                className={`
                  relative overflow-hidden border-2 transition-all duration-300 cursor-pointer
                  ${tool.available 
                    ? "hover:border-primary/50 hover:shadow-xl hover:shadow-primary/20" 
                    : "opacity-60 cursor-not-allowed"
                  }
                `}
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
                    {tool.available && (
                      <Button
                        variant="ghost"
                        size="sm"
                        className="mt-4 group/btn"
                        onClick={(e) => {
                          e.stopPropagation();
                          navigate(tool.route);
                        }}
                      >
                        Open Tool
                        <ArrowRight className="ml-2 h-4 w-4 group-hover/btn:translate-x-1 transition-transform" />
                      </Button>
                    )}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}