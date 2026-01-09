import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { PreferencesProvider } from "@/contexts/PreferencesContext";
import { AuthProvider, useAuth } from "@/contexts/AuthContext";
import { SettingsPanel } from "@/components/SettingsPanel";
import Dashboard from "@/pages/Dashboard";
import LoginPage from "@/pages/LoginPage";
import ItemDetailPage from "@/pages/ItemDetailPage";
import AdminPage from "@/pages/AdminPage";
import ToolsLandingPage from "@/pages/ToolsLandingPage";
import TesterLandingPage from "@/pages/TesterLandingPage";
import BudgetPage from "@/pages/BudgetPage";
import TodoListPage from "@/pages/TodoListPage";
import CalendarPage from "@/pages/CalendarPage";
import NotFound from "@/pages/not-found";
import { Loader2 } from "lucide-react";

function ProtectedRoute({ component: Component }: { component: React.ComponentType }) {
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!user) {
    return <LoginPage />;
  }

  return <Component />;
}

function HomeRoute() {
  const { user, isLoading } = useAuth();
  
  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }
  
  if (!user) {
    return <LoginPage />;
  }
  
  // Check if user is dev account (dev username or admin role)
  const isDevAccount = user.username === "dev" || user.role === "admin";
  // Check if user is tester
  const isTester = user.role === "tester";
  
  if (isDevAccount) {
    return <ToolsLandingPage />;
  }
  
  if (isTester) {
    return <TesterLandingPage />;
  }
  
  return <Dashboard />;
}

function AppContent() {
  const { user } = useAuth();

  return (
    <PreferencesProvider>
      <TooltipProvider>
        <div className="relative min-h-screen">
          {user && (
            <div className="fixed top-4 right-4 z-50">
              <SettingsPanel />
            </div>
          )}
          <Switch>
            <Route path="/" component={HomeRoute} />
            <Route path="/inventory" component={() => <ProtectedRoute component={Dashboard} />} />
            <Route path="/budget" component={() => <ProtectedRoute component={BudgetPage} />} />
            <Route path="/todo" component={() => <ProtectedRoute component={TodoListPage} />} />
            <Route path="/calendar" component={() => <ProtectedRoute component={CalendarPage} />} />
            <Route path="/item/:id" component={() => <ProtectedRoute component={ItemDetailPage} />} />
            <Route path="/admin" component={() => <ProtectedRoute component={AdminPage} />} />
            <Route path="/login" component={LoginPage} />
            <Route component={NotFound} />
          </Switch>
        </div>
        <Toaster />
      </TooltipProvider>
    </PreferencesProvider>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <AppContent />
      </AuthProvider>
    </QueryClientProvider>
  );
}

export default App;
