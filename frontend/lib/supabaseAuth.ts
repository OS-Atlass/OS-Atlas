// Supabase Auth utility functions

import { supabase } from "./supabase"

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL ||
  process.env.NEXT_PUBLIC_API_URL ||
  "http://localhost:4000"

// Token verification cache (30 second TTL)
let tokenVerificationCache: {
  token: string
  result: AuthResponse | null
  expires: number
} | null = null

const TOKEN_CACHE_TTL = 30 * 1000 // 30 seconds

export interface User {
  _id: string
  supabaseId?: string
  githubId?: string
  googleId?: string
  username: string
  avatar: string
  email: string
  provider: "github" | "google" | "local"
  createdAt: string
  updatedAt: string
}

export interface AuthResponse {
  user: User
  valid: boolean
  accessToken?: string
  refreshToken?: string
}

// Get stored token
export function getToken(): string | null {
  if (typeof window === "undefined") return null
  return localStorage.getItem("auth_token")
}

// Get Supabase session
export async function getSupabaseSession() {
  if (!supabase) return null
  const {
    data: { session },
  } = await supabase.auth.getSession()
  return session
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
  localStorage.removeItem("supabase_session")
  console.log("✅ Auth data cleared from localStorage")
}

// Check if user is authenticated
export async function isAuthenticated(): Promise<boolean> {
  if (!supabase) return false
  const session = await getSupabaseSession()
  return !!session
}

// Sign up with email/password
export async function signUpWithEmail(
  email: string,
  password: string,
  username: string
) {
  if (!supabase) {
    throw new Error("Supabase is not configured")
  }

  try {
    // First, create user in Supabase
    const { data: authData, error: authError } = await supabase.auth.signUp({
      email: email.toLowerCase(),
      password,
      options: {
        data: {
          username,
          preferred_username: username,
        },
      },
    })

    if (authError) {
      // Handle rate limiting errors
      if (
        authError.message?.includes("2 seconds") ||
        authError.message?.includes("rate limit") ||
        authError.status === 429 ||
        authError.message?.includes("security purposes") ||
        authError.message?.includes("Too Many Requests")
      ) {
        throw new Error(
          "Too many signup attempts. Please wait a few seconds before trying again."
        )
      }

      // If user already exists in Supabase, try to sign them in automatically
      if (
        authError.message?.includes("already registered") ||
        authError.message?.includes("already exists") ||
        authError.message?.includes("User already registered") ||
        authError.message?.includes(
          "A user with this email address has already been registered"
        )
      ) {
        // Try to sign in with the provided credentials
        console.log("User exists in Supabase, attempting to sign in...")
        const { data: signInData, error: signInError } =
          await supabase.auth.signInWithPassword({
            email: email.toLowerCase(),
            password,
          })

        if (signInError) {
          // Password is wrong or account issue
          throw new Error(
            "An account with this email already exists. Please use the login page to sign in."
          )
        }

        if (signInData.user && signInData.session) {
          // Sign in successful, sync with backend
          const response = await fetch(
            `${API_BASE_URL}/api/supabase-auth/verify-session`,
            {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
              },
              body: JSON.stringify({
                access_token: signInData.session.access_token,
              }),
            }
          )

          const data = await response.json()

          if (response.ok && data.accessToken) {
            // Successfully signed in and synced
            setToken(data.accessToken)
            localStorage.setItem("authProvider", "local")
            if (signInData.session.access_token) {
              localStorage.setItem(
                "supabase_session",
                signInData.session.access_token
              )
            }
            return data
          } else {
            // Backend sync failed, but user exists in Supabase
            throw new Error(
              "Account found but sync failed. Please try logging in."
            )
          }
        }

        throw new Error(
          "An account with this email already exists. Please use the login page to sign in."
        )
      }
      throw new Error(authError.message)
    }

    // If user was successfully created in Supabase, sync with backend
    if (authData.user) {
      // If we have a session, use it to sync
      if (authData.session) {
        const response = await fetch(
          `${API_BASE_URL}/api/supabase-auth/verify-session`,
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              access_token: authData.session.access_token,
            }),
          }
        )

        const data = await response.json()

        if (response.ok && data.accessToken) {
          // Successfully synced to MongoDB
          setToken(data.accessToken)
          localStorage.setItem("authProvider", "local")
          if (authData.session.access_token) {
            localStorage.setItem(
              "supabase_session",
              authData.session.access_token
            )
          }
          return data
        } else {
          // Sync failed, but user exists in Supabase - try fallback
          console.warn(
            "verify-session failed, trying signup endpoint as fallback:",
            data
          )
        }
      }

      // If no session or verify-session failed, use signup endpoint with user ID
      // This will sync the existing Supabase user to MongoDB
      const response = await fetch(`${API_BASE_URL}/api/supabase-auth/signup`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email: email.toLowerCase(),
          password,
          username,
          supabase_user_id: authData.user.id, // Pass the Supabase user ID so backend knows user already exists
        }),
      })

      const data = await response.json()

      if (response.ok && data.accessToken) {
        // Successfully synced to MongoDB
        setToken(data.accessToken)
        localStorage.setItem("authProvider", "local")
        if (authData.session?.access_token) {
          localStorage.setItem(
            "supabase_session",
            authData.session.access_token
          )
        }
        return data
      } else {
        // Sync failed, but user exists in Supabase
        throw new Error(
          data.message ||
            data.error ||
            "Account created but sync failed. Please try logging in."
        )
      }
    }

    // If no user returned but no error, user might already exist
    if (!authData.user) {
      // Check if user exists by trying to sign in
      const { data: signInData, error: signInError } =
        await supabase.auth.signInWithPassword({
          email: email.toLowerCase(),
          password,
        })

      if (signInError) {
        throw new Error(
          "An account with this email already exists. Please try logging in instead."
        )
      }

      if (signInData.user && signInData.session) {
        // User exists, sync with backend and return
        const response = await fetch(
          `${API_BASE_URL}/api/supabase-auth/verify-session`,
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              access_token: signInData.session.access_token,
            }),
          }
        )

        const data = await response.json()

        if (response.ok && data.accessToken) {
          setToken(data.accessToken)
          localStorage.setItem("authProvider", "local")
          if (signInData.session.access_token) {
            localStorage.setItem(
              "supabase_session",
              signInData.session.access_token
            )
          }
          return data
        }
      }

      throw new Error(
        "An account with this email already exists. Please try logging in instead."
      )
    }

    // This code should never be reached if authData.user exists (handled above)
    // But keeping as a safety fallback
    throw new Error(
      "Unexpected error: User creation completed but no user data returned"
    )
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error)
    console.error("Signup error:", error)
    throw new Error(errorMessage)
  }
}

