import { QueryClient, QueryFunction } from "@tanstack/react-query";

async function throwIfResNotOk(res: Response) {
  if (!res.ok) {
    const text = (await res.text()) || res.statusText;
    throw new Error(`${res.status}: ${text}`);
  }
}

// Get auth token from localStorage
function getAuthHeaders(): Record<string, string> {
  const token = localStorage.getItem("proofwall_token");
  return token ? { Authorization: `Bearer ${token}` } : {};
}

export async function apiRequest(
  method: string,
  url: string,
  data?: unknown | undefined,
): Promise<Response> {
  const res = await fetch(url, {
    method,
    headers: {
      ...getAuthHeaders(),
      ...(data ? { "Content-Type": "application/json" } : {}),
    },
    body: data ? JSON.stringify(data) : undefined,
    credentials: "include",
  });

  // Handle authentication expiration (401)
  // Only for protected routes, not auth endpoints
  // 403 is reserved for authorization failures (e.g., non-admin accessing admin routes)
  if (res.status === 401 && !url.includes("/api/auth/")) {
    localStorage.removeItem("proofwall_token");
    localStorage.removeItem("proofwall_user");
    window.location.href = "/";
    throw new Error("Authentication expired");
  }

  await throwIfResNotOk(res);
  return res;
}

type UnauthorizedBehavior = "returnNull" | "throw";
export const getQueryFn: <T>(options: {
  on401: UnauthorizedBehavior;
}) => QueryFunction<T> =
  ({ on401: unauthorizedBehavior }) =>
  async ({ queryKey }) => {
    const url = queryKey.join("/") as string;
    const res = await fetch(url, {
      headers: getAuthHeaders(),
      credentials: "include",
    });

    // Handle authentication expiration (401)
    // 403 is reserved for authorization failures (e.g., non-admin accessing admin routes)
    if (res.status === 401) {
      // Clear expired auth for protected routes
      if (!url.includes("/api/auth/")) {
        localStorage.removeItem("proofwall_token");
        localStorage.removeItem("proofwall_user");
        window.location.href = "/";
      }
      
      if (unauthorizedBehavior === "returnNull") {
        return null;
      }
      throw new Error("Authentication expired");
    }

    await throwIfResNotOk(res);
    return await res.json();
  };

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      queryFn: getQueryFn({ on401: "throw" }),
      refetchInterval: false,
      refetchOnWindowFocus: false,
      staleTime: Infinity,
      retry: false,
    },
    mutations: {
      retry: false,
    },
  },
});
