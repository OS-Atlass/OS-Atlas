// Auth utility functions

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";

export interface User {
  _id: string;
  githubId?: string;
  googleId?: string;
  username: string;
  avatar: string;
  email: string;
  provider: "github" | "google" | "local";
  createdAt: string;
  updatedAt: string;
  isEmailVerified?: boolean;
}

export interface AuthResponse {
  user: User;
  valid: boolean;
}

export interface SignupResponse {
  message: string;
  user: User;
  accessToken: string;
  refreshToken: string;
}

export interface LoginResponse {
  message: string;
  user: User;
  accessToken: string;
  refreshToken: string;
}

export interface ErrorResponse {
  error: string;
  details?: string[];
  message?: string;
}

// Get stored token
export function getToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem("token");
}

// Get stored refresh token
export function getRefreshToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem("refreshToken");
}

// Set token
export function setToken(token: string): void {
  if (typeof window === "undefined") return;
  localStorage.setItem("token", token);
}

// Set refresh token
export function setRefreshToken(token: string): void {
  if (typeof window === "undefined") return;
  localStorage.setItem("refreshToken", token);
}

// Remove token
export function removeToken(): void {
  if (typeof window === "undefined") return;
  localStorage.removeItem("token");
  localStorage.removeItem("refreshToken");
  localStorage.removeItem("authProvider");
}

// Check if user is authenticated
export function isAuthenticated(): boolean {
  return getToken() !== null;
}

// Verify token with backend
export async function verifyToken(): Promise<AuthResponse | null> {
  const token = getToken();
  if (!token) return null;

  try {
    const response = await fetch(`${API_BASE_URL}/api/auth/verify`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    if (!response.ok) {
      removeToken();
      return null;
    }

    const data: AuthResponse = await response.json();
    return data;
  } catch (error) {
    console.error("Token verification failed:", error);
    removeToken();
    return null;
  }
}

// Logout
export async function logout(): Promise<void> {
  const token = getToken();
  
  try {
    await fetch(`${API_BASE_URL}/api/auth/logout`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
  } catch (error) {
    console.error("Logout error:", error);
  } finally {
    removeToken();
  }
}

// Signup with email and password
export async function signup(
  email: string,
  password: string,
  username: string
): Promise<SignupResponse> {
  const response = await fetch(`${API_BASE_URL}/api/auth/signup`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ email, password, username }),
  });

  const data = await response.json();

  if (!response.ok) {
    throw data as ErrorResponse;
  }

  // Store tokens
  setToken(data.accessToken);
  setRefreshToken(data.refreshToken);
  
  return data as SignupResponse;
}

// Login with email and password
export async function login(
  email: string,
  password: string
): Promise<LoginResponse> {
  const response = await fetch(`${API_BASE_URL}/api/auth/login`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ email, password }),
  });

  const data = await response.json();

  if (!response.ok) {
    throw data as ErrorResponse;
  }

  // Store tokens
  setToken(data.accessToken);
  setRefreshToken(data.refreshToken);
  
  return data as LoginResponse;
}

// Forgot password
export async function forgotPassword(email: string): Promise<{ message: string }> {
  const response = await fetch(`${API_BASE_URL}/api/auth/forgot-password`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ email }),
  });

  const data = await response.json();

  if (!response.ok) {
    throw data as ErrorResponse;
  }

  return data;
}

// Reset password
export async function resetPassword(
  token: string,
  newPassword: string
): Promise<{ message: string }> {
  const response = await fetch(`${API_BASE_URL}/api/auth/reset-password`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ token, newPassword }),
  });

  const data = await response.json();

  if (!response.ok) {
    throw data as ErrorResponse;
  }

  return data;
}

// Change password (authenticated users)
export async function changePassword(
  currentPassword: string,
  newPassword: string
): Promise<{ message: string; accessToken: string; refreshToken: string }> {
  const token = getToken();
  
  if (!token) {
    throw { error: "Not authenticated" } as ErrorResponse;
  }

  const response = await fetch(`${API_BASE_URL}/api/auth/change-password`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ currentPassword, newPassword }),
  });

  const data = await response.json();

  if (!response.ok) {
    throw data as ErrorResponse;
  }

  // Update tokens
  setToken(data.accessToken);
  setRefreshToken(data.refreshToken);

  return data;
}

// Refresh access token
export async function refreshAccessToken(): Promise<{
  accessToken: string;
  refreshToken: string;
  message: string;
}> {
  const refreshToken = getRefreshToken();

  if (!refreshToken) {
    throw { error: "No refresh token available" } as ErrorResponse;
  }

  const response = await fetch(`${API_BASE_URL}/api/auth/refresh`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ refreshToken }),
  });

  const data = await response.json();

  if (!response.ok) {
    removeToken(); // Clear invalid tokens
    throw data as ErrorResponse;
  }

  // Update tokens
  setToken(data.accessToken);
  setRefreshToken(data.refreshToken);

  return data;
}

// Get OAuth URLs
export function getGitHubAuthUrl(): string {
  return `${API_BASE_URL}/api/auth/github`;
}

export function getGoogleAuthUrl(): string {
  return `${API_BASE_URL}/api/auth/google`;
}

