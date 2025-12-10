// Auth utility functions

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL ||
  process.env.NEXT_PUBLIC_API_URL ||
  "https://os-atlas-backend-689708011722.us-central1.run.app"

export interface User {
  _id: string
  githubId?: string
  googleId?: string
  username: string
  avatar: string
  email: string
  provider: "github" | "google"
  createdAt: string
  updatedAt: string
}

export interface AuthResponse {
  user: User
  valid: boolean
}

// Get stored token
export function getToken(): string | null {
  if (typeof window === "undefined") return null
  return localStorage.getItem("auth_token")
}

// Set token
export function setToken(token: string): void {
  if (typeof window === "undefined") return
  localStorage.setItem("auth_token", token)
  console.log("✅ Token stored with key 'auth_token'")
}

// Remove token
export function removeToken(): void {
  if (typeof window === "undefined") return
  localStorage.removeItem("auth_token")
  localStorage.removeItem("authProvider")
  localStorage.removeItem("user")
  console.log("✅ Auth data cleared from localStorage")
}

// Check if user is authenticated
export function isAuthenticated(): boolean {
  return getToken() !== null
}

// Verify token with backend
export async function verifyToken(): Promise<AuthResponse | null> {
  const token = getToken()
  if (!token) return null

  try {
    const response = await fetch(`${API_BASE_URL}/api/auth/verify`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    })

    if (!response.ok) {
      // Don't clear token on 429 (rate limit) - let AuthContext handle it
      if (response.status === 429) {
        throw new Error("429 Too Many Requests")
      }
      removeToken()
      return null
    }

    const data: AuthResponse = await response.json()
    return data
  } catch (error) {
    // Re-throw 429 errors so AuthContext can handle them gracefully
    const errorMessage = error instanceof Error ? error.message : String(error)
    if (
      errorMessage.includes("429") ||
      errorMessage.includes("Too Many Requests")
    ) {
      throw error
    }
    console.error("Token verification failed:", error)
    removeToken()
    return null
  }
}

// Logout
export async function logout(): Promise<void> {
  const token = getToken()

  try {
    await fetch(`${API_BASE_URL}/api/auth/logout`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
      },
    })
  } catch (error) {
    console.error("Logout error:", error)
  } finally {
    removeToken()
  }
}

// Get OAuth URLs
export function getGitHubAuthUrl(): string {
  return `${API_BASE_URL}/api/auth/github`
}

export function getGoogleAuthUrl(): string {
  return `${API_BASE_URL}/api/auth/google`
}
