"use client"

import { useState, useEffect } from "react"
import { useAuth } from "@/contexts/AuthContext"
import Link from "next/link"
import {
  getCachedWishlist,
  fetchWishlistData,
  saveWishlistCache,
  loadWishlistCache,
} from "@/lib/wishlistPrefetch"
import { Heart, Plus, Trash2, ExternalLink } from "lucide-react"
import { Organization } from "@/lib/api"
import OrganizationCard from "@/components/OrganizationCard"
import { SubscriptionLock } from "@/components/SubscriptionLock"

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL ||
  process.env.NEXT_PUBLIC_API_URL ||
  "http://localhost:4000"

interface WishlistItem {
  organization_id: Organization
  added_at: string
  notes?: string
}

export default function WishlistPage() {
  const { isAuthenticated, loading: authLoading } = useAuth()
  const [wishlist, setWishlist] = useState<WishlistItem[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [, setShowProgramModal] = useState(false)

  useEffect(() => {
    if (authLoading) {
      return // Wait for auth to finish loading
    }

    if (isAuthenticated) {
      // Try to load from cache first for instant loading
      const cached = loadWishlistCache()
      if (cached) {
        setWishlist(cached.wishlist)
        setLoading(false)
        setError(null)
        console.log("✅ Instant load from cached wishlist data")

        // Still fetch fresh data in background if cache is getting old
        const cacheAge = Date.now() - cached.timestamp
        if (cacheAge > 7.5 * 60 * 1000) {
          // Refresh if older than 7.5 minutes
          fetchWishlist(true) // true = background refresh
        }
      } else {
        fetchWishlist()
      }
    } else {
      // Not authenticated, stop loading
      setLoading(false)
    }
  }, [isAuthenticated, authLoading])

  const fetchWishlist = async (isBackgroundRefresh = false) => {
    if (!isBackgroundRefresh) {
      setLoading(true)
      setError(null)
    }

    try {
      const token = localStorage.getItem("auth_token")
      if (!token) {
        throw new Error("No auth token found")
      }

      const wishlistData = await fetchWishlistData(token)
      setWishlist(wishlistData)

      // Save to cache for future instant loading
      saveWishlistCache(wishlistData)

      if (!isBackgroundRefresh) {
        console.log("✅ Wishlist data loaded and cached")
      } else {
        console.log("✅ Wishlist cache refreshed in background")
      }
    } catch (err) {
      if (!isBackgroundRefresh) {
        setError(
          err instanceof Error ? err.message : "Failed to fetch wishlist"
        )
      }
      console.error("Error fetching wishlist:", err)
    } finally {
      if (!isBackgroundRefresh) {
        setLoading(false)
      }
    }
  }

  const handleRemove = async (organizationId: string) => {
    try {
      const token = localStorage.getItem("auth_token")
      const response = await fetch(`${API_BASE_URL}/api/wishlist/remove`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ organization_id: organizationId }),
      })

      if (response.ok) {
        // Remove from local state
        const updatedWishlist = wishlist.filter(
          (item) => item.organization_id._id !== organizationId
        )
        setWishlist(updatedWishlist)

        // Update cache with new data
        saveWishlistCache(updatedWishlist)
      }
    } catch (error) {
      console.error("Error removing from wishlist:", error)
    }
  }

  // Don't redirect, show login prompt instead

  return (
    <SubscriptionLock
      feature="pro"
      featureName="Wishlist"
      description="Save and manage your favorite organizations with a Pro subscription."
    >
      <>
        {/* Main Content */}
        {!authLoading && !isAuthenticated ? (
          <div className="flex items-center justify-center min-h-[calc(100vh-120px)]">
            <div className="text-center max-w-md w-full p-8 bg-[#1A1528]/60 backdrop-blur-xl border border-white/5 rounded-xl">
              <div className="text-6xl mb-6">🔒</div>
              <h2 className="text-2xl md:text-3xl font-bold text-white mb-4">
                Please log in to view your wishlist
              </h2>
              <p className="text-sm md:text-base text-white/70 mb-8">
                Sign in to save and manage your favorite organizations for easy
                access
              </p>
              <div className="flex items-center justify-center gap-3">
                <Link
                  href="/login?redirect=/wishlist"
                  className="px-6 py-2.5 bg-[#1A1528] border border-white/5 hover:border-white/10 text-white rounded-xl font-medium transition-all hover:bg-[#1A1528]/80"
                >
                  Log In
                </Link>
                <Link
                  href="/signup?redirect=/wishlist"
                  className="px-6 py-2.5 bg-[#1A1528]/40 border border-white/5 hover:border-white/10 text-white rounded-xl font-medium transition-all hover:bg-[#1A1528]/60"
                >
                  Sign Up
                </Link>
              </div>
            </div>
          </div>
        ) : loading ? (
          <div className="flex items-center justify-center min-h-[calc(100vh-120px)]">
            <div className="text-center">
              <div className="inline-flex flex-col items-center gap-4">
                <div className="relative">
                  <div className="w-12 h-12 border-2 border-white/10 rounded-full"></div>
                  <div className="absolute top-0 left-0 w-12 h-12 border-2 border-white/40 border-t-transparent rounded-full animate-spin"></div>
                </div>
                <p className="text-white/60 font-medium">
                  Loading your wishlist...
                </p>
              </div>
            </div>
          </div>
        ) : error ? (
          <div className="flex items-center justify-center min-h-[calc(100vh-120px)]">
            <div className="text-center max-w-md w-full p-8 bg-[#1A1528]/60 backdrop-blur-xl border border-red-500/20 rounded-xl">
              <div className="text-6xl mb-6">⚠️</div>
              <h2 className="text-2xl md:text-3xl font-bold text-white mb-4">
                Failed to load wishlist
              </h2>
              <p className="text-sm md:text-base text-white/70 mb-8">{error}</p>
              <button
                onClick={() => {
                  setError(null)
                  fetchWishlist()
                }}
                className="px-6 py-2.5 bg-[#1A1528] border border-white/5 hover:border-white/10 text-white rounded-xl font-medium transition-all hover:bg-[#1A1528]/80"
              >
                Try Again
              </button>
            </div>
          </div>
        ) : wishlist.length === 0 ? (
          <div className="flex items-center justify-center min-h-[calc(100vh-120px)]">
            <div className="text-center max-w-md w-full p-8 bg-[#1A1528]/60 backdrop-blur-xl border border-white/5 rounded-xl">
              <div className="relative inline-flex items-center justify-center mb-6">
                <Heart className="w-16 h-16 text-white/50" strokeWidth={1.5} />
                <Plus
                  className="w-5 h-5 text-white/50 absolute -top-1 -right-1"
                  strokeWidth={3}
                />
              </div>
              <h2 className="text-2xl font-semibold text-white mb-2">
                Your wishlist is empty
              </h2>
              <p className="text-white/70 mb-6">
                Start adding organizations you&apos;re interested in!
              </p>
              <button
                onClick={() => setShowProgramModal(true)}
                className="inline-block px-6 py-3 bg-[#1A1528] border border-white/5 hover:border-white/10 text-white rounded-xl font-medium transition-all hover:bg-[#1A1528]/80"
              >
                Explore Organizations
              </button>
            </div>
          </div>
        ) : (
          <div className="w-full max-w-[95%] mx-auto px-4 sm:px-6 lg:px-8 py-6 md:py-8">
            <div className="mb-8">
              <h1 className="text-2xl md:text-3xl lg:text-4xl font-bold mb-3 flex items-center gap-3">
                <Heart className="w-8 h-8 md:w-10 md:h-10 text-[#B899D6]" />
                <span className="bg-gradient-to-r from-white via-[#B899D6] to-white bg-clip-text text-transparent">
                  My Wishlist
                </span>
              </h1>
              <p className="text-sm md:text-base text-white/70">
                You have {wishlist.length}{" "}
                {wishlist.length === 1 ? "organization" : "organizations"} saved
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {wishlist.map((item) => (
                <div key={item.organization_id._id} className="flex flex-col">
                  <div className="flex-1">
                    <OrganizationCard organization={item.organization_id} />
                  </div>
                  <div className="mt-4 flex items-center gap-2">
                    <button
                      onClick={() => handleRemove(item.organization_id._id)}
                      className="flex-1 px-4 py-2.5 text-sm bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/20 hover:border-red-500/30 rounded-xl transition-all font-medium flex items-center justify-center gap-2"
                    >
                      <Trash2 className="w-4 h-4" />
                      Remove
                    </button>
                    <Link
                      href={`/dashboard/organizations/${item.organization_id.slug}`}
                      className="flex-1 px-4 py-2.5 text-sm bg-[#1A1528]/60 hover:bg-[#1A1528]/80 text-white border border-white/5 hover:border-white/10 rounded-xl transition-all text-center font-medium flex items-center justify-center gap-2"
                    >
                      <ExternalLink className="w-4 h-4" />
                      View Details
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </>
    </SubscriptionLock>
  )
}