// Sign in with email/password
export async function signInWithEmail(email: string, password: string) {
  if (!supabase) {
    throw new Error("Supabase is not configured")
  }

  try {
    // Authenticate with Supabase
    const { data: authData, error: authError } =
      await supabase.auth.signInWithPassword({
        email: email.toLowerCase(),
        password,
      })

    // If email not confirmed, use backend to auto-confirm and login
    if (
      authError &&
      (authError.message?.includes("Email not confirmed") ||
        authError.message?.includes("email_not_confirmed"))
    ) {
      // Use backend login endpoint which will auto-confirm email
      const response = await fetch(`${API_BASE_URL}/api/supabase-auth/login`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email: email.toLowerCase(),
          password,
        }),
      })

      const data = await response.json()

      if (response.ok && data.accessToken) {
        // Successfully logged in via backend (which auto-confirmed email)
        setToken(data.accessToken)
        localStorage.setItem("authProvider", "local")
        if (data.supabaseSession?.access_token) {
          localStorage.setItem(
            "supabase_session",
            data.supabaseSession.access_token
          )
          // Also set the session in Supabase client so getSupabaseSession() can find it
          if (supabase) {
            await supabase.auth.setSession({
              access_token: data.supabaseSession.access_token,
              refresh_token: data.supabaseSession.refresh_token || "",
            })
          }
        }
        return data
      } else {
        throw new Error(data.error || data.message || "Login failed")
      }
    }

    if (authError) {
      throw new Error(authError.message)
    }

    if (!authData.user || !authData.session) {
      throw new Error("Authentication failed")
    }

    // Sync with our backend/MongoDB
    const response = await fetch(`${API_BASE_URL}/api/supabase-auth/login`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        email: email.toLowerCase(),
        password,
      }),
    })

    const data = await response.json()

    if (!response.ok) {
      throw new Error(data.error || "Login failed")
    }

    // Store tokens
    if (data.accessToken) {
      setToken(data.accessToken)
      localStorage.setItem("authProvider", "local")
      // Use Supabase session from backend response, or from frontend authData
      const supabaseAccessToken =
        data.supabaseSession?.access_token || authData.session?.access_token
      const supabaseRefreshToken =
        data.supabaseSession?.refresh_token || authData.session?.refresh_token

      if (supabaseAccessToken) {
        localStorage.setItem("supabase_session", supabaseAccessToken)
        // Also set the session in Supabase client so getSupabaseSession() can find it
        if (supabase && supabaseRefreshToken) {
          await supabase.auth.setSession({
            access_token: supabaseAccessToken,
            refresh_token: supabaseRefreshToken,
          })
        }
      }
    }

    return data
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error)
    console.error("Login error:", error)
    throw new Error(errorMessage)
  }
}

