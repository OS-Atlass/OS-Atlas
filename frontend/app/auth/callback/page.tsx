"use client"

import { useEffect, Suspense } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { supabase } from "@/lib/supabase"
import { setToken } from "@/lib/auth"

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL ||
  process.env.NEXT_PUBLIC_API_URL ||
  "http://localhost:4000"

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

          const response = await fetch(
            `${API_BASE_URL}/api/supabase-auth/verify-session`,
            {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
              },
              credentials: "include", // Important: allows cookies to be sent/received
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

<<<<<<< HEAD
=======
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

>>>>>>> 8e9471626c5988ffb96c31c41b435256f1240d6c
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

            // Dispatch event to notify AuthContext with force verify flag
            window.dispatchEvent(
              new CustomEvent("auth-token-stored", {
                detail: { isNewLogin: true, forceVerify: true },
              })
            )

            // Get redirect URL from localStorage (stored before OAuth) or default to dashboard
            const storedRedirect = localStorage.getItem("auth_redirect")
            const redirectUrl = validateRedirectPath(storedRedirect)
            localStorage.removeItem("auth_redirect") // Clear after use
            // Wait a bit for AuthContext to process the token before redirecting
            await new Promise((resolve) => setTimeout(resolve, 300))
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
            if (err.message === "Failed to fetch" || err.name === "TypeError") {
              errorMessage = "backend_connection_failed"
              console.error(
                "Failed to connect to backend server. Is the backend running?",
                {
                  API_BASE_URL,
                  error: err.message,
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
      // Wait a bit for AuthContext to process the token before redirecting
      setTimeout(() => {
        router.push(redirectUrl)
      }, 400)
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
