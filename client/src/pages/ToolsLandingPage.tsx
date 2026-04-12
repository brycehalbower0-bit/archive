import "./ToolsLandingPage.css";
import type { ReactNode } from "react";
import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { useAuth } from "@/contexts/AuthContext";
import { usePreferences } from "@/contexts/PreferencesContext";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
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
    icon: <Package className="tools-landing__tool-icon-svg" />,
    color: "from-blue-500 to-cyan-500",
    route: "/inventory",
    available: true,
  },
  {
    id: "budget",
    name: "Budget Manager",
    description: "Track spending with categories, sub-categories, and visual charts",
    icon: <Wallet className="tools-landing__tool-icon-svg" />,
    color: "from-green-500 to-emerald-500",
    route: "/budget",
    available: true,
  },
  {
    id: "calendar",
    name: "Calendar",
    description: "Schedule events, manage appointments, and track important dates",
    icon: <Calendar className="tools-landing__tool-icon-svg" />,
    color: "from-purple-500 to-pink-500",
    route: "/calendar",
    available: true,
  },
  {
    id: "todo",
    name: "To-Do List",
    description: "Organize tasks, set priorities, and track your progress",
    icon: <CheckSquare className="tools-landing__tool-icon-svg" />,
    color: "from-orange-500 to-red-500",
    route: "/todo",
    available: true,
  },
  {
    id: "wordle",
    name: "Wordle",
    description: "Guess the hidden word in 6 tries",
    icon: <Type className="tools-landing__tool-icon-svg" />,
    color: "from-green-500 to-emerald-500",
    route: "/wordle",
    available: true,
  },
  {
    id: "sudoku",
    name: "Sudoku",
    description: "Fill the 9x9 grid with numbers 1-9",
    icon: <Grid3x3 className="tools-landing__tool-icon-svg" />,
    color: "from-orange-500 to-red-500",
    route: "/sudoku",
    available: true,
  },
  {
    id: "crossword",
    name: "Crossword",
    description: "Solve crossword puzzles with clues",
    icon: <Type className="tools-landing__tool-icon-svg" />,
    color: "from-blue-500 to-cyan-500",
    route: "/crossword",
    available: true,
  },
  {
    id: "wordsearch",
    name: "Word Search",
    description: "Find hidden words in the grid",
    icon: <Search className="tools-landing__tool-icon-svg" />,
    color: "from-purple-500 to-pink-500",
    route: "/wordsearch",
    available: true,
  },
  {
    id: "mathpuzzle",
    name: "Math Puzzle",
    description: "Solve mathematical equations",
    icon: <Calculator className="tools-landing__tool-icon-svg" />,
    color: "from-yellow-500 to-amber-500",
    route: "/mathpuzzle",
    available: true,
  },
  {
    id: "memorygame",
    name: "Memory Game",
    description: "Remember and repeat the sequence",
    icon: <Brain className="tools-landing__tool-icon-svg" />,
    color: "from-indigo-500 to-purple-500",
    route: "/memorygame",
    available: true,
  },
  {
    id: "minesweeper",
    name: "Minesweeper",
    description: "Reveal all cells without mines",
    icon: <Bomb className="tools-landing__tool-icon-svg" />,
    color: "from-red-500 to-orange-500",
    route: "/minesweeper",
    available: true,
  },
  {
    id: "library",
    name: "Library",
    description: "Your library",
    icon: <BookOpen className="tools-landing__tool-icon-svg" />,
    color: "from-slate-500 to-slate-700",
    route: "/library",
    available: true,
  },
];

