import "./NotebookToolsLayout.css";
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
    icon: <Package className="nb-tools-page__tool-icon" />,
    route: "/inventory",
    available: true,
  },
  {
    id: "budget",
    name: "Budget Manager",
    description: "Track spending with categories, sub-categories, and visual charts",
    icon: <Wallet className="nb-tools-page__tool-icon" />,
    route: "/budget",
    available: true,
  },
  {
    id: "calendar",
    name: "Calendar",
    description: "Schedule events, manage appointments, and track important dates",
    icon: <Calendar className="nb-tools-page__tool-icon" />,
    route: "/calendar",
    available: true,
  },
  {
    id: "todo",
    name: "To-Do List",
    description: "Organize tasks, set priorities, and track your progress",
    icon: <CheckSquare className="nb-tools-page__tool-icon" />,
    route: "/todo",
    available: true,
  },
  {
    id: "wordle",
    name: "Wordle",
    description: "Guess the hidden word in 6 tries",
    icon: <Type className="nb-tools-page__tool-icon" />,
    route: "/wordle",
    available: true,
  },
  {
    id: "sudoku",
    name: "Sudoku",
    description: "Fill the 9x9 grid with numbers 1-9",
    icon: <Grid3x3 className="nb-tools-page__tool-icon" />,
    route: "/sudoku",
    available: true,
  },
  {
    id: "crossword",
    name: "Crossword",
    description: "Solve crossword puzzles with clues",
    icon: <Type className="nb-tools-page__tool-icon" />,
    route: "/crossword",
    available: true,
  },
  {
    id: "wordsearch",
    name: "Word Search",
    description: "Find hidden words in the grid",
    icon: <Search className="nb-tools-page__tool-icon" />,
    route: "/wordsearch",
    available: true,
  },
  {
    id: "mathpuzzle",
    name: "Math Puzzle",
    description: "Solve mathematical equations",
    icon: <Calculator className="nb-tools-page__tool-icon" />,
    route: "/mathpuzzle",
    available: true,
  },
  {
    id: "memorygame",
    name: "Memory Game",
    description: "Remember and repeat the sequence",
    icon: <Brain className="nb-tools-page__tool-icon" />,
    route: "/memorygame",
    available: true,
  },
  {
    id: "minesweeper",
    name: "Minesweeper",
    description: "Reveal all cells without mines",
    icon: <Bomb className="nb-tools-page__tool-icon" />,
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
      <div className="nb-tools-page">
        {/* Background decorative doodles */}
        <div className="nb-tools-page__bg-doodles">
          <NotebookDoodle type="star" size="lg" rotation={15} opacity={0.08} className="nb-tools-page__doodle nb-tools-page__doodle--top-left" />
          <NotebookDoodle type="heart" size="md" rotation={-20} opacity={0.06} className="nb-tools-page__doodle nb-tools-page__doodle--top-right" />
          <NotebookDoodle type="circle" size="sm" rotation={45} opacity={0.05} className="nb-tools-page__doodle nb-tools-page__doodle--bottom-left" />
          <NotebookDoodle type="star" size="sm" rotation={-30} opacity={0.07} className="nb-tools-page__doodle nb-tools-page__doodle--mid-left" />
          <NotebookDoodle type="arrow" size="md" rotation={60} opacity={0.05} className="nb-tools-page__doodle nb-tools-page__doodle--bottom-right" />
        </div>

        <div className="nb-tools-page__inner">
          {/* Header with decorative elements */}
          <NotebookPanel elevation={2} className="nb-photo-corner nb-tools-page__header-panel">
            {/* Tape strips on header */}
            <NotebookTapeStrip position="top-left" size="md" rotation={-12} />
            <NotebookTapeStrip position="top-right" size="sm" rotation={8} peeled />

            {/* Stamp on header */}
            <div className="nb-tools-page__header-stamp">
              <NotebookStamp text="TOOLS" variant="featured" rotation={-3} />
            </div>

            <div className="nb-tools-page__header-row">
              <Boxes className="nb-tools-page__header-icon" />
              <div>
                <h1 className="nb-tools-page__header-title">Tools</h1>
                <p className="nb-tools-page__header-subtitle">
                  {user?.role === "admin" || user?.username === "dev"
                    ? "Development tools and user features"
                    : "Available tools and features"}
                </p>
              </div>
            </div>

            {/* Decorative doodle on header */}
            <div className="nb-tools-page__header-doodle">
              <NotebookDoodle type="checkmark" size="sm" rotation={-15} opacity={0.3} />
            </div>
          </NotebookPanel>

          {/* Quick Access Section */}
          <NotebookPanel elevation={1} className="nb-tools-page__quick-panel">
            {/* Tape strip on quick access panel */}
            <NotebookTapeStrip position="bottom-right" size="sm" rotation={10} />

            {/* Margin annotation */}
            <NotebookAnnotation
              text="My favorites →"
              position="left"
              rotation={-5}
              color="hsl(48, 90%, 60%)"
            />

            <h2 className="nb-tools-page__quick-access-title">Quick Access</h2>
            <div className="nb-tools-page__quick-access-buttons">
              <NotebookButton
                variant="paper"
                onClick={() => navigate("/inventory")}
                className="nb-tools-page__quick-btn"
              >
                <Boxes className="nb-tools-page__quick-btn-icon" />
                Inventory Manager
                {/* Small doodle on button */}
                <div className="nb-tools-page__quick-btn-doodle">
                  <NotebookDoodle type="star" size="sm" rotation={20} opacity={0.6} />
                </div>
              </NotebookButton>
              <NotebookButton
                variant="paper"
                onClick={() => navigate("/budget")}
                className="nb-tools-page__quick-btn"
              >
                <Wallet className="nb-tools-page__quick-btn-icon" />
                Budget Manager
                {/* Small doodle on button */}
                <div className="nb-tools-page__quick-btn-doodle">
                  <NotebookDoodle type="heart" size="sm" rotation={-15} opacity={0.6} />
                </div>
              </NotebookButton>
            </div>
          </NotebookPanel>

          {/* Divider with decorative border */}
          <div className="nb-tools-page__divider">
            {/* Hand-drawn border decoration */}
            <div
              className="nb-tools-page__divider-line"
              style={{
                backgroundImage: "url('../assets/patterns/hand-drawn-border.svg')",
                backgroundSize: "100% 100%",
                backgroundRepeat: "repeat-x",
              }}
            />
            {/* Decorative elements on divider */}
            <div className="nb-tools-page__divider-center">
              <NotebookDoodle type="circle" size="sm" rotation={0} opacity={0.4} />
            </div>
          </div>

          {/* Available Tools Section */}
          <div className="nb-tools-page__available-section">
            {/* Decorative frame around section title */}
            <div className="nb-tools-page__section-title-wrapper">
              <h2 className="nb-tools-page__section-title">Available Tools</h2>
              {/* Decorative underline */}
              <div
                className="nb-tools-page__section-title-underline"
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
            <div className="nb-tools-page__available-stamp">
              <NotebookStamp text="NEW" variant="new" rotation={-5} />
            </div>
            <div className="nb-tools-page__tools-grid">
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