// Sign in with OAuth (GitHub/Google)
export async function signInWithOAuth(
  provider: "github" | "google",
  isSignup: boolean = false
) {
  if (!supabase) {
    throw new Error("Supabase is not configured")
  }

  try {
    // Store in localStorage to track if this is signup or login
    // This is more reliable than query params which might not be preserved
    localStorage.setItem("oauth_flow_type", isSignup ? "signup" : "login")

    // Add a parameter to indicate if this is signup or login (as backup)
    const redirectTo = `${window.location.origin}/auth/callback?${isSignup ? "signup=true" : "login=true"}`

    const { data, error } = await supabase.auth.signInWithOAuth({
      provider,
      options: {
        redirectTo,
      },
    })

    if (error) {
      throw new Error(error.message)
    }

    // Redirect to OAuth provider
    if (data.url) {
      window.location.href = data.url
    }
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error)
    console.error("OAuth error:", error)
    throw new Error(errorMessage)
  }
}

// Verify token with backend
export async function verifyToken(): Promise<AuthResponse | null> {
  const token = getToken()
  if (!token) return null

  // Check cache first
  if (
    tokenVerificationCache &&
    tokenVerificationCache.token === token &&
    tokenVerificationCache.expires > Date.now()
  ) {
    return tokenVerificationCache.result
  }

  try {
    // First try to use Supabase session if available
    const session = await getSupabaseSession()
    if (session && session.access_token) {
      // Verify with our backend using Supabase session
      const response = await fetch(
        `${API_BASE_URL}/api/supabase-auth/verify-session`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            access_token: session.access_token,
          }),
        }
      )

      if (response.ok) {
        const data: AuthResponse = await response.json()
        // Update stored token if a new one was returned
        if (data.accessToken) {
          setToken(data.accessToken)
        }
        // Cache the result
        tokenVerificationCache = {
          token,
          result: data,
          expires: Date.now() + TOKEN_CACHE_TTL,
        }
        return data
      }

      // If verify-session fails, fall through to try backend token verification
      if (response.status === 429) {
        throw new Error("429 Too Many Requests")
      }
    }

    // Fallback: Try to verify using stored Supabase session from localStorage
    const storedSupabaseSession = localStorage.getItem("supabase_session")
    if (storedSupabaseSession) {
      try {
        const response = await fetch(
          `${API_BASE_URL}/api/supabase-auth/verify-session`,
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              access_token: storedSupabaseSession,
            }),
          }
        )

        if (response.ok) {
          const data: AuthResponse = await response.json()
          // Update stored token if a new one was returned
          if (data.accessToken) {
            setToken(data.accessToken)
          }
          // Cache the result
          tokenVerificationCache = {
            token,
            result: data,
            expires: Date.now() + TOKEN_CACHE_TTL,
          }
          return data
        }
      } catch (err) {
        // Continue to try backend token verification
        console.warn(
          "Supabase session verification failed, trying backend token:",
          err
        )
      }
    }

    // Last resort: Try to verify backend JWT token directly
    // This would require a new endpoint, but for now, if we have a token but no Supabase session,
    // we should try to get the user from the backend using the token
    // For now, return null and let the user re-authenticate
    console.warn("No Supabase session available for verification")
    return null
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error)
    if (
      errorMessage.includes("429") ||
      errorMessage.includes("Too Many Requests")
    ) {
      throw error
    }
    console.error("Token verification failed:", error)
    // Don't remove token on verification failure - might be temporary
    return null
  }
}

// Logout
export async function logout(): Promise<void> {
  const token = getToken()

  // Clear token verification cache
  tokenVerificationCache = null

  try {
    // Logout from Supabase
    if (supabase) {
      await supabase.auth.signOut()
    }

    // Logout from backend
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

// Get OAuth URLs (for Supabase)
export function getGitHubAuthUrl(): string {
  return "#" // Will be handled by signInWithOAuth
}

export function getGoogleAuthUrl(): string {
  return "#" // Will be handled by signInWithOAuth
}
