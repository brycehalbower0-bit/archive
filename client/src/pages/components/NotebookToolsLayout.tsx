import type { ReactNode } from "react";
import { useLocation } from "wouter";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";
import { usePreferences } from "@/contexts/PreferencesContext";
import {
  NotebookPage,
  NotebookPanel,
  NotebookButton,
  NotebookToolEntry
} from "@/ui/notebook";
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
  Bomb
} from "lucide-react";

interface Tool {
  id: string;
  name: string;
  description: string;
  icon: ReactNode;
  route: string;
  available: boolean;
}

const tools: Tool[] = [
  {
    id: "inventory",
    name: "Inventory Manager",
    description: "Manage your assets and track quantities",
    icon: <Package className="h-8 w-8" />,
    route: "/inventory",
    available: true,
  },
  {
    id: "budget",
    name: "Budget Manager",
    description: "Track spending with categories, sub-categories, and visual charts",
    icon: <Wallet className="h-8 w-8" />,
    route: "/budget",
    available: true,
  },
  {
    id: "calendar",
    name: "Calendar",
    description: "Schedule events, manage appointments, and track important dates",
    icon: <Calendar className="h-8 w-8" />,
    route: "/calendar",
    available: true,
  },
  {
    id: "todo",
    name: "To-Do List",
    description: "Organize tasks, set priorities, and track your progress",
    icon: <CheckSquare className="h-8 w-8" />,
    route: "/todo",
    available: true,
  },
  {
    id: "wordle",
    name: "Wordle",
    description: "Guess the hidden word in 6 tries",
    icon: <Type className="h-8 w-8" />,
    route: "/wordle",
    available: true,
  },
  {
    id: "sudoku",
    name: "Sudoku",
    description: "Fill the 9x9 grid with numbers 1-9",
    icon: <Grid3x3 className="h-8 w-8" />,
    route: "/sudoku",
    available: true,
  },
  {
    id: "crossword",
    name: "Crossword",
    description: "Solve crossword puzzles with clues",
    icon: <Type className="h-8 w-8" />,
    route: "/crossword",
    available: true,
  },
  {
    id: "wordsearch",
    name: "Word Search",
    description: "Find hidden words in the grid",
    icon: <Search className="h-8 w-8" />,
    route: "/wordsearch",
    available: true,
  },
  {
    id: "mathpuzzle",
    name: "Math Puzzle",
    description: "Solve mathematical equations",
    icon: <Calculator className="h-8 w-8" />,
    route: "/mathpuzzle",
    available: true,
  },
  {
    id: "memorygame",
    name: "Memory Game",
    description: "Remember and repeat the sequence",
    icon: <Brain className="h-8 w-8" />,
    route: "/memorygame",
    available: true,
  },
  {
    id: "minesweeper",
    name: "Minesweeper",
    description: "Reveal all cells without mines",
    icon: <Bomb className="h-8 w-8" />,
    route: "/minesweeper",
    available: true,
  },
];

export function NotebookToolsLayout() {
  const [, navigate] = useLocation();
  const { toast } = useToast();
  const { user } = useAuth();
  const { notebookPreferences } = usePreferences();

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
    <NotebookPage>
      <div className="min-h-screen p-6 sm:p-12">
        <div className="max-w-7xl mx-auto space-y-12">
          {/* Header */}
          <NotebookPanel elevation={2}>
            <div className="flex items-center gap-4 mb-4">
              <Boxes className="h-12 w-12 text-[var(--nb-ink)]" />
              <div>
                <h1 className="text-4xl font-bold text-[var(--nb-ink)] mb-2">Tools</h1>
                <p className="text-lg text-[var(--nb-ink-muted)]">
                  {user?.role === "admin" || user?.username === "dev" 
                    ? "Development tools and user features" 
                    : "Available tools and features"}
                </p>
              </div>
            </div>
          </NotebookPanel>

          {/* Quick Access Section */}
          <NotebookPanel elevation={1}>
            <h2 className="text-2xl font-bold text-[var(--nb-ink)] mb-4">Quick Access</h2>
            <div className="flex flex-wrap gap-3">
              <NotebookButton
                variant="paper"
                onClick={() => navigate("/inventory")}
                className="flex-1 min-w-[200px]"
              >
                <Boxes className="mr-2 h-4 w-4" />
                Inventory Manager
              </NotebookButton>
              <NotebookButton
                variant="paper"
                onClick={() => navigate("/budget")}
                className="flex-1 min-w-[200px]"
              >
                <Wallet className="mr-2 h-4 w-4" />
                Budget Manager
              </NotebookButton>
            </div>
          </NotebookPanel>

          {/* Divider */}
          <div className="border-t border-[var(--nb-border)] my-8"></div>

          {/* Available Tools Section */}
          <div className="space-y-6">
            <h2 className="text-3xl font-bold text-[var(--nb-ink)]">Available Tools</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {tools.map((tool) => (
                <NotebookToolEntry
                  key={tool.id}
                  icon={tool.icon}
                  title={tool.name}
                  description={tool.description}
                  available={tool.available}
                  onOpen={() => handleToolClick(tool)}
                  stickyNote={notebookPreferences?.stickyNotes || false}
                />
              ))}
            </div>
          </div>
        </div>
      </div>
    </NotebookPage>
  );
}
