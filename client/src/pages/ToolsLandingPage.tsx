import { useState } from "react";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { 
  Package, 
  Wallet, 
  CheckSquare, 
  Settings, 
  LayoutGrid,
  Sparkles,
  ArrowRight,
  Palette
} from "lucide-react";
import { motion } from "framer-motion";
import { usePreferences } from "@/contexts/PreferencesContext";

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

  return (
    <div 
      className="min-h-screen p-4 sm:p-8 font-sans"
      style={{
        background: preferences.customColors?.background 
          ? `linear-gradient(135deg, ${preferences.customColors.background} 0%, var(--background) 100%)`
          : undefined,
      }}
    >
      <div className="max-w-7xl mx-auto space-y-8">
        {/* Header */}
        <motion.header
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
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
        </motion.header>

        {/* Layout Toggle */}
        <div className="flex justify-end items-center gap-4">
          <div className="flex items-center gap-2 bg-muted/50 rounded-xl p-1">
            <Button
              variant={layout === "grid" ? "default" : "ghost"}
              size="sm"
              onClick={() => setLayout("grid")}
              className="rounded-lg"
            >
              <LayoutGrid className="h-4 w-4" />
            </Button>
            <Button
              variant={layout === "list" ? "default" : "ghost"}
              size="sm"
              onClick={() => setLayout("list")}
              className="rounded-lg"
            >
              <Palette className="h-4 w-4" />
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
              ? "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
              : "space-y-4"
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

        {/* Customization Info */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.5 }}
          className="mt-12 text-center"
        >
          <Card className="bg-muted/30 border-dashed">
            <CardContent className="pt-6">
              <div className="flex items-center justify-center gap-2 mb-2">
                <Settings className="h-5 w-5 text-muted-foreground" />
                <p className="text-sm text-muted-foreground">
                  Customize your experience in Settings
                </p>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      </div>
    </div>
  );
}
