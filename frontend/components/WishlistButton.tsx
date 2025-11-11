"use client"

import { useState, useEffect } from "react"
import { useAuth } from "@/contexts/AuthContext"
import { useRouter } from "next/navigation"

interface WishlistButtonProps {
  organizationId: string
  organizationName: string
  variant?: "icon" | "full"
  className?: string
}

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL ||
  process.env.NEXT_PUBLIC_API_URL ||
  "http://localhost:4000"

export default function WishlistButton({
  organizationId,
  organizationName,
  variant = "icon",
  className = "",
}: WishlistButtonProps) {
  const { isAuthenticated, user } = useAuth()
  const router = useRouter()
  const [isInWishlist, setIsInWishlist] = useState(false)
  const [loading, setLoading] = useState(false)

  // Check if organization is in wishlist
  useEffect(() => {
    if (!isAuthenticated) {
      setIsInWishlist(false)
      return
    }

    const checkWishlist = async () => {
      try {
        const token = localStorage.getItem("auth_token")
        if (!token) {
          console.log("No token, user not authenticated")
          return
        }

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
        } else {
          console.warn("Failed to check wishlist status:", response.status)
        }
      } catch (error) {
        console.error("Error checking wishlist:", error)
      }
    }

    checkWishlist()
  }, [isAuthenticated, organizationId])

  const handleClick = async (e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()

    if (!isAuthenticated) {
      console.log("User not authenticated, redirecting to login")
      router.push("/login")
      return
    }

    setLoading(true)

    try {
      const token = localStorage.getItem("auth_token")
      if (!token) {
        console.error("No auth token found")
        router.push("/login")
        return
      }

      const endpoint = isInWishlist
        ? `${API_BASE_URL}/api/wishlist/remove`
        : `${API_BASE_URL}/api/wishlist/add`

      console.log("Wishlist action:", {
        action: isInWishlist ? "remove" : "add",
        endpoint,
        organizationId,
      })

      const response = await fetch(endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ organization_id: organizationId }),
      })

      console.log("Response status:", response.status)

      if (response.ok) {
        const data = await response.json()
        console.log("Wishlist updated successfully:", data)
        setIsInWishlist(!isInWishlist)
      } else {
        let errorMessage = `HTTP ${response.status}: ${response.statusText}`
        try {
          const error = await response.json()
          console.error("Wishlist action failed:", {
            status: response.status,
            error,
          })
          errorMessage = error.error || error.message || errorMessage
        } catch (parseError) {
          console.error("Could not parse error response:", parseError)
        }
        
        // Show user-friendly error
        alert(`Failed to ${isInWishlist ? "remove from" : "add to"} wishlist: ${errorMessage}`)
      }
    } catch (error) {
      console.error("Error updating wishlist:", error)
      alert("Network error. Please check your connection and try again.")
    } finally {
      setLoading(false)
    }
  }

  if (variant === "icon") {
    return (
      <button
        onClick={handleClick}
        disabled={loading}
        className={`p-2 rounded-full hover:bg-accent transition-colors ${className}`}
        title={
          !isAuthenticated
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
        {loading ? (
          <span className="text-sm">⏳</span>
        ) : (
          <svg
            xmlns="http://www.w3.org/2000/svg"
            className="h-5 w-5"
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
        )}
      </button>
    )
  }

  return (
    <button
      onClick={handleClick}
      disabled={loading}
      className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg border transition-colors ${
        isInWishlist
          ? "bg-red-50 dark:bg-red-900/20 border-red-300 dark:border-red-700 text-red-700 dark:text-red-300 hover:bg-red-100 dark:hover:bg-red-900/30"
          : "bg-background border-border hover:bg-accent"
      } ${className}`}
    >
      {loading ? (
        <>
          <span className="animate-spin">⏳</span>
          <span>Processing...</span>
        </>
      ) : (
        <>
          <svg
            xmlns="http://www.w3.org/2000/svg"
            className="h-5 w-5"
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
            {!isAuthenticated
              ? "Sign in to save"
              : isInWishlist
              ? "Saved"
              : "Save to Wishlist"}
          </span>
        </>
      )}
    </button>
  )
}

