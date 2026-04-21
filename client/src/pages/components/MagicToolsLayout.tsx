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
  Keyboard,
  PenLine,
  Grid3x3,
  Search,
  Calculator,
  Brain,
  Bomb
} from "lucide-react";
import type { ReactNode } from "react";
import "./MagicToolsLayout.css";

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
    icon: <Package className="magic-tools-page__tile-icon" />,
    color: "from-blue-500 to-cyan-500",
    route: "/inventory",
    available: true,
  },
  {
    id: "budget",
    name: "Budget Manager",
    description: "Track spending with categories, sub-categories, and visual charts",
    icon: <Wallet className="magic-tools-page__tile-icon" />,
    color: "from-green-500 to-emerald-500",
    route: "/budget",
    available: true,
  },
  {
    id: "calendar",
    name: "Calendar",
    description: "Schedule events, manage appointments, and track important dates",
    icon: <Calendar className="magic-tools-page__tile-icon" />,
    color: "from-purple-500 to-pink-500",
    route: "/calendar",
    available: true,
  },
  {
    id: "todo",
    name: "To-Do List",
    description: "Organize tasks, set priorities, and track your progress",
    icon: <CheckSquare className="magic-tools-page__tile-icon" />,
    color: "from-orange-500 to-red-500",
    route: "/todo",
    available: true,
  },
  {
    id: "wordle",
    name: "Wordle",
    description: "Guess the hidden word in 6 tries",
    icon: <Keyboard className="magic-tools-page__tile-icon" />,
    color: "from-green-500 to-emerald-500",
    route: "/wordle",
    available: true,
  },
  {
    id: "sudoku",
    name: "Sudoku",
    description: "Fill the 9x9 grid with numbers 1-9",
    icon: <Grid3x3 className="magic-tools-page__tile-icon" />,
    color: "from-orange-500 to-red-500",
    route: "/sudoku",
    available: true,
  },
  {
    id: "crossword",
    name: "Crossword",
    description: "Solve crossword puzzles with clues",
    icon: <PenLine className="magic-tools-page__tile-icon" />,
    color: "from-blue-500 to-cyan-500",
    route: "/crossword",
    available: true,
  },
  {
    id: "wordsearch",
    name: "Word Search",
    description: "Find hidden words in the grid",
    icon: <Search className="magic-tools-page__tile-icon" />,
    color: "from-purple-500 to-pink-500",
    route: "/wordsearch",
    available: true,
  },
  {
    id: "mathpuzzle",
    name: "Math Puzzle",
    description: "Solve mathematical equations",
    icon: <Calculator className="magic-tools-page__tile-icon" />,
    color: "from-yellow-500 to-amber-500",
    route: "/mathpuzzle",
    available: true,
  },
  {
    id: "memorygame",
    name: "Memory Game",
    description: "Remember and repeat the sequence",
    icon: <Brain className="magic-tools-page__tile-icon" />,
    color: "from-indigo-500 to-purple-500",
    route: "/memorygame",
    available: true,
  },
  {
    id: "minesweeper",
    name: "Minesweeper",
    description: "Reveal all cells without mines",
    icon: <Bomb className="magic-tools-page__tile-icon" />,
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
    <div className="magic-tools-page">
      <div className="magic-tools-page__inner">
        {/* Magic Header */}
        <MagicHeader
          icon={<Boxes className="magic-tools-page__header-icon" />}
          title="Tools"
          subtitle={
            user?.role === "admin" || user?.username === "dev"
              ? "Development tools and user features"
              : "Available tools and features"
          }
        />

        {/* Quick Access Magic Panel */}
        <MagicPanel elevation={2}>
          <div className="magic-tools-page__quick-access-body">
            <div className="magic-tools-page__quick-access-header">
              <Package className="magic-tools-page__quick-access-icon" />
              <h2 className="magic-tools-page__quick-access-title">Quick Access</h2>
            </div>
            <p className="magic-tools-page__quick-access-desc">
              Jump directly to your most-used tools
            </p>
            <div className="magic-tools-page__quick-access-buttons">
              <MagicButton
                variant="outline"
                onClick={() => navigate("/inventory")}
                className="magic-tools-page__quick-btn"
              >
                <Boxes className="magic-tools-page__btn-icon" />
                Inventory Manager
              </MagicButton>
              <MagicButton
                variant="outline"
                onClick={() => navigate("/budget")}
                className="magic-tools-page__quick-btn"
              >
                <Wallet className="magic-tools-page__btn-icon" />
                Budget Manager
              </MagicButton>
            </div>
          </div>
        </MagicPanel>

        {/* Tool Tiles Grid */}
        <div className="magic-tools-page__available-section">
          <h2 className="magic-tools-page__available-title">Available Tools</h2>
          <div className="magic-tools-page__tools-grid">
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
