import { useState } from "react";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { SettingsPanel } from "@/components/SettingsPanel";
import { 
  Package, 
  Wallet, 
  CheckSquare, 
  Settings, 
  LayoutGrid,
  Sparkles,
  ArrowRight,
  List,
  Boxes
} from "lucide-react";
import { motion } from "framer-motion";
import { usePreferences } from "@/contexts/PreferencesContext";
import { useAuth } from "@/contexts/AuthContext";

interface Tool {
  id: string;
  name: string;
  description: string;
  icon: React.ReactNode;
  color: string;
  route: string;
  available: boolean;
}

const tools: Tool[] = [
  {
    id: "inventory",
    name: "Inventory Index",
    description: "Manage your assets and track quantities",
    icon: <Package className="h-8 w-8" />,
    color: "from-blue-500 to-cyan-500",
    route: "/inventory",
    available: true,
  },
  {
    id: "budget",
    name: "Budgeting App",
    description: "Track expenses and manage your finances",
    icon: <Wallet className="h-8 w-8" />,
    color: "from-green-500 to-emerald-500",
    route: "/budget",
    available: false,
  },
  {
    id: "todo",
    name: "To-Do List",
    description: "Organize tasks and boost productivity",
    icon: <CheckSquare className="h-8 w-8" />,
    color: "from-purple-500 to-pink-500",
    route: "/todo",
    available: false,
  },
];

export default function ToolsLandingPage() {
  const [, navigate] = useLocation();
  const { preferences } = usePreferences();
  const { user } = useAuth();
  const [layout, setLayout] = useState<"grid" | "list">("grid");

  const handleToolClick = (tool: Tool) => {
    if (tool.available) {
      navigate(tool.route);
    }
  };

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.1,
      },
    },
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: { opacity: 1, y: 0 },
  };

  // Ensure background doesn't hide content
  const backgroundStyle = preferences.customColors?.background
    ? {
        backgroundImage: `linear-gradient(135deg, hsl(${preferences.customColors.background}) 0%, hsl(var(--background)) 100%)`,
      }
    : {};

  return (
    <div 
      className="min-h-screen p-4 sm:p-8 font-sans bg-background text-foreground"
      style={backgroundStyle}
    >
      <div className="max-w-7xl mx-auto space-y-8">
        {/* Header */}
        <motion.header
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
          className="text-center space-y-4"
        >
          <div className="flex items-center justify-center gap-3">
            <Sparkles className="h-10 w-10 text-primary" />
            <h1 className="text-5xl font-display font-bold text-foreground tracking-tight">
              Tools Hub
            </h1>
          </div>
          <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
            Your customizable workspace for productivity tools
          </p>
          
          {/* Quick Actions */}
          <div className="flex flex-wrap items-center justify-center gap-4 mt-6">
            <Button
              onClick={() => navigate("/inventory")}
              size="lg"
              className="bg-gradient-to-r from-blue-500 to-cyan-500 hover:from-blue-600 hover:to-cyan-600 text-white shadow-lg shadow-blue-500/30 hover:shadow-xl hover:shadow-blue-500/40 transition-all"
            >
              <Boxes className="mr-2 h-5 w-5" />
              Open Inventory Manager
              <ArrowRight className="ml-2 h-5 w-5" />
            </Button>
            <div className="flex items-center gap-2">
              <SettingsPanel />
              <span className="text-sm text-muted-foreground">Settings</span>
            </div>
          </div>
        </motion.header>

        {/* Layout Toggle */}
        <div className="flex justify-between items-center gap-4">
          <h2 className="text-2xl font-semibold text-foreground">Available Tools</h2>
          <div className="flex items-center gap-2 bg-muted/50 rounded-xl p-1">
            <Button
              variant={layout === "grid" ? "default" : "ghost"}
              size="sm"
              onClick={() => setLayout("grid")}
              className="rounded-lg"
              title="Grid View"
            >
              <LayoutGrid className="h-4 w-4" />
            </Button>
            <Button
              variant={layout === "list" ? "default" : "ghost"}
              size="sm"
              onClick={() => setLayout("list")}
              className="rounded-lg"
              title="List View"
            >
              <List className="h-4 w-4" />
            </Button>
          </div>
        </div>

        {/* Tools Grid/List */}
        <motion.div
          variants={containerVariants}
          initial="hidden"
          animate="visible"
          className={
            layout === "grid"
              ? "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 relative z-10"
              : "space-y-4 relative z-10"
          }
        >
          {tools.map((tool) => (
            <motion.div
              key={tool.id}
              variants={itemVariants}
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
            >
              <Card
                className={`
                  relative overflow-hidden border-2 transition-all duration-300 cursor-pointer
                  ${tool.available 
                    ? "hover:border-primary/50 hover:shadow-xl hover:shadow-primary/20" 
                    : "opacity-60 cursor-not-allowed"
                  }
                  ${layout === "list" ? "flex flex-row" : ""}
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
                
                <CardHeader className={layout === "list" ? "flex-shrink-0 w-32" : ""}>
                  <div
                    className={`
                      w-16 h-16 rounded-2xl bg-gradient-to-br ${tool.color} 
                      flex items-center justify-center text-white shadow-lg
                      ${layout === "list" ? "mx-auto" : ""}
                    `}
                  >
                    {tool.icon}
                  </div>
                </CardHeader>
                
                <CardContent className={layout === "list" ? "flex-1" : ""}>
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
            </motion.div>
          ))}
        </motion.div>

        {/* Quick Access Section */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.5 }}
          className="mt-12"
        >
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
                {user?.role === "admin" && (
                  <Button
                    variant="outline"
                    onClick={() => navigate("/admin")}
                    className="flex-1 min-w-[200px]"
                  >
                    <Settings className="mr-2 h-4 w-4" />
                    Admin Panel
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>
        </motion.div>
      </div>
    </div>
  );
}
