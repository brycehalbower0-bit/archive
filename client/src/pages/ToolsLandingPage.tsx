import type { ReactNode } from "react";
import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { useAuth } from "@/contexts/AuthContext";
import { usePreferences } from "@/contexts/PreferencesContext";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";
import { MagicToolsLayout } from "./components/MagicToolsLayout";
import { NotebookToolsLayout } from "./components/NotebookToolsLayout";
import { useFeaturePermissions } from "@/contexts/FeaturePermissionsContext";
import { apiRequest } from "@/lib/queryClient";
import type { FeaturePermissionType } from "@shared/schema";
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
  Plus,
  X,
  Star,
  BookOpen
} from "lucide-react";

const LANDING_TOOL_ID = "landing";
const DEFAULT_QUICK_ACCESS_IDS = ["inventory", "budget"];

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
  {
    id: "library",
    name: "Library",
    description: "Your library",
    icon: <BookOpen className="h-8 w-8" />,
    color: "from-slate-500 to-slate-700",
    route: "/library",
    available: true,
  },
];

import { useDocumentTitle } from "@/hooks/useDocumentTitle";

export default function ToolsLandingPage() {
  useDocumentTitle("Home");
  const [, navigate] = useLocation();
  const { toast } = useToast();
  const { user } = useAuth();
  const { uiStyle, notebookPreferences } = usePreferences();
  const { hasPermission } = useFeaturePermissions();

  const [quickAccessIds, setQuickAccessIds] = useState<string[]>(DEFAULT_QUICK_ACCESS_IDS);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await apiRequest("GET", "/api/tool-settings");
        if (!res.ok || cancelled) return;
        const all: Array<{ toolId: string; settings: Record<string, unknown> }> = await res.json();
        const landing = all.find((s) => s.toolId === LANDING_TOOL_ID);
        const ids = landing?.settings?.quickAccessToolIds;
        if (Array.isArray(ids) && ids.every((id) => typeof id === "string") && !cancelled) {
          setQuickAccessIds(ids.filter((id) => tools.some((t) => t.id === id)));
        }
      } catch {
        // keep default
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const saveQuickAccess = async (newIds: string[]) => {
    try {
      const res = await apiRequest("PUT", `/api/tool-settings/${LANDING_TOOL_ID}`, {
        settings: { quickAccessToolIds: newIds },
      });
      if (!res.ok) throw new Error("Failed to save");
    } catch {
      toast({
        title: "Could not save Quick Access",
        description: "Your changes were not saved. Try again.",
        variant: "destructive",
      });
    }
  };

  const addToQuickAccess = (toolId: string) => {
    if (quickAccessIds.includes(toolId)) return;
    const newIds = [...quickAccessIds, toolId];
    setQuickAccessIds(newIds);
    saveQuickAccess(newIds);
  };

  const removeFromQuickAccess = (toolId: string) => {
    const newIds = quickAccessIds.filter((id) => id !== toolId);
    setQuickAccessIds(newIds);
    saveQuickAccess(newIds);
  };

  const visibleTools = tools.filter((tool) => {
    const featureMap: Record<string, FeaturePermissionType> = {
      inventory: "tool:inventory",
      budget: "tool:budget",
      calendar: "tool:calendar",
      todo: "tool:todo",
      wordle: "tool:wordle",
      sudoku: "tool:sudoku",
      crossword: "tool:crossword",
      wordsearch: "tool:wordsearch",
      mathpuzzle: "tool:mathpuzzle",
      memorygame: "tool:memorygame",
      minesweeper: "tool:minesweeper",
      library: "tool:library",
    };

    const feature = featureMap[tool.id];
    if (!feature) return true;
    return hasPermission(feature);
  });

  const quickAccessTools = visibleTools.filter((t) => quickAccessIds.includes(t.id));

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
              Add or remove tools below; your choices are saved. Click a tool to open it.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {quickAccessTools.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                No tools in Quick Access. Use the star on any available tool below to add it here.
              </p>
            ) : (
              <div className="flex flex-wrap gap-3">
                {quickAccessTools.map((tool) => (
                  <div key={tool.id} className="relative group/qa">
                    <Button
                      variant="outline"
                      onClick={() => navigate(tool.route)}
                      className="flex-1 min-w-[200px] pr-9"
                    >
                      <span className="[&_svg]:h-4 [&_svg]:w-4 mr-2">{tool.icon}</span>
                      <span>{tool.name}</span>
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="absolute right-1 top-1/2 -translate-y-1/2 h-7 w-7 opacity-0 group-hover/qa:opacity-100 hover:bg-destructive/10 hover:text-destructive"
                      title="Remove from Quick Access"
                      onClick={(e) => {
                        e.stopPropagation();
                        removeFromQuickAccess(tool.id);
                      }}
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Available Tools Section */}
        <div className="space-y-4">
          <h2 className="text-2xl font-semibold text-foreground">Available Tools</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {visibleTools.map((tool) => (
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
                    <div className="flex items-center justify-between gap-2">
                      <CardTitle className="text-xl font-bold">{tool.name}</CardTitle>
                      <div className="flex items-center gap-1 shrink-0">
                        {tool.available && (
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8"
                            title={quickAccessIds.includes(tool.id) ? "Remove from Quick Access" : "Add to Quick Access"}
                            onClick={(e) => {
                              e.stopPropagation();
                              if (quickAccessIds.includes(tool.id)) {
                                removeFromQuickAccess(tool.id);
                              } else {
                                addToQuickAccess(tool.id);
                              }
                            }}
                          >
                            {quickAccessIds.includes(tool.id) ? (
                              <Star className="h-4 w-4 fill-primary text-primary" />
                            ) : (
                              <Plus className="h-4 w-4 text-muted-foreground" />
                            )}
                          </Button>
                        )}
                        {!tool.available && (
                          <span className="text-xs px-2 py-1 rounded-full bg-muted text-muted-foreground">
                            Coming Soon
                          </span>
                        )}
                      </div>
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
      </div>
    </div>
  );
}