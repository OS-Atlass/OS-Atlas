// Supabase Auth utility functions
//
// ⚠️ SECURITY CONSIDERATIONS:
// - Tokens are stored in localStorage, which is vulnerable to XSS attacks
// - For production, consider migrating to:
//   1. HttpOnly, secure, sameSite cookies for authentication tokens
//   2. Short-lived access tokens with refresh handled server-side
//   3. Implement strict CSP headers, input/output encoding, avoid innerHTML usage
// - Current implementation requires XSS hardening throughout the application
//
// See: https://owasp.org/www-community/vulnerabilities/Cross-site_Scripting_(XSS)
// See: https://cheatsheetseries.owasp.org/cheatsheets/HTML5_Security_Cheat_Sheet.html

import { supabase } from "./supabase"
import { logger } from "./logger"

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL ||
  process.env.NEXT_PUBLIC_API_URL ||
  "https://os-atlas-backend-689708011722.us-central1.run.app"

// Token verification cache (60 second TTL)
let tokenVerificationCache: {
  token: string
  result: AuthResponse | null
  expires: number
} | null = null

const TOKEN_CACHE_TTL = 60 * 1000 // 60 seconds

// Circuit breaker for verification requests
// eslint-disable-next-line prefer-const
let verificationCircuitBreaker = {
  failures: 0,
  lastFailure: 0,
  isOpen: false,
  openUntil: 0,
}

const MAX_FAILURES = 3
const CIRCUIT_BREAKER_TIMEOUT = 120000 // 2 minutes

// Global request deduplication
const pendingRequests = new Map<string, Promise<unknown>>()

function deduplicateRequest<T>(
  key: string,
  requestFn: () => Promise<T>
): Promise<T> {
  if (pendingRequests.has(key)) {
    // Deduplicated request - key intentionally not logged to avoid token leakage
    return pendingRequests.get(key)! as Promise<T>
  }

  const promise = requestFn().finally(() => {
    pendingRequests.delete(key)
  })

  pendingRequests.set(key, promise)
  return promise
}

// Rate limiting utilities - prevents rapid consecutive requests
const RATE_LIMIT_KEY = "supabase_auth_rate_limit"
const MIN_REQUEST_INTERVAL = 5000 // 5 seconds minimum between requests
const BASE_BLOCK_DURATION = 60000 // 60 seconds base block after rate limit error

interface RateLimitState {
  lastRequestTime: number
  consecutiveFailures: number
  blockedUntil?: number
  lastRateLimitTime?: number // Track when we last got rate limited
}

function getRateLimitState(): RateLimitState {
  if (typeof window === "undefined") {
    return { lastRequestTime: 0, consecutiveFailures: 0 }
  }

  try {
    const stored = localStorage.getItem(RATE_LIMIT_KEY)
    if (stored) {
      const state = JSON.parse(stored) as RateLimitState
      // Clear expired block
      if (state.blockedUntil && state.blockedUntil < Date.now()) {
        return {
          lastRequestTime: state.lastRequestTime,
          consecutiveFailures: 0,
        }
      }
      return state
    }
  } catch {
    // Silently handle rate limit state read errors
  }

  return { lastRequestTime: 0, consecutiveFailures: 0 }
}

function setRateLimitState(state: RateLimitState): void {
  if (typeof window === "undefined") return

  try {
    localStorage.setItem(RATE_LIMIT_KEY, JSON.stringify(state))
  } catch {
    // Silently handle rate limit state save errors
  }
}

function clearRateLimitState(): void {
  if (typeof window === "undefined") return
  localStorage.removeItem(RATE_LIMIT_KEY)
}

function calculateBlockDuration(failures: number): number {
  // Block for increasing duration: 60s, 120s, 180s, etc.
  // This prevents repeated attempts after rate limiting
  return BASE_BLOCK_DURATION * failures
}

