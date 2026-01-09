import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient, setCurrentUserForErrorHandling } from "@/lib/queryClient";
import type { UserResponse } from "@shared/routes";

interface AuthContextType {
  user: UserResponse | null;
  isLoading: boolean;
  login: (username: string, password: string) => Promise<void>;
  signup: (username: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  loginWithGoogle: () => Promise<void>;
  refetch: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<UserResponse | null>(null);

  const { data, isLoading, refetch } = useQuery<UserResponse | null>({
    queryKey: ["/api/auth/me"],
    queryFn: async () => {
      const res = await fetch("/api/auth/me", {
        credentials: "include",
      });
      if (res.status === 401) {
        return null;
      }
      if (!res.ok) {
        throw new Error('Failed to fetch user');
      }
      return res.json();
    },
    retry: false,
    staleTime: 5 * 60 * 1000, // 5 minutes
  });

  useEffect(() => {
    if (data) {
      setUser(data);
      setCurrentUserForErrorHandling(data);
    } else if (data === null) {
      // Explicitly set to null if query returns null (not authenticated)
      setUser(null);
      setCurrentUserForErrorHandling(null);
    }
  }, [data]);

  const loginMutation = useMutation({
    mutationFn: async ({ username, password }: { username: string; password: string }) => {
      const res = await apiRequest("POST", "/api/auth/login", { username, password });
      const userData = await res.json();
      // Invalidate and refetch to ensure session is recognized
      await queryClient.invalidateQueries({ queryKey: ["/api/auth/me"] });
      return userData;
    },
    onSuccess: (data: UserResponse) => {
      setUser(data);
    },
    onError: (error: Error) => {
      // Clear user on error
      setUser(null);
      throw error;
    },
  });

  const signupMutation = useMutation({
    mutationFn: async ({ username, password }: { username: string; password: string }) => {
      const res = await apiRequest("POST", "/api/auth/signup", { username, password });
      const userData = await res.json();
      // Invalidate and refetch to ensure session is recognized
      await queryClient.invalidateQueries({ queryKey: ["/api/auth/me"] });
      return userData;
    },
    onSuccess: (data: UserResponse) => {
      setUser(data);
    },
    onError: (error: Error) => {
      // Clear user on error
      setUser(null);
      throw error;
    },
  });

  const logoutMutation = useMutation({
    mutationFn: async () => {
      try {
        await apiRequest("POST", "/api/auth/logout");
      } catch (error) {
        // Even if logout fails on server, clear local state
        console.error('Logout request failed:', error);
      }
    },
    onSuccess: () => {
      setUser(null);
      queryClient.clear();
    },
    onError: () => {
      // Clear user state even if request fails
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
    const res = await apiRequest("GET", "/api/auth/google/url");
    const data = await res.json();
    if (!data.url) {
      throw new Error("Failed to get Google OAuth URL");
    }
    // Redirect to Google OAuth URL
    window.location.href = data.url;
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
