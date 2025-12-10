"use client"

import { useEffect, Suspense } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { supabase } from "@/lib/supabase"
import { setToken } from "@/lib/auth"
import { backgroundPrefetchStatistics } from "@/lib/statisticsPrefetch"
import { backgroundPrefetchWishlist } from "@/lib/wishlistPrefetch"
import { backgroundPrefetchShowcase } from "@/lib/showcasePrefetch"
import { backgroundPrefetchOrganizations } from "@/lib/organizationsPrefetch"
import { backgroundPrefetchAnalytics } from "@/lib/analyticsPrefetch"
import { backgroundPrefetchAlerts } from "@/lib/alertsPrefetch"
import { backgroundPrefetchComparisons } from "@/lib/comparisonPrefetch"
import { backgroundPrefetchDashboardStats } from "@/lib/dashboardPrefetch"

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL ||
  process.env.NEXT_PUBLIC_API_URL ||
  "https://os-atlas-backend-689708011722.us-central1.run.app"

function AuthCallbackContent() {
  const router = useRouter()
  const searchParams = useSearchParams()

  const validateRedirectPath = (path: string | null): string => {
    if (!path) {
      return "/dashboard"
    }

    // Ensure it's a relative path: starts with '/' and doesn't start with '//' or contain '://'
    if (
      path.startsWith("/") &&
      !path.startsWith("//") &&
      !path.includes("://")
    ) {
      // Check for double slashes after the first character
      if (path.substring(1).includes("//")) {
        return "/dashboard"
      }
      return path
    }

    // Invalid path, return default
    return "/dashboard"
  }

  useEffect(() => {
    const handleSupabaseCallback = async () => {
      if (!supabase) {
        router.push("/login?error=supabase_not_configured")
        return
      }

      try {
        // Check localStorage first (more reliable than query params)
        const oauthFlowType = localStorage.getItem("oauth_flow_type")
        // Clear it after reading
        if (oauthFlowType) {
          localStorage.removeItem("oauth_flow_type")
        }

        // Fallback to query parameters if localStorage not available
        const isSignupParam = searchParams.get("signup") === "true"

        // Determine if this is signup or login
        const isSignup = oauthFlowType === "signup" || isSignupParam
        // If signup is explicitly true, it's signup. Otherwise, assume it's login
        const isLogin = !isSignup

        console.log(
          "OAuth callback - oauthFlowType:",
          oauthFlowType,
          "isSignup:",
          isSignup,
          "isLogin:",
          isLogin,
          "query params:",
          Array.from(searchParams.entries())
        )

        // Check for errors in query parameters first (Supabase may return errors here)
        const queryError = searchParams.get("error")
        const errorCode = searchParams.get("error_code")
        const errorDescription = searchParams.get("error_description")

        if (queryError) {
          console.error("OAuth error in query parameters:", {
            error: queryError,
            errorCode,
            errorDescription,
          })
          
          // Provide a user-friendly error message
          let errorMessage = "An error occurred during authentication."
          if (errorDescription) {
            // Decode the error description
            const decodedDescription = decodeURIComponent(errorDescription)
            if (decodedDescription.includes("Unable to exchange external code")) {
              errorMessage = "The authentication code has expired or already been used. Please try logging in again."
            } else {
              errorMessage = decodedDescription
            }
          } else if (queryError === "server_error") {
            errorMessage = "A server error occurred during authentication. Please try again."
          }
          
          router.push(
            `/login?error=${encodeURIComponent(queryError)}&message=${encodeURIComponent(errorMessage)}`
          )
          return
        }

        // Handle Supabase OAuth callback - check URL hash first
        const hashParams = new URLSearchParams(
          window.location.hash.substring(1)
        )
        const hashAccessToken = hashParams.get("access_token")
        const hashError = hashParams.get("error")

        if (hashError) {
          console.error("OAuth error in URL hash:", hashError)
          router.push(`/login?error=${encodeURIComponent(hashError)}`)
          return
        }

        // Try to get session from Supabase
        let session = null
        let accessToken = hashAccessToken

        if (!accessToken) {
          const {
            data: { session: supabaseSession },
            error: sessionError,
          } = await supabase.auth.getSession()

          if (sessionError) {
            console.error("Supabase getSession error:", sessionError)
            router.push(
              `/login?error=${encodeURIComponent(sessionError.message)}`
            )
            return
          }

          if (supabaseSession) {
            session = supabaseSession
            accessToken = supabaseSession.access_token
          }
        }

        if (!accessToken) {
          console.error("No access token found")
          router.push("/login?error=no_access_token")
          return
        }

        // Exchange Supabase token for our backend token
        try {
          console.log("Sending verify-session request with isLogin:", isLogin)
          console.log("API_BASE_URL:", API_BASE_URL)

          // Add a small delay to prevent rapid requests
          await new Promise((resolve) => setTimeout(resolve, 1000))

          // First check if backend is reachable
          try {
            const healthCheck = await fetch(`${API_BASE_URL}/health`, {
              method: "GET",
              signal: AbortSignal.timeout(5000), // 5 second timeout
            })
            if (!healthCheck.ok) {
              throw new Error("Backend health check failed")
            }
          } catch (healthError) {
            console.error("Backend health check failed:", healthError)
            throw new Error(
              `Cannot connect to backend server at ${API_BASE_URL}. Please ensure the backend is running on port 4000.`
            )
          }

          const response = await fetch(
            `${API_BASE_URL}/api/supabase-auth/verify-session`,
            {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
              },
              credentials: "include", // Important: allows cookies to be sent/received
              signal: AbortSignal.timeout(10000), // 10 second timeout
              body: JSON.stringify({
                access_token: accessToken,
                isLogin: isLogin, // Pass whether this is a login attempt
              }),
            }
          )

          if (!response.ok) {
            // Try to parse error response
            let errorData
            try {
              errorData = await response.json()
            } catch {
              errorData = {
                message: `HTTP ${response.status}: ${response.statusText}`,
              }
            }

            console.error("Backend verification failed:", errorData)

            // Handle rate limiting (429)
            if (response.status === 429) {
              const retryAfter = response.headers.get("Retry-After") || "60"
              router.push(
                `/login?error=rate_limit&message=${encodeURIComponent(
                  `Too many requests. Please wait ${retryAfter} seconds before trying again.`
                )}`
              )
              return
            }
            // If user not found during login, redirect with specific error
            if (response.status === 404 && isLogin) {
              // Determine provider name for better error message
              let providerName = "OAuth"
              if (session?.user?.identities?.[0]?.provider === "github") {
                providerName = "GitHub"
              } else if (
                session?.user?.identities?.[0]?.provider === "google"
              ) {
                providerName = "Google"
              }

              router.push(
                `/login?error=user_not_found&message=${encodeURIComponent(errorData.message || `No account found with this ${providerName} account. Please sign up first.`)}`
              )
              return
            }

            router.push(
              `/login?error=${encodeURIComponent(errorData.error || errorData.message || "verification_failed")}`
            )
            return
          }

          // Response is ok, parse the JSON data
          const data = await response.json()

          if (data.user && data.accessToken) {
            // Check if this was a mentor login attempt
            const mentorLoginAttempt =
              localStorage.getItem("mentor_login_attempt") === "true"

            // If user clicked "Login as Mentor" but is not a mentor, redirect with error
            if (mentorLoginAttempt && !data.user.isMentor) {
              localStorage.removeItem("mentor_login_attempt")
              localStorage.removeItem("auth_redirect")
              router.push(
                `/login?error=not_mentor&message=${encodeURIComponent("You are not a mentor. Please use the regular login options.")}`
              )
              return
            }

            // If user is a mentor but did NOT use "Login as Mentor" button, redirect with error
            if (!mentorLoginAttempt && data.user.isMentor) {
              localStorage.removeItem("auth_redirect")
              router.push(
                `/login?error=mentor_login_required&message=${encodeURIComponent("You are a mentor. Please use the 'Login as Mentor' button with Google OAuth.")}`
              )
              return
            }

            // Clear mentor login attempt flag if set
            if (mentorLoginAttempt) {
              localStorage.removeItem("mentor_login_attempt")
            }

            // Check if this is signup and user already exists
            const isSignup = searchParams.get("signup") === "true"
            // Backend sets isNewUser to false if user exists, true if new user
            const isNewUser = data.isNewUser !== false // Defaults to true if not specified (new user)

            if (isSignup && isNewUser === false) {
              // User tried to sign up but account already exists
              router.push(
                `/signup?error=account_exists&message=${encodeURIComponent("An account with this email already exists. Please use the login page to sign in.")}`
              )
              return
            }

            // Store our backend token
            setToken(data.accessToken)
            if (accessToken) {
              localStorage.setItem("supabase_session", accessToken)
            }
            const provider =
              session?.user?.app_metadata?.provider ||
              session?.user?.identities?.[0]?.provider ||
              "local"
            localStorage.setItem("authProvider", provider)

            // Store user data immediately in localStorage so AuthContext can use it
            // This prevents the redirect-to-login issue
            localStorage.setItem("user", JSON.stringify(data.user))
            console.log("✅ Stored user data immediately:", data.user.username)

            // Dispatch event to notify AuthContext with force verify flag
            window.dispatchEvent(
              new CustomEvent("auth-token-stored", {
                detail: { isNewLogin: true, forceVerify: true },
              })
            )

            // Start prefetching all dashboard data in background (don't await)
            console.log("🚀 Starting data prefetch during login...")

            // Skip analytics for mentors (they don't need GitHub PR data)
            const isMentor = data.user?.isMentor === true

            // Prefetch dashboard stats first (highest priority for dashboard loading)
            if (!isMentor) {
              backgroundPrefetchDashboardStats(data.accessToken)
            }

            // Then prefetch all other data (skip analytics for mentors)
            if (!isMentor) {
              backgroundPrefetchStatistics()
              backgroundPrefetchWishlist(data.accessToken)
              backgroundPrefetchShowcase(data.accessToken)
              backgroundPrefetchAnalytics(data.accessToken)
              backgroundPrefetchAlerts(data.accessToken)
              backgroundPrefetchComparisons()
            }
            // Always prefetch organizations (used by both mentors and regular users)
            backgroundPrefetchOrganizations()

            // Get redirect URL from backend response (for mentor redirect) or localStorage or default to dashboard
            const storedRedirect = localStorage.getItem("auth_redirect")
            const redirectUrl = validateRedirectPath(
              data.redirectPath || storedRedirect
            )
            localStorage.removeItem("auth_redirect") // Clear after use

            // Wait for AuthContext to process the token
            // We store user immediately, so AuthContext should be able to use it
            // Poll to ensure AuthContext has had time to process the event
            let authReady = false
            let attempts = 0
            const maxAttempts = 30 // 3 seconds max wait (30 * 100ms)

            while (attempts < maxAttempts && !authReady) {
              // Verify that token and user are stored
              const token = localStorage.getItem("auth_token")
              const user = localStorage.getItem("user")

              if (!token || !user) {
                console.error("❌ Token or user not stored properly")
                router.push("/login?error=storage_failed")
                return
              }

              // Give AuthContext time to process the event
              // After a reasonable delay, assume auth is ready
              if (attempts >= 5) {
                // After 500ms, consider auth ready
                authReady = true
                break
              }

              await new Promise((resolve) => setTimeout(resolve, 100))
              attempts++
            }

            // Final verification before redirect
            const finalToken = localStorage.getItem("auth_token")
            const finalUser = localStorage.getItem("user")

            if (!finalToken || !finalUser) {
              console.error("❌ Token or user lost during wait")
              router.push("/login?error=storage_failed")
              return
            }

            // Redirect after auth is confirmed ready
            console.log("✅ Auth ready, redirecting to:", redirectUrl)
            router.push(redirectUrl)
            return
          } else {
            console.error("Invalid response from backend:", data)
            router.push("/login?error=invalid_response")
            return
          }
        } catch (err) {
          let errorMessage = "verification_failed"

          if (err instanceof Error) {
            // Handle network errors specifically
            if (
              err.message === "Failed to fetch" ||
              err.name === "TypeError" ||
              err.message.includes("Cannot connect to backend") ||
              err.message.includes("timeout")
            ) {
              errorMessage = "backend_connection_failed"
              const errorDetails = err.message || "Unknown error"
              console.error(
                "Failed to connect to backend server. Is the backend running?",
                {
                  API_BASE_URL,
                  error: errorDetails,
                  hint: "Make sure the backend server is running on port 4000. Run 'npm run dev' in the backend directory.",
                }
              )
            } else {
              errorMessage = err.message
            }
          } else {
            errorMessage = String(err)
          }

          console.error("Error verifying session:", err)
          router.push(
            `/login?error=${encodeURIComponent(errorMessage)}&message=${encodeURIComponent(
              errorMessage === "backend_connection_failed"
                ? "Unable to connect to the server. Please ensure the backend is running."
                : "An error occurred during authentication."
            )}`
          )
          return
        }
      } catch (err) {
        const errorMessage = err instanceof Error ? err.message : String(err)
        console.error("Callback error:", err)
        router.push(
          `/login?error=${encodeURIComponent(errorMessage || "callback_failed")}`
        )
      }
    }

    // Check for old token-based callback (backward compatibility)
    const token = searchParams.get("token")
    const provider = searchParams.get("provider")
    const error = searchParams.get("error")

    if (error) {
      router.push(`/login?error=${error}`)
      return
    }

    if (token) {
      // Old callback format
      setToken(token)
      localStorage.setItem("authProvider", provider || "github")
      window.dispatchEvent(
        new CustomEvent("auth-token-stored", {
          detail: { isNewLogin: true, forceVerify: true },
        })
      )
      // Get redirect URL from localStorage or default to dashboard
      const storedRedirect = localStorage.getItem("auth_redirect")
      const redirectUrl = validateRedirectPath(storedRedirect)
      localStorage.removeItem("auth_redirect") // Clear after use

      // Wait for AuthContext to process the token
      let attempts = 0
      const maxAttempts = 50 // 5 seconds max wait
      const checkAuth = async () => {
        while (attempts < maxAttempts) {
          const storedToken = localStorage.getItem("auth_token")
          const storedUser = localStorage.getItem("user")

          if (storedToken && storedUser) {
            // Give AuthContext a moment to process
            await new Promise((resolve) => setTimeout(resolve, 200))
            router.push(redirectUrl)
            return
          }

          await new Promise((resolve) => setTimeout(resolve, 100))
          attempts++
        }
        // Fallback: redirect even if auth isn't fully ready (shouldn't happen)
        router.push(redirectUrl)
      }
      checkAuth()
      return
    }

    // Handle Supabase callback
    handleSupabaseCallback()
  }, [searchParams, router])

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center">
      <div className="text-center">
        <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-orange-600"></div>
        <p className="mt-4 text-gray-600">Completing authentication...</p>
      </div>
    </div>
  )
}

export default function AuthCallbackPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-gray-50 flex items-center justify-center">
          <div className="text-center">
            <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-orange-600"></div>
            <p className="mt-4 text-gray-600">Loading...</p>
          </div>
        </div>
      }
    >
      <AuthCallbackContent />
    </Suspense>
  )
}