async function waitForRateLimit(): Promise<void> {
  const state = getRateLimitState()
  const now = Date.now()

  // Check if we're blocked
  if (state.blockedUntil && state.blockedUntil > now) {
    const waitTime = state.blockedUntil - now
    throw new Error(
      `Too many signup attempts. Please wait ${Math.ceil(waitTime / 1000)} seconds before trying again.`
    )
  }

  // If we were recently rate limited, enforce a cooldown (reduced from 30s to 10s)
  // This allows legitimate retries after a reasonable wait
  if (state.lastRateLimitTime) {
    const timeSinceLastRateLimit = now - state.lastRateLimitTime
    // Enforce at least 10 seconds after a rate limit error (reduced from 30s)
    if (timeSinceLastRateLimit < 10000) {
      const waitTime = 10000 - timeSinceLastRateLimit
      await new Promise((resolve) => setTimeout(resolve, waitTime))
      // Don't throw error, just wait and continue
    }
  }

  // Check minimum interval
  const timeSinceLastRequest = now - state.lastRequestTime
  if (timeSinceLastRequest < MIN_REQUEST_INTERVAL) {
    const waitTime = MIN_REQUEST_INTERVAL - timeSinceLastRequest
    await new Promise((resolve) => setTimeout(resolve, waitTime))
  }
}

function recordRateLimitError(): void {
  const state = getRateLimitState()
  const newFailures = state.consecutiveFailures + 1
  const now = Date.now()

  // Block for increasing duration based on consecutive failures
  // After retries are exhausted, block for a longer period
  const blockDuration = calculateBlockDuration(newFailures)
  const blockedUntil = now + blockDuration

  setRateLimitState({
    lastRequestTime: now,
    consecutiveFailures: newFailures,
    blockedUntil,
    lastRateLimitTime: now, // Track when we got rate limited
  })
}

function recordSuccess(): void {
  setRateLimitState({
    lastRequestTime: Date.now(),
    consecutiveFailures: 0,
    // Keep lastRateLimitTime to enforce cooldown even after success
    // This prevents immediate retries after a successful signup following rate limits
  })
}

export interface User {
  _id: string
  supabaseId?: string
  isMentor?: boolean
  githubId?: string
  googleId?: string
  username: string
  fullName?: string
  avatar: string
  email: string
  provider: "github" | "google" | "local"
  createdAt: string
  updatedAt: string
  trialStartDate?: string | Date
  trialEndDate?: string | Date
  trialUsed?: boolean
  firstLogin?: boolean
  subscriptionPlan?: "free" | "pro" | "premium"
  subscriptionStatus?: "active" | "pending" | "cancelled" | "expired"
  subscriptionExpiry?: string | Date
}

