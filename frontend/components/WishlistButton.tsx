"use client"

import { useState, useEffect, useRef } from "react"
import { useAuth } from "@/contexts/AuthContext"
import { useRouter } from "next/navigation"
import { motion, AnimatePresence } from "framer-motion"
import { Loader2 } from "lucide-react"
import { clearWishlistCache } from "@/lib/wishlistPrefetch"
import { toast } from "sonner"

interface WishlistButtonProps {
  organizationId: string
  organizationName: string
  variant?: "icon" | "full"
  className?: string
  initialState?: boolean
  onWishlistChange?: (isInWishlist: boolean) => void
}

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL ||
  process.env.NEXT_PUBLIC_API_URL ||
  "https://os-atlas-backend-689708011722.us-central1.run.app"

export default function WishlistButton({
  organizationId,
  organizationName,
  variant = "icon",
  className = "",
  initialState,
  onWishlistChange,
}: WishlistButtonProps) {
  const { loading: authLoading } = useAuth()
  const router = useRouter()
  const [isInWishlist, setIsInWishlist] = useState(initialState ?? false)
  const [loading, setLoading] = useState(false)
  const isProcessingRef = useRef(false) // Prevent duplicate requests
  const lastCheckRef = useRef<number>(0) // Track last check time to prevent excessive checks

  // Check if organization is in wishlist
  useEffect(() => {
    // Don't check if missing organizationId
    if (!organizationId) {
      setIsInWishlist(false)
      return
    }

    // Only check on client side
    if (typeof window === "undefined") {
      return
    }

    // Skip check if we just updated (optimistic update)
    if (isProcessingRef.current) {
      return
    }

    // Debounce: Don't check too frequently (max once per 2 seconds)
    const now = Date.now()
    if (now - lastCheckRef.current < 2000) {
      return
    }

    const checkWishlist = async () => {
      try {
        // Check for token - if token exists, check wishlist status
        // Don't rely on isAuthenticated state which might be stale
        const token = localStorage.getItem("auth_token")
        if (!token) {
          setIsInWishlist(false)
          return
        }

        lastCheckRef.current = now

        const response = await fetch(
          `${API_BASE_URL}/api/wishlist/check/${organizationId}`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        )

        if (response.ok) {
          const data = await response.json()
          setIsInWishlist(data.in_wishlist)
        } else if (response.status === 401) {
          // Token expired or invalid - clear auth state
          setIsInWishlist(false)
          localStorage.removeItem("auth_token")
          localStorage.removeItem("user")
          window.dispatchEvent(new Event("auth-token-removed"))
        } else {
          console.warn("Failed to check wishlist status:", response.status)
        }
      } catch (error) {
        // Only log network errors, don't show alerts for background checks
        if (
          error instanceof Error &&
          error.name === "TypeError" &&
          error.message === "Failed to fetch"
        ) {
          console.warn(
            "Backend server may not be running or network error:",
            error.message
          )
        } else {
          console.error("Error checking wishlist:", error)
        }
      }
    }

    checkWishlist()
  }, [organizationId, authLoading])

  const handleClick = async (e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()

    // Prevent duplicate clicks
    if (isProcessingRef.current || loading) {
      return
    }

    // Check if auth is still loading - wait a bit if so
    if (authLoading) {
      console.log("⏳ Auth still loading, please wait...")
      return
    }

    // Check for token first - if token exists, proceed (even if user state isn't set yet)
    const token = localStorage.getItem("auth_token")
    if (!token) {
      console.log("❌ No token found, redirecting to login")
      router.push("/login")
      return
    }

    // Quick token validation
    const tokenParts = token.split(".")
    if (tokenParts.length !== 3) {
      console.error("❌ Invalid token format")
      localStorage.removeItem("auth_token")
      localStorage.removeItem("user")
      router.push("/login")
      return
    }

    // Optimistic UI update - update immediately for better UX
    const previousState = isInWishlist
    const newState = !isInWishlist
    setIsInWishlist(newState)
    onWishlistChange?.(newState)

    // Removed setLoading(true) to prevent spinner and make it feel real-time
    isProcessingRef.current = true

    console.log(`[Wishlist] Toggling ${organizationId} to ${newState}`)

    try {
      const endpoint = previousState
        ? `${API_BASE_URL}/api/wishlist/remove`
        : `${API_BASE_URL}/api/wishlist/add`

      const response = await fetch(endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ organization_id: organizationId }),
      })

      console.log(`[Wishlist] API Response status: ${response.status}`)

      if (response.ok) {
        // Success - state already updated optimistically
        // Update last check time to prevent immediate re-check
        lastCheckRef.current = Date.now()
        // Clear cache to ensure other pages (like Wishlist page) fetch fresh data
        clearWishlistCache()
        toast.success(
          !previousState ? "Added to wishlist" : "Removed from wishlist"
        )
      } else if (response.status === 401) {
        // Revert optimistic update on auth error
        setIsInWishlist(previousState)
        // Token expired or invalid - clear auth state
        localStorage.removeItem("auth_token")
        localStorage.removeItem("user")
        window.dispatchEvent(new Event("auth-token-removed"))
        router.push("/login")
      } else {
        // Revert optimistic update on error
        setIsInWishlist(previousState)

        let errorMessage = `HTTP ${response.status}: ${response.statusText}`
        try {
          const error = await response.json()
          errorMessage = error.error || error.message || errorMessage
        } catch {
          // Ignore parse errors
        }

        // Show user-friendly error
        console.error(
          `Failed to ${previousState ? "remove from" : "add to"} wishlist: ${errorMessage}`
        )
        toast.error("Failed to update wishlist")
      }
    } catch (error) {
      // Revert optimistic update on network error
      setIsInWishlist(previousState)
      console.error("Error updating wishlist:", error)
      toast.error("Failed to update wishlist")
    } finally {
      // Removed setLoading(false)
      isProcessingRef.current = false
    }
  }

  // Check if token exists (more reliable than isAuthenticated state)
  const hasToken =
    typeof window !== "undefined" && !!localStorage.getItem("auth_token")

  if (variant === "icon") {
    return (
      <motion.button
        onClick={handleClick}
        disabled={loading || authLoading}
        whileTap={{ scale: 0.8 }}
        animate={isInWishlist ? { scale: [1, 1.2, 1] } : { scale: 1 }}
        transition={{ duration: 0.3 }}
        className={`p-2 rounded-full transition-colors ${className} ${isInWishlist
          ? "text-red-500 hover:bg-red-500/10"
          : "text-zinc-400 hover:text-red-500 hover:bg-red-500/10"
          }`}
        title={
          !hasToken
            ? "Sign in to save to wishlist"
            : isInWishlist
              ? "Remove from wishlist"
              : "Add to wishlist"
        }
        aria-label={
          isInWishlist
            ? `Remove ${organizationName} from wishlist`
            : `Add ${organizationName} to wishlist`
        }
      >
        <AnimatePresence mode="wait">
          {loading ? (
            <motion.div
              key="loading"
              initial={{ opacity: 0, scale: 0.5 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.5 }}
              className="inline-flex items-center justify-center"
            >
              <Loader2 className="h-4 w-4 animate-spin text-current" />
            </motion.div>
          ) : (
            <motion.svg
              key="heart"
              xmlns="http://www.w3.org/2000/svg"
              className="h-5 w-5"
              fill={isInWishlist ? "currentColor" : "none"}
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={2}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z"
              />
            </motion.svg>
          )}
        </AnimatePresence>
      </motion.button>
    )
  }

  return (
    <motion.button
      onClick={handleClick}
      disabled={loading || authLoading}
      whileTap={{ scale: 0.95 }}
      className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg border transition-colors ${isInWishlist
        ? "bg-red-50 dark:bg-red-900/20 border-red-300 dark:border-red-700 text-red-700 dark:text-red-300 hover:bg-red-100 dark:hover:bg-red-900/30"
        : "bg-background border-border hover:bg-accent"
        } ${className}`}
    >
      {loading ? (
        <>
          <Loader2 className="h-4 w-4 animate-spin" />
          <span>Processing...</span>
        </>
      ) : (
        <>
          <svg
            xmlns="http://www.w3.org/2000/svg"
            className={`h-5 w-5 ${isInWishlist ? "text-red-500 fill-current" : ""}`}
            fill={isInWishlist ? "currentColor" : "none"}
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={2}
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z"
            />
          </svg>
          <span>
            {!hasToken
              ? "Sign in to save"
              : isInWishlist
                ? "Saved"
                : "Save to Wishlist"}
          </span>
        </>
      )}
    </motion.button>
  )
}
