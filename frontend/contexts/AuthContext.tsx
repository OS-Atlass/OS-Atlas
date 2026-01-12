"use client"
import { toast } from "sonner"

import {
  createContext,
  useContext,
  useEffect,
  useState,
  useRef,
  useCallback,
  ReactNode,
} from "react"
import { useRouter, usePathname } from "next/navigation"
import {
  User,
  verifyToken,
  getToken,
  removeToken,
  logout as authLogout,
} from "@/lib/supabaseAuth"
import { backgroundPrefetchStatistics } from "@/lib/statisticsPrefetch"
import { logger } from "@/lib/logger"
import { backgroundPrefetchWishlist } from "@/lib/wishlistPrefetch"
import { backgroundPrefetchShowcase } from "@/lib/showcasePrefetch"
import { backgroundPrefetchOrganizations } from "@/lib/organizationsPrefetch"
import { prefetchPopularOrganizations } from "@/lib/individualOrgPrefetch"
import { backgroundPrefetchAnalytics } from "@/lib/analyticsPrefetch"
import { backgroundPrefetchAlerts } from "@/lib/alertsPrefetch"
import { backgroundPrefetchComparisons } from "@/lib/comparisonPrefetch"
import { backgroundPrefetchDashboardStats } from "@/lib/dashboardPrefetch"

export type AuthStatus = "valid" | "cached" | "invalid" | "loading"