export interface AuthResponse {
  user: User
  valid: boolean
  cached?: boolean // Indicates this is unverified cached data
  accessToken?: string
  refreshToken?: string
  trialJustGranted?: boolean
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
// ⚠️ SECURITY WARNING: Storing tokens in localStorage is vulnerable to XSS attacks.
// For production, consider migrating to httpOnly cookies with server-side token management.
// Ensure XSS hardening: CSP headers, strict input/output encoding, avoid innerHTML usage.
export function setToken(token: string): void {
  if (typeof window === "undefined") return
  localStorage.setItem("auth_token", token)
}

// Remove token
export function removeToken(): void {
  if (typeof window === "undefined") return
  localStorage.removeItem("auth_token")
  localStorage.removeItem("authProvider")
  localStorage.removeItem("user")
  localStorage.removeItem("supabase_session")
}

// Check if user is authenticated
export async function isAuthenticated(): Promise<boolean> {
  if (!supabase) return false
  const session = await getSupabaseSession()
  return !!session
}

// Sign up with email/password with rate limiting
// Uses backend API endpoint to avoid Supabase frontend rate limiting
export async function signUpWithEmail(
  email: string,
  password: string,
  username: string
): Promise<{ accessToken: string; user: User; refreshToken?: string }> {
  // Check rate limits before making request
  try {
    await waitForRateLimit()
  } catch (rateLimitError) {
    // Re-throw rate limit errors immediately
    throw rateLimitError
  }

  try {
    // Use backend API endpoint instead of calling Supabase directly
    // This uses the Admin API which has higher rate limits
    const response = await fetch(`${API_BASE_URL}/api/supabase-auth/signup`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        email: email.toLowerCase(),
        password,
        username,
      }),
    })

    const data = await response.json()

    // If backend signup succeeded, return the data
    if (response.ok && data.accessToken) {
      recordSuccess() // Record success and clear rate limit state
      // ⚠️ SECURITY: Tokens stored in localStorage are vulnerable to XSS.
      // Consider httpOnly cookies for production (requires backend support).
      setToken(data.accessToken)
      localStorage.setItem("authProvider", "local")
      if (data.supabaseSession?.access_token) {
        localStorage.setItem(
          "supabase_session",
          data.supabaseSession.access_token
        )
      }
      return data
    }

    // If backend signup failed, handle the error
    if (!response.ok) {
      const errorMessage =
        data.error ||
        data.message ||
        `Signup failed with status ${response.status}`

      // Handle rate limiting from backend
      if (
        response.status === 429 ||
        errorMessage.includes("429") ||
        errorMessage.includes("rate limit")
      ) {
        recordRateLimitError()
        const currentState = getRateLimitState()
        const waitTime = currentState.blockedUntil
          ? Math.ceil((currentState.blockedUntil - Date.now()) / 1000)
          : 60

        throw new Error(
          `Too many signup attempts. Please wait ${waitTime} seconds before trying again.`
        )
      }

      throw new Error(errorMessage)
    }

    // If we reach here, something unexpected happened
    throw new Error("Unexpected response from backend signup endpoint")
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error)

    // Check if this is a network/fetch error that might contain 429
    let isNetwork429 = false
    if (error && typeof error === "object") {
      const errorStr = JSON.stringify(error)
      if (errorStr.includes("429") || errorStr.includes("Too Many Requests")) {
        isNetwork429 = true
      }
    }

    // Handle rate limit errors
    const isRateLimitError =
      errorMessage.includes("429") ||
      errorMessage.includes("Too Many Requests") ||
      errorMessage.includes("rate limit") ||
      errorMessage.includes("wait") ||
      isNetwork429

    if (isRateLimitError && !errorMessage.includes("Please wait")) {
      // Rate limit error not yet formatted for user - format it
      const currentState = getRateLimitState()
      const waitTime = currentState.blockedUntil
        ? Math.ceil((currentState.blockedUntil - Date.now()) / 1000)
        : 60

      throw new Error(
        `Too many signup attempts. Please wait ${waitTime} seconds before trying again.`
      )
    }

    // Re-throw error as-is (already formatted)
    if (error instanceof Error) {
      throw error
    }
    throw new Error(errorMessage || "Unknown signup error occurred")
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
        // ⚠️ SECURITY: Tokens stored in localStorage are vulnerable to XSS.
        // Consider httpOnly cookies for production (requires backend support).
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

    // Store tokens and user immediately
    // ⚠️ SECURITY: Tokens stored in localStorage are vulnerable to XSS.
    // Consider httpOnly cookies for production (requires backend support).
    if (data.accessToken) {
      setToken(data.accessToken)
      localStorage.setItem("authProvider", "local")

      // Store user immediately if returned from backend
      if (data.user) {
        localStorage.setItem("user", JSON.stringify(data.user))
      }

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

    // Ensure we use the current origin (localhost for local dev, production domain for prod)
    // Force localhost if running on localhost to prevent Supabase from using production Site URL
    const currentOrigin = window.location.origin
    const isLocalhost =
      currentOrigin.includes("localhost") || currentOrigin.includes("127.0.0.1")

    // Use explicit localhost URL when running locally, otherwise use current origin
    const redirectOrigin = isLocalhost ? "http://localhost:3000" : currentOrigin

    const redirectTo = `${redirectOrigin}/auth/callback?${isSignup ? "signup=true" : "login=true"}`

    console.log(
      "OAuth redirectTo:",
      redirectTo,
      "Current origin:",
      currentOrigin,
      "Is localhost:",
      isLocalhost
    )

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
    throw new Error(errorMessage)
  }
}