/** Map tool color strings to actual CSS gradient values */
const colorGradientMap: Record<string, string> = {
  "from-blue-500 to-cyan-500": "linear-gradient(to bottom right, #3b82f6, #06b6d4)",
  "from-green-500 to-emerald-500": "linear-gradient(to bottom right, #22c55e, #10b981)",
  "from-purple-500 to-pink-500": "linear-gradient(to bottom right, #a855f7, #ec4899)",
  "from-orange-500 to-red-500": "linear-gradient(to bottom right, #f97316, #ef4444)",
  "from-yellow-500 to-amber-500": "linear-gradient(to bottom right, #eab308, #f59e0b)",
  "from-indigo-500 to-purple-500": "linear-gradient(to bottom right, #6366f1, #a855f7)",
  "from-red-500 to-orange-500": "linear-gradient(to bottom right, #ef4444, #f97316)",
  "from-slate-500 to-slate-700": "linear-gradient(to bottom right, #64748b, #334155)",
};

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
    <div className="tools-landing">
      <div className="tools-landing__inner">
        {/* Header */}
        <header className="tools-landing__header">
          <div className="tools-landing__header-row">
            <Boxes className="tools-landing__header-icon tools-landing__icon-header" />
            <h1 className="tools-landing__title">
              Tools
            </h1>
          </div>
          <p className="tools-landing__subtitle">
            {user?.role === "admin" || user?.username === "dev"
              ? "Development tools and user features"
              : "Available tools and features"}
          </p>
        </header>

        {/* Quick Access Section */}
        <Card className="tools-landing__qa-card">
          <CardHeader>
            <CardTitle className="tools-landing__qa-title">
              <Package className="tools-landing__qa-title-icon tools-landing__icon-sm" />
              Quick Access
            </CardTitle>
            <CardDescription>
              Add or remove tools below; your choices are saved. Click a tool to open it.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {quickAccessTools.length === 0 ? (
              <p className="tools-landing__qa-empty">
                No tools in Quick Access. Use the star on any available tool below to add it here.
              </p>
            ) : (
              <div className="tools-landing__qa-list">
                {quickAccessTools.map((tool) => (
                  <div key={tool.id} className="tools-landing__qa-item">
                    <Button
                      variant="outline"
                      onClick={() => navigate(tool.route)}
                      className="tools-landing__qa-btn"
                    >
                      <span className="tools-landing__qa-btn-icon">{tool.icon}</span>
                      <span>{tool.name}</span>
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="tools-landing__qa-remove"
                      title="Remove from Quick Access"
                      onClick={(e) => {
                        e.stopPropagation();
                        removeFromQuickAccess(tool.id);
                      }}
                    >
                      <X className="tools-landing__icon-xs" />
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Available Tools Section */}
        <div className="tools-landing__section">
          <h2 className="tools-landing__section-title">Available Tools</h2>
          <div className="tools-landing__grid">
            {visibleTools.map((tool) => (
              <Card
                key={tool.id}
                className={`tools-landing__tool-card ${tool.available ? "tools-landing__tool-card--available" : "tools-landing__tool-card--unavailable"}`}
                onClick={() => handleToolClick(tool)}
              >
                {/* Gradient Background overlay (decorative, shown on hover via JS-free CSS) */}
                <div
                  className="tools-landing__tool-card-overlay"
                  style={{ background: colorGradientMap[tool.color] || "transparent" }}
                />

                <CardHeader>
                  <div
                    className="tools-landing__tool-icon"
                    style={{ background: colorGradientMap[tool.color] || "linear-gradient(to bottom right, hsl(var(--primary)), hsl(var(--primary)))" }}
                  >
                    {tool.icon}
                  </div>
                </CardHeader>

                <CardContent>
                  <div className="tools-landing__tool-meta">
                    <div className="tools-landing__tool-name-row">
                      <CardTitle className="tools-landing__tool-name">{tool.name}</CardTitle>
                      <div className="tools-landing__tool-actions">
                        {tool.available && (
                          <Button
                            variant="ghost"
                            size="icon"
                            className="tools-landing__star-btn"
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
                              <Star className="tools-landing__icon-xs" style={{ fill: "hsl(var(--primary))", color: "hsl(var(--primary))" }} />
                            ) : (
                              <Plus className="tools-landing__icon-xs" style={{ color: "hsl(var(--muted-foreground))" }} />
                            )}
                          </Button>
                        )}
                        {!tool.available && (
                          <span className="tools-landing__coming-soon">
                            Coming Soon
                          </span>
                        )}
                      </div>
                    </div>
                    <CardDescription style={{ fontSize: "1rem" }}>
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
