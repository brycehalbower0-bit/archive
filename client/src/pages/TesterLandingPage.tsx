import type { ReactNode } from "react";
import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { 
  Package, 
  ArrowRight,
  Boxes,
  Wallet,
  Plus,
  X,
  Star
} from "lucide-react";

const QUICK_ACCESS_STORAGE_KEY = "tools-quick-access";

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
];

export default function TesterLandingPage() {
  const [, navigate] = useLocation();
  const [quickAccessIds, setQuickAccessIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(QUICK_ACCESS_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as string[];
        if (Array.isArray(parsed) && parsed.every((id) => typeof id === "string")) {
          return parsed.filter((id) => tools.some((t) => t.id === id));
        }
      }
    } catch {
      // ignore
    }
    return ["inventory", "budget"];
  });

  useEffect(() => {
    localStorage.setItem(QUICK_ACCESS_STORAGE_KEY, JSON.stringify(quickAccessIds));
  }, [quickAccessIds]);

  const addToQuickAccess = (toolId: string) => {
    if (!quickAccessIds.includes(toolId)) {
      setQuickAccessIds((prev) => [...prev, toolId]);
    }
  };

  const removeFromQuickAccess = (toolId: string) => {
    setQuickAccessIds((prev) => prev.filter((id) => id !== toolId));
  };

  const quickAccessTools = tools.filter((t) => quickAccessIds.includes(t.id));

  const handleToolClick = (tool: Tool) => {
    if (tool.available) {
      navigate(tool.route);
    }
  };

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
            Available tools for testing
          </p>
        </header>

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
                No tools in Quick Access. Use the star on any available tool above to add it here.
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
      </div>
    </div>
  );
}