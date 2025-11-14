"use client"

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

interface AuthContextType {
  user: User | null
  token: string | null
  loading: boolean
  isAuthenticated: boolean
  login: () => void
  logout: () => Promise<void>
  refreshUser: () => Promise<void>
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)
  const router = useRouter()
  const pathname = usePathname()

  // Throttle and debounce verification to prevent rate limiting
  const lastVerifyTime = useRef<number>(0)
  const verifyPromise = useRef<Promise<void> | null>(null)
  const VERIFY_THROTTLE_MS = 10000 // Minimum 10 seconds between verifications (aggressive throttling)
  const hasVerifiedOnce = useRef<boolean>(false)

  // Load cached user initially for faster UI
  useEffect(() => {
    const cachedUser = localStorage.getItem("user")
    if (cachedUser) {
      try {
        const parsedUser = JSON.parse(cachedUser)
        setUser(parsedUser)
        console.log("✅ AuthContext: Loaded cached user:", parsedUser.username)
      } catch (e) {
        console.error("Failed to parse cached user:", e)
      }
    }
  }, [])

  const checkAuth = useCallback(async (force = false) => {
    const token = getToken()

    // If no token, clear user and return
    if (!token) {
      console.log("❌ AuthContext: No token found")
      setUser(null)
      setLoading(false)
      return
    }

    // Throttle: Don't verify if we just verified recently (unless forced)
    const now = Date.now()
    if (!force && now - lastVerifyTime.current < VERIFY_THROTTLE_MS) {
      console.log("⏸️ AuthContext: Skipping verification (throttled)")
      // But still load cached user if available
      const cachedUser = localStorage.getItem("user")
      if (cachedUser) {
        try {
          const parsedUser = JSON.parse(cachedUser)
          setUser(parsedUser)
        } catch {
          // Ignore parse errors
        }
      }
      setLoading(false)
      return
    }

    // If we have a cached user and token, and we've verified before, skip verification unless forced
    const cachedUser = localStorage.getItem("user")
    if (!force && hasVerifiedOnce.current && token && cachedUser) {
      console.log("⏸️ AuthContext: Using cached user, skipping verification")
      try {
        const parsedUser = JSON.parse(cachedUser)
        setUser(parsedUser)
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
      try {
        console.log("🔍 AuthContext: Checking authentication...")

        // Get token again (in case it changed)
        const currentToken = getToken()
        if (!currentToken) {
          console.log("❌ AuthContext: No token found")
          setUser(null)
          setLoading(false)
          return
        }

        lastVerifyTime.current = Date.now()
        console.log("✅ AuthContext: Token found, verifying...")
        const response = await verifyToken()

        if (response && response.valid) {
          console.log(
            "✅ AuthContext: Token valid, user:",
            response.user.username
          )
          setUser(response.user)
          // Store user for persistence
          localStorage.setItem("user", JSON.stringify(response.user))
          hasVerifiedOnce.current = true
        } else {
          console.log("❌ AuthContext: Token invalid")
          setUser(null)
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
              console.log("✅ AuthContext: Using cached user due to rate limit")
            } catch (e) {
              console.error("Failed to parse cached user:", e)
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
      }
    })()

    await verifyPromise.current
  }, [])

  useEffect(() => {
    checkAuth()
    // Only run once on mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Re-check auth when route changes (e.g., after redirect from callback)
  useEffect(() => {
    // Only check if we have a token but no user (first login scenario)
    const token = getToken()
    if (token && !user && !loading) {
      console.log(
        "🔄 AuthContext: Route changed, token exists but no user - re-checking..."
      )
      // Small delay to ensure page is fully loaded
      setTimeout(() => {
        checkAuth(true)
      }, 200)
    }
  }, [pathname, user, loading, checkAuth])

  // Listen for storage changes (e.g., when token is stored in callback)
  useEffect(() => {
    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === "auth_token" && e.newValue) {
        console.log(
          "🔔 AuthContext: Token detected in storage, re-checking auth..."
        )
        // Small delay to ensure storage is complete, force verification for new token
        setTimeout(() => {
          checkAuth(true)
        }, 500)
      }
    }

    // Also listen for custom events (for same-tab storage changes)
    const handleCustomStorage = (e: Event) => {
      const customEvent = e as CustomEvent
      const isNewLogin = customEvent.detail?.isNewLogin === true
      const token = getToken()

      if (token) {
        console.log(
          "🔔 AuthContext: Token detected via custom event, re-checking auth...",
          isNewLogin ? "(new login)" : ""
        )
        // Force verification when token is newly stored (especially on first login)
        // Reset hasVerifiedOnce flag for new logins
        if (isNewLogin) {
          hasVerifiedOnce.current = false
        }
        setTimeout(() => {
          checkAuth(true)
        }, 300)
      }
    }

    // Listen for token removal events (when token is cleared due to expiration)
    const handleTokenRemoved = () => {
      console.log("🔔 AuthContext: Token removed, clearing user state")
      setUser(null)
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
    console.log("🔄 AuthContext: Logging out...")
    await authLogout()
    setUser(null)
    router.push("/")
  }

  const handleRefresh = async () => {
    console.log("🔄 AuthContext: Refreshing user...")
    await checkAuth()
  }

  // Get token reactively
  const [token, setTokenState] = useState<string | null>(() => getToken())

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

  const value: AuthContextType = {
    user,
    token,
    loading,
    isAuthenticated: !!user,
    login: () => router.push("/login"),
    logout: handleLogout,
    refreshUser: handleRefresh,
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
