import { useState, useEffect } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { Package, Loader2 } from "lucide-react";
import { Separator } from "@/components/ui/separator";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { sanitizeErrorMessage } from "@/lib/utils";

export default function LoginPage() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
  const [isSignUp, setIsSignUp] = useState(false);
  const { login, signup, loginWithGoogle, refetch: refetchUser } = useAuth();
  const { toast } = useToast();
  const [, setLocation] = useLocation();

  // Handle OAuth callback - use ref to prevent double execution
  const [hasProcessedCode, setHasProcessedCode] = useState(false);
  
  useEffect(() => {
    // Skip if we've already processed a code in this session
    if (hasProcessedCode) return;
    
    const handleOAuthCallback = async () => {
      const params = new URLSearchParams(window.location.search);
      const code = params.get('oauth_code');
      const error = params.get('oauth_error');
      
      // Clean up URL immediately to prevent re-processing
      if (code || error) {
        window.history.replaceState({}, '', window.location.pathname);
      }
      
      if (error) {
        toast({
          title: "Google Sign In Failed",
          description: error === 'no_code' ? 'No authorization code received.' : decodeURIComponent(error),
          variant: "destructive",
        });
        return;
      }
      
      if (code) {
        // Mark as processed immediately to prevent duplicate requests
        setHasProcessedCode(true);
        setIsGoogleLoading(true);
        
        try {
          const res = await apiRequest("POST", "/api/auth/google", { code });
          const user = await res.json();
          
          // Invalidate queries to clear cache and refetch
          await queryClient.invalidateQueries({ queryKey: ["/api/auth/me"] });
          
          // Small delay to ensure session cookie is set
          await new Promise(resolve => setTimeout(resolve, 100));
          
          // Refetch user data to ensure session is recognized
          try {
            await refetchUser();
          } catch (refetchErr) {
            // If refetch fails, wait a bit longer and try once more
            await new Promise(resolve => setTimeout(resolve, 200));
            await refetchUser();
          }
          
          toast({
            title: "Welcome!",
            description: `Successfully signed in as ${user.username}.`,
          });
          
          // Navigate - the route will handle authentication check
          setTimeout(() => {
            setLocation("/");
          }, 100);
        } catch (err: any) {
          // Reset processed flag on error so user can retry
          setHasProcessedCode(false);
          const rawMessage = err.message || "Could not sign in with Google. Please try again.";
          // Sanitize error message (user is null during login, so show generic)
          const errorMessage = sanitizeErrorMessage(rawMessage, null);
          toast({
            title: "Google Sign In Failed",
            description: errorMessage,
            variant: "destructive",
          });
        } finally {
          setIsGoogleLoading(false);
        }
      }
    };
    
    handleOAuthCallback();
  }, [toast, setLocation, hasProcessedCode, refetchUser]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username || !password) {
      toast({
        title: "Missing Fields",
        description: "Please enter both username and password.",
        variant: "destructive",
      });
      return;
    }

    if (isSignUp) {
      if (password !== confirmPassword) {
        toast({
          title: "Passwords Don't Match",
          description: "Please make sure your passwords match.",
          variant: "destructive",
        });
        return;
      }
      if (password.length < 6) {
        toast({
          title: "Password Too Short",
          description: "Password must be at least 6 characters.",
          variant: "destructive",
        });
        return;
      }
      if (!/[a-zA-Z]/.test(password) || !/[0-9]/.test(password)) {
        toast({
          title: "Weak Password",
          description: "Password must contain at least one letter and one number.",
          variant: "destructive",
        });
        return;
      }
    }

    setIsLoading(true);
    try {
      if (isSignUp) {
        await signup(username, password);
        toast({
          title: "Account Created!",
          description: "Your account has been created and you're now logged in.",
        });
        // Small delay to ensure state is updated
        await new Promise(resolve => setTimeout(resolve, 100));
        setLocation("/");
      } else {
        await login(username, password);
        toast({
          title: "Welcome!",
          description: "You have successfully logged in.",
        });
        // Small delay to ensure state is updated
        await new Promise(resolve => setTimeout(resolve, 100));
        setLocation("/");
      }
    } catch (err: any) {
      const rawMessage = err.message || (isSignUp ? "Could not create account." : "Invalid username or password.");
      // Sanitize error message (user is null during login, so show generic)
      const errorMessage = sanitizeErrorMessage(rawMessage, null);
      
      toast({
        title: isSignUp ? "Sign Up Failed" : "Login Failed",
        description: errorMessage,
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const toggleMode = () => {
    setIsSignUp(!isSignUp);
    setConfirmPassword("");
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-background">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center space-y-2">
          <div className="flex justify-center">
            <div className="p-3 rounded-full bg-primary/10">
              <Package className="h-8 w-8 text-primary" />
            </div>
          </div>
          <CardTitle className="text-2xl">Inventory Management</CardTitle>
          <CardDescription>
            {isSignUp ? "Create your account to get started" : "Sign in to access your inventory"}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <Button
              type="button"
              variant="outline"
              className="w-full relative"
              disabled={isLoading || isGoogleLoading}
              onClick={async () => {
                setIsGoogleLoading(true);
                try {
                  // Ensure React commits the loading state before redirecting
                  // Use requestAnimationFrame to allow React to render the loading state
                  await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
                  
                  await loginWithGoogle();
                  // loginWithGoogle redirects, so we won't reach here
                } catch (err: any) {
                  setIsGoogleLoading(false);
                  const rawMessage = err.message || "Could not sign in with Google.";
                  const errorMessage = sanitizeErrorMessage(rawMessage, null);
                  toast({
                    title: "Google Sign In Failed",
                    description: errorMessage,
                    variant: "destructive",
                  });
                }
              }}
              data-testid="button-google-login"
            >
              <svg className="mr-2 h-4 w-4" viewBox="0 0 24 24">
                <path
                  d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                  fill="#4285F4"
                />
                <path
                  d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                  fill="#34A853"
                />
                <path
                  d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                  fill="#FBBC05"
                />
                <path
                  d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                  fill="#EA4335"
                />
              </svg>
              {isGoogleLoading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Signing in...
                </>
              ) : (
                "Continue with Google"
              )}
            </Button>

            <div className="relative">
              <div className="absolute inset-0 flex items-center">
                <Separator />
              </div>
              <div className="relative flex justify-center text-xs uppercase">
                <span className="bg-card px-2 text-muted-foreground">Or continue with</span>
              </div>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="username">Username</Label>
                <Input
                  id="username"
                  data-testid="input-username"
                  type="text"
                  placeholder="Enter your username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  disabled={isLoading || isGoogleLoading}
                  autoComplete="username"
                />
                {isSignUp && (
                  <p className="text-[10px] text-muted-foreground italic">
                    Note: Usernames are case-sensitive.
                  </p>
                )}
              </div>
              <div className="space-y-2">
                <Label htmlFor="password">Password</Label>
                <Input
                  id="password"
                  data-testid="input-password"
                  type="password"
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  disabled={isLoading || isGoogleLoading}
                  autoComplete={isSignUp ? "new-password" : "current-password"}
                />
                {isSignUp && (
                  <p className="text-[10px] text-muted-foreground italic">
                    Must be at least 6 characters with a letter and a number.
                  </p>
                )}
              </div>
              {isSignUp && (
                <div className="space-y-2">
                  <Label htmlFor="confirm-password">Confirm Password</Label>
                  <Input
                    id="confirm-password"
                    data-testid="input-confirm-password"
                    type="password"
                    placeholder="Confirm your password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    disabled={isLoading || isGoogleLoading}
                    autoComplete="new-password"
                  />
                </div>
              )}
              <Button
                type="submit"
                data-testid={isSignUp ? "button-signup" : "button-login"}
                className="w-full"
                disabled={isLoading || isGoogleLoading}
              >
                {isLoading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    {isSignUp ? "Creating account..." : "Signing in..."}
                  </>
                ) : (
                  isSignUp ? "Create Account" : "Sign In"
                )}
              </Button>
            </form>
          </div>
          
          <div className="mt-4 text-center">
            <Button
              variant="ghost"
              onClick={toggleMode}
              disabled={isLoading || isGoogleLoading}
              data-testid="button-toggle-mode"
              className="text-sm"
            >
              {isSignUp ? "Already have an account? Sign in" : "Don't have an account? Sign up"}
            </Button>
          </div>

          {!isSignUp && (
            <div className="mt-4 pt-4 border-t">
              <p className="text-sm text-muted-foreground text-center">
                Demo account: <span className="font-medium">dev</span> / <span className="font-medium">00001</span>
              </p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
