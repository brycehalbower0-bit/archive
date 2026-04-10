import { QueryClient, QueryFunction } from "@tanstack/react-query";

/**
 * Read the CSRF token from the "csrf-token" cookie set by the server.
 * Returns an empty string if not present (e.g. before the first GET /api
 * response, or when cookies are disabled). The server will reject the
 * request in that case.
 */
function getCsrfToken(): string {
  if (typeof document === "undefined") return "";
  const match = document.cookie
    .split("; ")
    .find((row) => row.startsWith("csrf-token="));
  return match ? decodeURIComponent(match.split("=")[1]) : "";
}

async function throwIfResNotOk(res: Response) {
  if (!res.ok) {
    let errorMessage = res.statusText || `HTTP ${res.status}`;
    
    try {
      // Try to parse JSON error response
      const contentType = res.headers.get("content-type");
      if (contentType && contentType.includes("application/json")) {
        const errorData = await res.json();
        errorMessage = errorData.message || errorData.error || errorMessage;
      } else {
        // Try to get text error
        const text = await res.text();
        if (text) errorMessage = text;
      }
    } catch {
      // If parsing fails, use status text
    }
    
    const error = new Error(errorMessage);
    (error as any).status = res.status;
    (error as any).response = res;
    throw error;
  }
}

export async function apiRequest(
  method: string,
  url: string,
  data?: unknown | undefined,
): Promise<Response> {
  try {
    const isMutation = !["GET", "HEAD", "OPTIONS"].includes(
      method.toUpperCase(),
    );
    const headers: Record<string, string> = {};
    if (data) headers["Content-Type"] = "application/json";
    if (isMutation) headers["x-csrf-token"] = getCsrfToken();

    const res = await fetch(url, {
      method,
      headers,
      body: data ? JSON.stringify(data) : undefined,
      credentials: "include",
      // Prevent caching entirely to avoid 304 responses and ensure fresh data
      cache: "no-store",
    });

    await throwIfResNotOk(res);
    return res;
  } catch (error) {
    // Enhance network errors with more context
    if (error instanceof TypeError && error.message.includes("fetch")) {
      throw new Error("Network error: Unable to connect to server. Please check your connection.");
    }
    throw error;
  }
}

type UnauthorizedBehavior = "returnNull" | "throw";
export function getQueryFn<T>(options: {
  on401: UnauthorizedBehavior;
}): QueryFunction<T> {
  const { on401: unauthorizedBehavior } = options;
  return async ({ queryKey }) => {
    try {
      const url = typeof queryKey[0] === "string" ? queryKey.join("/") : (queryKey[0] as string);
      const res = await fetch(url, {
        credentials: "include",
        cache: "no-store",
      });

      if (unauthorizedBehavior === "returnNull" && res.status === 401) {
        return null;
      }

      await throwIfResNotOk(res);
      
      // Handle empty responses (204 No Content)
      if (res.status === 204) {
        return null as T;
      }
      
      const contentType = res.headers.get("content-type");
      if (contentType && contentType.includes("application/json")) {
        return await res.json();
      }
      
      // If not JSON, return the response as-is
      return res as unknown as T;
    } catch (error) {
      // Enhance network errors with more context
      if (error instanceof TypeError && error.message.includes("fetch")) {
        throw new Error("Network error: Unable to connect to server. Please check your connection.");
      }
      throw error;
    }
  };
}

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      queryFn: getQueryFn({ on401: "throw" }),
      refetchInterval: false,
      refetchOnWindowFocus: false,
      staleTime: Infinity,
      retry: (failureCount, error: any) => {
        // Don't retry on 4xx errors (client errors)
        if (error?.status && error.status >= 400 && error.status < 500) {
          return false;
        }
        // Retry up to 2 times for network errors or 5xx errors
        return failureCount < 2;
      },
      retryDelay: (attemptIndex) => Math.min(1000 * 2 ** attemptIndex, 30000),
    },
    mutations: {
      retry: false,
    },
  },
});