interface AuthContextType {
  user: User | null
  token: string | null
  loading: boolean
  isAuthenticated: boolean
  authStatus: AuthStatus // Explicit status: valid (verified), cached (unverified), invalid, or loading
  login: () => void
  logout: () => Promise<void>
  refreshUser: () => Promise<void>
  waitForAuth?: (timeout?: number, signal?: AbortSignal) => Promise<boolean>
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

// Global flag to prevent multiple AuthContext instances from initializing simultaneously
let globalAuthInitialized = false

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)
  const [authStatus, setAuthStatus] = useState<AuthStatus>("loading")
  const router = useRouter()
  const pathname = usePathname()

  // Throttle and debounce verification to prevent rate limiting
  const lastVerifyTime = useRef<number>(0)
  const verifyPromise = useRef<Promise<void> | null>(null)
  const VERIFY_THROTTLE_MS = 30000 // Minimum 30 seconds between verifications (balanced throttling)
  const hasVerifiedOnce = useRef<boolean>(false)
  const isVerifying = useRef<boolean>(false)
  const verificationCount = useRef<number>(0)
  const MAX_VERIFICATIONS_PER_SESSION = 5 // Maximum verifications per session

  // Load cached user initially for faster UI
  useEffect(() => {
    const cachedUser = localStorage.getItem("user")
    const token = getToken()
    if (cachedUser && token) {
      try {
        const parsedUser = JSON.parse(cachedUser)
        setUser(parsedUser)
        logger.debug("Loaded cached user immediately")
        // Note: Don't set loading to false here - let checkAuth handle it
        // This ensures verification still happens in the background
      } catch (e) {
        logger.error("Failed to parse cached user", e)
      }
    }
  }, [])

  const checkAuth = useCallback(
    async (force = false) => {
      // Prevent multiple simultaneous verification attempts
      if (isVerifying.current && !force) {
        logger.debug("Verification already in progress, skipping")
        return
      }

      // Set flag immediately to prevent race conditions
      isVerifying.current = true

      const token = getToken()
      const authProvider = localStorage.getItem("authProvider")
      const cachedUser = localStorage.getItem("user")

      // For cookie-based auth (local provider), we don't need a token in localStorage
      // Check if we have cached user with local provider first
      if (authProvider === "local" && cachedUser && !token) {
        try {
          const parsedUser = JSON.parse(cachedUser)
          setUser(parsedUser)
          setAuthStatus("cached")
          console.log("✅ AuthContext: Using cached user for local auth")
          // Still verify in background if not throttled
        } catch (e) {
          logger.error("Failed to parse cached user", e)
        }
      }

      // If no token and not local auth, clear user and return
      if (!token && authProvider !== "local") {
        console.log("❌ AuthContext: No token found")
        setUser(null)
        setAuthStatus("invalid")
        setLoading(false)
        isVerifying.current = false
        return
      }

      // If we have a cached user, set it immediately (optimistic update)
      // This ensures UI shows user data while verification happens in background
      if (cachedUser && !user) {
        try {
          const parsedUser = JSON.parse(cachedUser)
          setUser(parsedUser)
          setAuthStatus("cached")
          console.log("✅ AuthContext: Set user from cache before verification")
        } catch (e) {
          logger.error("Failed to parse cached user", e)
        }
      }

      // Check verification limits
      if (
        !force &&
        verificationCount.current >= MAX_VERIFICATIONS_PER_SESSION
      ) {
        console.log(
          "⏸️ AuthContext: Max verifications reached for this session"
        )
        if (cachedUser && !user) {
          try {
            const parsedUser = JSON.parse(cachedUser)
            setUser(parsedUser)
            setAuthStatus("cached")
          } catch {
            // Ignore parse errors
          }
        }
        setLoading(false)
        return
      }

      // Throttle: Don't verify if we just verified recently (unless forced)
      const now = Date.now()
      if (!force && now - lastVerifyTime.current < VERIFY_THROTTLE_MS) {
        console.log("⏸️ AuthContext: Skipping verification (throttled)")
        // But still load cached user if available
        if (cachedUser && !user) {
          try {
            const parsedUser = JSON.parse(cachedUser)
            setUser(parsedUser)
            setAuthStatus("cached")
          } catch {
            // Ignore parse errors
          }
        }
        setLoading(false)
        return
      }

      // If we have a cached user and token, and we've verified before, skip verification unless forced
      // BUT: Always verify if we don't have a user set yet (first login scenario)
      // Also skip this optimization for local auth (cookie-based) to ensure fresh verification
      if (
        !force &&
        hasVerifiedOnce.current &&
        token &&
        cachedUser &&
        user &&
        authProvider !== "local"
      ) {
        console.log("⏸️ AuthContext: Using cached user, skipping verification")
        try {
          const parsedUser = JSON.parse(cachedUser)
          setUser(parsedUser)
          setAuthStatus("cached")
        } catch {
          // If parsing fails, continue with verification
        }
        setLoading(false)
        return
      }

      // Debounce: If a verification is already in progress, wait for it
      if (verifyPromise.current) {
        console.log("⏸️ AuthContext: Waiting for existing verification...")
        await verifyPromise.current
        setLoading(false)
        return
      }

      // Create verification promise
      verifyPromise.current = (async () => {
        isVerifying.current = true
        try {
          console.log("🔍 AuthContext: Checking authentication...")

          // Get token again (in case it changed)
          const currentToken = getToken()
          // For local (cookie-based) auth, we can't read the HTTP-only cookie here.
          // Don't treat missing token as unauthenticated in that case.
          if (!currentToken && authProvider !== "local") {
            console.log("❌ AuthContext: No token found")
            setUser(null)
            setAuthStatus("invalid")
            setLoading(false)
            return
          }

          lastVerifyTime.current = Date.now()
          verificationCount.current++
          console.log(
            `✅ AuthContext: Token found, verifying... (${verificationCount.current}/${MAX_VERIFICATIONS_PER_SESSION})`
          )
          const response = await verifyToken()

          if (response) {
            if (response.valid) {
              logger.debug("Token valid, user authenticated")
              setUser(response.user)
              setAuthStatus("valid")
              // Store user for persistence
              localStorage.setItem("user", JSON.stringify(response.user))

              // Show congratulatory message for trial
              if (response.trialJustGranted) {
                toast.success("Congratulations!", {
                  description:
                    "You've been granted 7 days of Pro trial for free! Enjoy professional features.",
                  duration: 6000,
                })
              }

              hasVerifiedOnce.current = true
              verificationCount.current = 0 // Reset on successful verification
            } else if (response.cached) {
              // Unverified cached user - use it but log warning
              logger.warn("Using unverified cached user data")
              setUser(response.user)
              setAuthStatus("cached")
              // Store user for persistence (but it's unverified)
              localStorage.setItem("user", JSON.stringify(response.user))
              hasVerifiedOnce.current = true
              // Note: We keep the user logged in for UX, but they should re-verify
              // The app should handle this gracefully and retry verification
              // Consumers can check authStatus === "cached" to handle unverified state
            } else {
              console.log("❌ AuthContext: Token invalid")
              setUser(null)
              setAuthStatus("invalid")
              removeToken()
              hasVerifiedOnce.current = false
            }
          } else {
            console.log("❌ AuthContext: No response from verification")
            setUser(null)
            setAuthStatus("invalid")
            removeToken()
            hasVerifiedOnce.current = false
          }
        } catch (error) {
          // Handle 429 (rate limit) gracefully - don't clear token, use cached user
          const errorMessage =
            error instanceof Error ? error.message : String(error)
          if (
            errorMessage.includes("429") ||
            errorMessage.includes("Too Many Requests")
          ) {
            console.warn("⚠️ AuthContext: Rate limited, using cached user data")
            // Try to load cached user if not already set
            const cachedUser = localStorage.getItem("user")
            if (cachedUser) {
              try {
                const parsedUser = JSON.parse(cachedUser)
                setUser(parsedUser)
                console.log(
                  "✅ AuthContext: Using cached user due to rate limit"
                )
              } catch (e) {
                logger.error("Failed to parse cached user", e)
              }
            }
          } else {
            console.error("❌ AuthContext: Auth check failed:", error)
            setUser(null)
            removeToken()
          }
        } finally {
          setLoading(false)
          verifyPromise.current = null
          isVerifying.current = false
        }
      })()

      await verifyPromise.current
    },
    [user]
  )

  useEffect(() => {
    // Prevent multiple AuthContext instances from initializing simultaneously
    if (globalAuthInitialized) {
      logger.debug(
        "⏸️ AuthContext: Another instance already initialized, skipping"
      )
      setLoading(false)
      return
    }

    globalAuthInitialized = true

    // Only run checkAuth on mount if we don't have a user already loaded from cache
    if (!user) {
      checkAuth()
    } else {
      logger.debug(
        "✅ AuthContext: User already loaded from cache, skipping initial checkAuth"
      )
      setLoading(false)
    }
    // Only run once on mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Re-check auth when route changes (e.g., after redirect from callback)
  useEffect(() => {
    // Only check if we have a token but no user (first login scenario)
    // AND we're not currently verifying to prevent duplicate requests
    const token = getToken()
    if (token && !user && !loading && !isVerifying.current) {
      logger.debug(
        "🔄 AuthContext: Route changed, token exists but no user - re-checking..."
      )
      // Don't reset verification flags - let throttling handle it
      // Small delay to ensure page is fully loaded
      setTimeout(() => {
        checkAuth(false) // Don't force, let throttling decide
      }, 500) // Increased delay to reduce rapid requests
    }
  }, [pathname, user, loading, checkAuth])

  // Listen for storage changes (e.g., when token is stored in callback)
  useEffect(() => {
    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === "auth_token" && e.newValue && !isVerifying.current) {
        console.log(
          "🔔 AuthContext: Token detected in storage, re-checking auth..."
        )
        // Longer delay to prevent rapid requests
        setTimeout(() => {
          checkAuth(false) // Don't force, let throttling decide
        }, 1500)
      }
    }

    // Also listen for custom events (for same-tab storage changes)
    const handleCustomStorage = (e: Event) => {
      const customEvent = e as CustomEvent
      const isNewLogin = customEvent.detail?.isNewLogin === true
      const forceVerify = customEvent.detail?.forceVerify === true
      const token = getToken()

      if (token && !isVerifying.current) {
        console.log(
          "🔔 AuthContext: Token detected via custom event, re-checking auth...",
          isNewLogin ? "(new login)" : "",
          forceVerify ? "(force verify)" : ""
        )
        // Force verification when token is newly stored (especially on first login)
        // Reset hasVerifiedOnce flag for new logins
        if (isNewLogin || forceVerify) {
          hasVerifiedOnce.current = false
          // Reset throttle to allow immediate verification only for new logins
          if (isNewLogin) {
            lastVerifyTime.current = 0
          }
        }
        // Use longer delay to prevent rapid requests
        const delay = forceVerify ? 500 : 1000
        setTimeout(() => {
          checkAuth(forceVerify || isNewLogin)
        }, delay)
      }
    }

    // Listen for token removal events (when token is cleared due to expiration)
    const handleTokenRemoved = () => {
      console.log("🔔 AuthContext: Token removed, clearing user state")
      setUser(null)
      setAuthStatus("invalid")
      hasVerifiedOnce.current = false
      setLoading(false)
    }

    window.addEventListener("storage", handleStorageChange)
    window.addEventListener("auth-token-stored", handleCustomStorage)
    window.addEventListener("auth-token-removed", handleTokenRemoved)

    return () => {
      window.removeEventListener("storage", handleStorageChange)
      window.removeEventListener("auth-token-stored", handleCustomStorage)
      window.removeEventListener("auth-token-removed", handleTokenRemoved)
    }
  }, [checkAuth])

  const handleLogout = async () => {
    logger.debug("AuthContext: Starting logout...")

    // Immediately update UI state for instant feedback
    setUser(null)
    setAuthStatus("invalid")
    setLoading(false)

    // Navigate immediately
    router.push("/")

    // Perform actual logout in background
    authLogout().catch(() => {
      // Silently handle logout errors - user is already logged out in UI
      logger.debug("Background logout cleanup completed with some errors")
    })
  }

  const handleRefresh = async () => {
    console.log("🔄 AuthContext: Refreshing user...")
    await checkAuth()
  }

  // Get token reactively
  const [token, setTokenState] = useState<string | null>(() => getToken())

  // Trigger data prefetch when user becomes authenticated
  useEffect(() => {
    if (user && !loading && token && authStatus === "valid") {
      // Skip analytics prefetch for mentors (they don't need GitHub PR data)
      const isMentor = user.isMentor === true

      // Immediate prefetch for critical data (no delay for faster UX)
      if (!isMentor) {
        // Prefetch dashboard stats immediately (highest priority)
        backgroundPrefetchDashboardStats(token)
      }

      // Always prefetch organizations immediately (used by both mentors and regular users)
      backgroundPrefetchOrganizations()

      // Delayed prefetch for non-critical data to avoid blocking UI
      const timeoutId = setTimeout(() => {
        logger.debug("Starting background data prefetch")

        // Only prefetch remaining dashboard data for non-mentors
        if (!isMentor) {
          // Stagger the prefetching to reduce server load
          backgroundPrefetchStatistics()
          setTimeout(() => backgroundPrefetchWishlist(token), 500)
          setTimeout(() => backgroundPrefetchShowcase(token), 1000)
          setTimeout(() => backgroundPrefetchAnalytics(token), 1500)
          setTimeout(() => backgroundPrefetchAlerts(token), 2000)
          setTimeout(() => backgroundPrefetchComparisons(), 2500)
        }

        // Prefetch popular individual organizations (with longer delay)
        if (!isMentor) {
          setTimeout(() => {
            prefetchPopularOrganizations().catch(() => {
              logger.warn("Failed to prefetch popular organizations")
            })
          }, 3000)
        }
      }, 2000) // Increased delay to let UI load first

      return () => clearTimeout(timeoutId)
    }
  }, [user, loading, token, authStatus])

  // Update token when it changes in storage
  useEffect(() => {
    const updateToken = () => {
      setTokenState(getToken())
    }

    // Check token on mount and when user changes
    updateToken()

    // Listen for token changes
    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === "auth_token") {
        updateToken()
      }
    }

    window.addEventListener("storage", handleStorageChange)
    return () => window.removeEventListener("storage", handleStorageChange)
  }, [user])

  // Expose a method to wait for authentication to be ready
  // Supports cancellation via AbortSignal to prevent memory leaks if component unmounts
  const waitForAuth = useCallback(
    async (timeout = 5000, signal?: AbortSignal): Promise<boolean> => {
      const startTime = Date.now()
      while (Date.now() - startTime < timeout && !signal?.aborted) {
        // Check for cancellation
        if (signal?.aborted) {
          return false
        }

        const currentToken = getToken()
        const currentUserStr = localStorage.getItem("user")

        // Check if we have both token and user in localStorage
        if (currentToken && currentUserStr) {
          try {
            const currentUser = JSON.parse(currentUserStr)
            // Also check if AuthContext state has been updated
            if (user && user._id === currentUser._id) {
              return true
            }
            // If we have token and user in storage, but AuthContext hasn't updated yet,
            // wait a bit more for the state to sync
            if (Date.now() - startTime > 500) {
              // After 500ms, if we have token and user in storage, consider it ready
              return true
            }
          } catch {
            // Invalid user data, continue waiting
          }
        }

        // Check for cancellation before waiting
        if (signal?.aborted) {
          return false
        }

        await new Promise((resolve) => setTimeout(resolve, 100))
      }

      // Check for cancellation before final check
      if (signal?.aborted) {
        return false
      }

      // Final check - if we have token and user in storage, return true even if state isn't synced
      const finalToken = getToken()
      const finalUser = localStorage.getItem("user")
      return !!(finalToken && finalUser)
    },
    [user]
  )

  const value: AuthContextType = {
    user,
    // Only expose token when validation is confirmed to prevent race conditions
    // where components try to fetch data with a stale/invalid token
    token: authStatus === "valid" ? token : null,
    loading,
    isAuthenticated: !!user,
    authStatus,
    login: () => router.push("/login"),
    logout: handleLogout,
    refreshUser: handleRefresh,
    waitForAuth,
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider")
  }
  return context
}
