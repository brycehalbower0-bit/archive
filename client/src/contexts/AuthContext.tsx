import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient, getQueryFn } from "@/lib/queryClient";
import type { UserResponse } from "@shared/routes";

interface AuthContextType {
  user: UserResponse | null;
  isLoading: boolean;
  login: (username: string, password: string) => Promise<void>;
  signup: (username: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  loginWithGoogle: () => Promise<void>;
  refetch: () => Promise<unknown>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<UserResponse | null>(null);

  const { data, isLoading, refetch } = useQuery<UserResponse | null>({
    queryKey: ["/api/auth/me"],
    queryFn: getQueryFn<UserResponse | null>({ on401: "returnNull" }),
    retry: false,
  });

  // Prime the session and CSRF cookie on mount. Static SPA pages never fire
  // a GET /api/* on their own, so the session stays uninitialized and the
  // CSRF token (HMAC'd to the session ID) would be invalid for the first POST.
  // This fetch forces session persistence so the token stays bound to a
  // stable session ID before the user submits the login or signup form.
  useEffect(() => {
    fetch('/api/csrf-token', { credentials: 'include', cache: 'no-store' }).catch(() => {});
  }, []);

  useEffect(() => {
    if (data) {
      setUser(data);
    } else if (data === null) {
      // Explicitly set to null if query returns null (not authenticated)
      setUser(null);
    }
  }, [data]);

  const loginMutation = useMutation({
    mutationFn: async ({ username, password }: { username: string; password: string }) => {
      const res = await apiRequest("POST", "/api/auth/login", { username, password });
      const data = await res.json();
      return data as UserResponse;
    },
    onSuccess: (data: UserResponse) => {
      setUser(data);
      queryClient.invalidateQueries({ queryKey: ["/api/auth/me"] });
    },
    onError: (error: Error) => {
      // Error is already thrown from apiRequest with proper message
      console.error('[AUTH] Login error:', error);
    },
  });

  const signupMutation = useMutation({
    mutationFn: async ({ username, password }: { username: string; password: string }) => {
      const res = await apiRequest("POST", "/api/auth/signup", { username, password });
      const data = await res.json();
      return data as UserResponse;
    },
    onSuccess: (data: UserResponse) => {
      setUser(data);
      queryClient.invalidateQueries({ queryKey: ["/api/auth/me"] });
    },
    onError: (error: Error) => {
      // Error is already thrown from apiRequest with proper message
      console.error('[AUTH] Signup error:', error);
    },
  });

  const logoutMutation = useMutation({
    mutationFn: async () => {
      await apiRequest("POST", "/api/auth/logout");
    },
    onSuccess: () => {
      setUser(null);
      queryClient.clear();
    },
    onError: (error: Error) => {
      // Even if logout fails, clear local state
      console.error('[AUTH] Logout error:', error);
      setUser(null);
      queryClient.clear();
    },
  });

  const login = async (username: string, password: string) => {
    await loginMutation.mutateAsync({ username, password });
  };

  const signup = async (username: string, password: string) => {
    await signupMutation.mutateAsync({ username, password });
  };

  const logout = async () => {
    await logoutMutation.mutateAsync();
  };

  const loginWithGoogle = async () => {
    try {
      const res = await apiRequest("GET", "/api/auth/google/url");
      if (!res.ok) {
        throw new Error("Failed to get Google OAuth URL");
      }
      const data = await res.json();
      // Redirect to Google OAuth URL
      window.location.href = data.url;
    } catch (err) {
      throw err;
    }
  };

  return (
    <AuthContext.Provider value={{ user, isLoading, login, signup, logout, loginWithGoogle, refetch }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