// Verify token with backend
export async function verifyToken(): Promise<AuthResponse | null> {
  const token = getToken()
  if (!token) return null

  // Deduplicate verification requests
  const deduplicationKey = `verify-token-${token?.substring(0, 20)}`
  return deduplicateRequest(deduplicationKey, async () => {
    return _verifyTokenInternal(token)
  })
}

// Internal verification function
async function _verifyTokenInternal(
  token: string
): Promise<AuthResponse | null> {
  // Check circuit breaker
  const now = Date.now()
  if (
    verificationCircuitBreaker.isOpen &&
    now < verificationCircuitBreaker.openUntil
  ) {
    console.log("⚠️ Verification circuit breaker is open, using cached data")
    const cachedUser = localStorage.getItem("user")
    if (cachedUser) {
      try {
        const parsedUser = JSON.parse(cachedUser)
        return {
          user: parsedUser,
          valid: false,
          cached: true,
        }
      } catch {
        return null
      }
    }
    return null
  }

  // Reset circuit breaker if timeout has passed
  if (
    verificationCircuitBreaker.isOpen &&
    now >= verificationCircuitBreaker.openUntil
  ) {
    verificationCircuitBreaker.isOpen = false
    verificationCircuitBreaker.failures = 0
  }

  // Check cache first
  if (
    tokenVerificationCache &&
    tokenVerificationCache.token === token &&
    tokenVerificationCache.expires > Date.now()
  ) {
    console.log("✅ Using cached verification result")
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
        // Increment circuit breaker failures
        verificationCircuitBreaker.failures++
        verificationCircuitBreaker.lastFailure = Date.now()
        if (verificationCircuitBreaker.failures >= MAX_FAILURES) {
          verificationCircuitBreaker.isOpen = true
          verificationCircuitBreaker.openUntil =
            Date.now() + CIRCUIT_BREAKER_TIMEOUT
          console.log(
            "🚨 Verification circuit breaker opened due to rate limiting"
          )
        }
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
          // Reset circuit breaker on success
          verificationCircuitBreaker.failures = 0
          verificationCircuitBreaker.isOpen = false
          // Cache the result
          tokenVerificationCache = {
            token,
            result: data,
            expires: Date.now() + TOKEN_CACHE_TTL,
          }
          return data
        }
      } catch {
        // Continue to try backend token verification
      }
    }

    // Last resort: Try to verify using cookie-based auth (for regular JWT login)
    // Check if we have user in localStorage with "local" provider
    const authProvider = localStorage.getItem("authProvider")
    const cachedUser = localStorage.getItem("user")

    if (authProvider === "local") {
      try {
        // Try to verify using cookie-based endpoint (cookies are sent automatically)
        const response = await fetch(`${API_BASE_URL}/api/auth/verify`, {
          method: "GET",
          credentials: "include", // Important: send cookies
        })

        if (response.ok) {
          const data: AuthResponse = await response.json()
          // Update cached user if verification succeeded
          if (data.user) {
            localStorage.setItem("user", JSON.stringify(data.user))
          }
          // Cache the result
          tokenVerificationCache = {
            token: "cookie-based",
            result: data,
            expires: Date.now() + TOKEN_CACHE_TTL,
          }
          return data
        } else if (cachedUser) {
          // If verification fails and we have cached user, return with a flag
          // indicating this is unverified cached data
          try {
            const parsedUser = JSON.parse(cachedUser)
            return {
              user: parsedUser,
              valid: false,
              cached: true,
            }
          } catch {
            // Ignore parse errors
          }
        }
      } catch (error) {
        console.error("Cookie-based verification failed:", error)
        // If verification fails and we have cached user, return with a flag
        // indicating this is unverified cached data
        if (cachedUser) {
          try {
            const parsedUser = JSON.parse(cachedUser)
            return {
              user: parsedUser,
              valid: false,
              cached: true,
            }
          } catch {
            // Ignore parse errors
          }
        }
      }
    }

    return null
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error)
    if (
      errorMessage.includes("429") ||
      errorMessage.includes("Too Many Requests")
    ) {
      throw error
    }
    // Don't remove token on verification failure - might be temporary
    return null
  }
}

