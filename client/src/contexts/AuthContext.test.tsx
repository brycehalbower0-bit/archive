import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { AuthProvider, useAuth } from "./AuthContext";

// Minimal consumer component to expose context values.
function AuthStatus() {
  const { user, isLoading } = useAuth();
  if (isLoading) return <span>loading</span>;
  return <span>{user ? `user:${user.username}` : "anonymous"}</span>;
}

function makeWrapper() {
  const qc = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return function Wrapper({ children }: { children: React.ReactNode }) {
    return (
      <QueryClientProvider client={qc}>
        <AuthProvider>{children}</AuthProvider>
      </QueryClientProvider>
    );
  };
}

beforeEach(() => {
  vi.stubGlobal("fetch", vi.fn());
});

describe("AuthProvider", () => {
  it("renders without throwing", () => {
    (fetch as ReturnType<typeof vi.fn>).mockResolvedValue(
      new Response(JSON.stringify(null), { status: 200 })
    );
    expect(() =>
      render(<AuthStatus />, { wrapper: makeWrapper() })
    ).not.toThrow();
  });

  it("primes session by calling /api/csrf-token on mount", async () => {
    (fetch as ReturnType<typeof vi.fn>).mockResolvedValue(
      new Response(JSON.stringify(null), { status: 200 })
    );
    render(<AuthStatus />, { wrapper: makeWrapper() });

    await waitFor(() => {
      const calls = (fetch as ReturnType<typeof vi.fn>).mock.calls as [string, ...unknown[]][];
      expect(calls.some(([url]) => url === "/api/csrf-token")).toBe(true);
    });
  });

  it("exposes user as null when /api/auth/me returns null", async () => {
    (fetch as ReturnType<typeof vi.fn>).mockImplementation((url: string) => {
      if (url === "/api/auth/me") {
        return Promise.resolve(
          new Response(JSON.stringify(null), { status: 200 })
        );
      }
      return Promise.resolve(new Response("{}", { status: 200 }));
    });

    render(<AuthStatus />, { wrapper: makeWrapper() });

    await waitFor(() => {
      expect(screen.queryByText("anonymous")).toBeInTheDocument();
    });
  });
});
