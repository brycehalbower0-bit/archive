import { useLocation } from "wouter";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";
import {
  MagicHeader,
  MagicPanel,
  MagicButton,
  MagicToolTile
} from "@/ui/magic-amber";
import {
  Boxes,
  Package,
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
import type { ReactNode } from "react";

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

export function MagicToolsLayout() {
  const [, navigate] = useLocation();
  const { toast } = useToast();
  const { user } = useAuth();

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

  return (
    <div className="min-h-screen p-6 sm:p-12">
      <div className="max-w-7xl mx-auto space-y-12">
        {/* Magic Header */}
        <MagicHeader
          icon={<Boxes className="h-12 w-12" />}
          title="Tools"
          subtitle={
            user?.role === "admin" || user?.username === "dev"
              ? "Development tools and user features"
              : "Available tools and features"
          }
        />

        {/* Quick Access Magic Panel */}
        <MagicPanel elevation={2}>
          <div className="space-y-6">
            <div className="flex items-center gap-3">
              <Package className="h-6 w-6 text-[var(--magic-accent)]" />
              <h2 className="text-2xl font-bold text-[var(--magic-text)]">Quick Access</h2>
            </div>
            <p className="text-base text-[var(--magic-text-muted)]">
              Jump directly to your most-used tools
            </p>
            <div className="flex flex-wrap gap-4">
              <MagicButton
                variant="outline"
                onClick={() => navigate("/inventory")}
                className="flex-1 min-w-[220px]"
              >
                <Boxes className="mr-2 h-4 w-4" />
                Inventory Manager
              </MagicButton>
              <MagicButton
                variant="outline"
                onClick={() => navigate("/budget")}
                className="flex-1 min-w-[220px]"
              >
                <Wallet className="mr-2 h-4 w-4" />
                Budget Manager
              </MagicButton>
            </div>
          </div>
        </MagicPanel>

        {/* Tool Tiles Grid */}
        <div className="space-y-8">
          <h2 className="text-3xl font-bold text-[var(--magic-text)]">Available Tools</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {tools.map((tool) => (
              <MagicToolTile
                key={tool.id}
                icon={tool.icon}
                title={tool.name}
                subtitle={tool.description}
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
