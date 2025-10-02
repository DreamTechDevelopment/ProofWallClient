import { apiRequest } from "./queryClient";

export interface User {
  id: string;
  email: string;
  name: string;
  company?: string;
  walletAddress?: string;
  isAdmin: boolean;
  memberSince?: string;
}

export interface LoginResponse {
  success: boolean;
  token: string;
  user: User;
}

export interface MagicLinkResponse {
  success: boolean;
  message: string;
  token?: string; // Only in development
}

export class AuthService {
  private static readonly TOKEN_KEY = "proofwall_token";
  private static readonly USER_KEY = "proofwall_user";

  static getToken(): string | null {
    return localStorage.getItem(this.TOKEN_KEY);
  }

  static setToken(token: string): void {
    localStorage.setItem(this.TOKEN_KEY, token);
  }

  static removeToken(): void {
    localStorage.removeItem(this.TOKEN_KEY);
    localStorage.removeItem(this.USER_KEY);
  }

  static getUser(): User | null {
    const userStr = localStorage.getItem(this.USER_KEY);
    return userStr ? JSON.parse(userStr) : null;
  }

  static setUser(user: User): void {
    localStorage.setItem(this.USER_KEY, JSON.stringify(user));
  }

  static isAuthenticated(): boolean {
    return !!this.getToken();
  }

  static async login(email: string, password: string): Promise<LoginResponse> {
    const response = await apiRequest("POST", "/api/auth/login", {
      email,
      password,
    });

    const data = await response.json();
    
    if (data.success) {
      this.setToken(data.token);
      this.setUser(data.user);
    }

    return data;
  }

  static async signup(
    email: string,
    password: string,
    name: string,
    company?: string
  ): Promise<LoginResponse> {
    const response = await apiRequest("POST", "/api/auth/signup", {
      email,
      password,
      name,
      company,
    });

    const data = await response.json();
    
    if (data.success) {
      this.setToken(data.token);
      this.setUser(data.user);
    }

    return data;
  }

  static async sendMagicLink(email: string): Promise<MagicLinkResponse> {
    const response = await apiRequest("POST", "/api/auth/magic-link", {
      email,
    });

    return response.json();
  }

  static async verifyMagicLink(token: string): Promise<LoginResponse> {
    const response = await apiRequest("POST", "/api/auth/verify-magic-link", {
      token,
    });

    const data = await response.json();
    
    if (data.success) {
      this.setToken(data.token);
      this.setUser(data.user);
    }

    return data;
  }

  static async logout(): Promise<void> {
    try {
      await apiRequest("POST", "/api/auth/logout");
    } catch (error) {
      console.error("Logout API error:", error);
    } finally {
      this.removeToken();
    }
  }

  static getAuthHeaders(): Record<string, string> {
    const token = this.getToken();
    return token ? { Authorization: `Bearer ${token}` } : {};
  }
}

// Extend apiRequest to include auth headers
export async function authenticatedRequest(
  method: string,
  url: string,
  data?: unknown
): Promise<Response> {
  const headers = {
    ...AuthService.getAuthHeaders(),
    ...(data ? { "Content-Type": "application/json" } : {}),
  };

  const response = await fetch(url, {
    method,
    headers,
    body: data ? JSON.stringify(data) : undefined,
    credentials: "include",
  });

  // Handle token expiration
  if (response.status === 401) {
    AuthService.removeToken();
    window.location.href = "/login";
    throw new Error("Authentication expired");
  }

  if (!response.ok) {
    const text = (await response.text()) || response.statusText;
    throw new Error(`${response.status}: ${text}`);
  }

  return response;
}
