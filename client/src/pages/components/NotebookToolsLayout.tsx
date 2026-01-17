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
import { NotebookDoodle } from "@/ui/notebook/NotebookDoodle";
import { NotebookAnnotation } from "@/ui/notebook/NotebookAnnotation";
import { NotebookTapeStrip } from "@/ui/notebook/NotebookTapeStrip";
import { NotebookStamp } from "@/ui/notebook/NotebookStamp";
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
      <div className="min-h-screen p-6 sm:p-12 relative">
        {/* Background decorative doodles */}
        <div className="absolute inset-0 pointer-events-none overflow-hidden z-0">
          <NotebookDoodle type="star" size="lg" rotation={15} opacity={0.08} className="absolute top-20 left-10" />
          <NotebookDoodle type="heart" size="md" rotation={-20} opacity={0.06} className="absolute top-40 right-20" />
          <NotebookDoodle type="circle" size="sm" rotation={45} opacity={0.05} className="absolute bottom-32 left-32" />
          <NotebookDoodle type="star" size="sm" rotation={-30} opacity={0.07} className="absolute top-60 left-1/4" />
          <NotebookDoodle type="arrow" size="md" rotation={60} opacity={0.05} className="absolute bottom-20 right-1/4" />
        </div>
        
        <div className="max-w-7xl mx-auto space-y-12 relative z-10">
          {/* Header with decorative elements */}
          <NotebookPanel elevation={2} className="nb-photo-corner relative">
            {/* Tape strips on header */}
            <NotebookTapeStrip position="top-left" size="md" rotation={-12} />
            <NotebookTapeStrip position="top-right" size="sm" rotation={8} peeled />
            
            {/* Stamp on header */}
            <div className="absolute top-4 right-4 z-10">
              <NotebookStamp text="TOOLS" variant="featured" rotation={-3} />
            </div>
            
            <div className="flex items-center gap-4 mb-4 relative z-1">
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
            
            {/* Decorative doodle on header */}
            <div className="absolute bottom-4 right-8 z-5">
              <NotebookDoodle type="checkmark" size="sm" rotation={-15} opacity={0.3} />
            </div>
          </NotebookPanel>

          {/* Quick Access Section */}
          <NotebookPanel elevation={1} className="relative">
            {/* Tape strip on quick access panel */}
            <NotebookTapeStrip position="bottom-right" size="sm" rotation={10} />
            
            {/* Margin annotation */}
            <NotebookAnnotation 
              text="My favorites →" 
              position="left" 
              rotation={-5}
              color="hsl(48, 90%, 60%)"
            />
            
            <h2 className="text-2xl font-bold text-[var(--nb-ink)] mb-4">Quick Access</h2>
            <div className="flex flex-wrap gap-3">
              <NotebookButton
                variant="paper"
                onClick={() => navigate("/inventory")}
                className="flex-1 min-w-[200px] relative"
              >
                <Boxes className="mr-2 h-4 w-4" />
                Inventory Manager
                {/* Small doodle on button */}
                <div className="absolute -top-1 -right-1">
                  <NotebookDoodle type="star" size="sm" rotation={20} opacity={0.6} />
                </div>
              </NotebookButton>
              <NotebookButton
                variant="paper"
                onClick={() => navigate("/budget")}
                className="flex-1 min-w-[200px] relative"
              >
                <Wallet className="mr-2 h-4 w-4" />
                Budget Manager
                {/* Small doodle on button */}
                <div className="absolute -top-1 -right-1">
                  <NotebookDoodle type="heart" size="sm" rotation={-15} opacity={0.6} />
                </div>
              </NotebookButton>
            </div>
          </NotebookPanel>

          {/* Divider with decorative border */}
          <div className="relative my-8">
            {/* Hand-drawn border decoration */}
            <div 
              className="h-1 opacity-30"
              style={{
                backgroundImage: "url('../assets/patterns/hand-drawn-border.svg')",
                backgroundSize: "100% 100%",
                backgroundRepeat: "repeat-x",
              }}
            />
            {/* Decorative elements on divider */}
            <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 bg-[var(--nb-surface)] px-4">
              <NotebookDoodle type="circle" size="sm" rotation={0} opacity={0.4} />
            </div>
          </div>

          {/* Available Tools Section */}
          <div className="space-y-6 relative">
            {/* Decorative frame around section title */}
            <div className="relative inline-block">
              <h2 className="text-3xl font-bold text-[var(--nb-ink)] relative z-1">Available Tools</h2>
              {/* Decorative underline */}
              <div 
                className="absolute -bottom-2 left-0 right-0 h-2 opacity-20"
                style={{
                  backgroundImage: "url('../assets/patterns/hand-drawn-border.svg')",
                  backgroundSize: "100% 100%",
                  backgroundRepeat: "repeat-x",
                }}
              />
            </div>
            
            {/* Margin note */}
            <NotebookAnnotation 
              text="Click to open!" 
              position="right" 
              rotation={12}
              color="hsl(210, 90%, 60%)"
            />
            
            {/* Decorative stamp */}
            <div className="absolute top-0 right-0 z-5">
              <NotebookStamp text="NEW" variant="new" rotation={-5} />
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {tools.map((tool, index) => (
                <NotebookToolEntry
                  key={tool.id}
                  icon={tool.icon}
                  title={tool.name}
                  description={tool.description}
                  available={tool.available}
                  onOpen={() => handleToolClick(tool)}
                  stickyNote={notebookPreferences?.stickyNotes || false}
                  index={index}
                />
              ))}
            </div>
          </div>
        </div>
      </div>
    </NotebookPage>
  );
}