// Logout
export async function logout(): Promise<void> {
  const token = getToken()

  // Clear token verification cache immediately
  tokenVerificationCache = null

  // Clear local data immediately for instant UI response
  removeToken()
  clearRateLimitState()

  // Perform server-side cleanup in background (non-blocking)
  Promise.allSettled([
    // Logout from Supabase in background
    supabase ? supabase.auth.signOut() : Promise.resolve(),
    // Logout from backend in background
    fetch(`${API_BASE_URL}/api/auth/logout`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
      },
      signal: AbortSignal.timeout(3000), // 3 second timeout
    }).catch(() => {
      // Silently handle logout errors - user is already logged out locally
    }),
  ])
    .then(() => {
      logger.debug("✅ Background logout cleanup completed")
    })
    .catch(() => {
      // Ignore background cleanup errors
      logger.debug(
        "⚠️ Background logout cleanup had some errors (user still logged out)"
      )
    })
}

// Export clearRateLimitState for external use if needed
export { clearRateLimitState }

// Get OAuth URLs (for Supabase)
export function getGitHubAuthUrl(): string {
  return "#" // Will be handled by signInWithOAuth
}

export function getGoogleAuthUrl(): string {
  return "#" // Will be handled by signInWithOAuth
}
// Forgot password - request OTP
export async function forgotPassword(email: string): Promise<{
  message: string
}> {
  // Add timeout to prevent hanging
  const controller = new AbortController()
  const timeoutId = setTimeout(() => controller.abort(), 30000) // 30 second timeout

  try {
    const response = await fetch(
      `${API_BASE_URL}/api/supabase-auth/forgot-password`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ email: email.toLowerCase() }),
        signal: controller.signal,
      }
    )

    clearTimeout(timeoutId)

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}))
      throw new Error(
        errorData.error ||
          errorData.message ||
          "Failed to send password reset OTP"
      )
    }

    const data = await response.json()
    return { message: data.message || "OTP has been sent to your email" }
  } catch (error: unknown) {
    clearTimeout(timeoutId)
    const errorObj = error as { name?: string; message?: string }
    if (errorObj.name === "AbortError") {
      throw new Error(
        "Request timed out. Please check your connection and try again."
      )
    }
    throw error
  }
}

// Verify OTP
export async function verifyOTP(
  email: string,
  otp: string
): Promise<{ message: string; verified: boolean }> {
  const response = await fetch(`${API_BASE_URL}/api/supabase-auth/verify-otp`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ email: email.toLowerCase(), otp }),
  })

  const data = await response.json()

  if (!response.ok) {
    throw new Error(data.error || data.message || "Failed to verify OTP")
  }

  return data
}

// Reset password with OTP
export async function resetPassword(
  email: string,
  otp: string,
  newPassword: string
): Promise<{ message: string }> {
  const response = await fetch(
    `${API_BASE_URL}/api/supabase-auth/reset-password`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        email: email.toLowerCase(),
        otp,
        newPassword,
      }),
    }
  )

  const data = await response.json()

  if (!response.ok) {
    const errorMessage =
      data.error || data.message || "Failed to reset password"
    if (data.details && Array.isArray(data.details)) {
      throw new Error(`${errorMessage}: ${data.details.join(", ")}`)
    }
    throw new Error(errorMessage)
  }

  return data
}
