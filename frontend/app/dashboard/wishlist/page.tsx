"use client"

import { useState, useEffect } from "react"
import { useAuth } from "@/contexts/AuthContext"
import Link from "next/link"
import { useRouter } from "next/navigation"
import {
  fetchWishlistData,
  saveWishlistCache,
  loadWishlistCache,
} from "@/lib/wishlistPrefetch"
import { Heart, Sparkles, ArrowRight } from "lucide-react"
import { CompassLoader } from "@/components/ui/compass-loader"
import { Organization } from "@/lib/api"
import OrganizationCard from "@/components/OrganizationCard"
import { motion } from "framer-motion"

interface WishlistItem {
  organization_id: Organization
  added_at: string
  notes?: string
}

export default function WishlistPage() {
  const { isAuthenticated, loading: authLoading } = useAuth()
  const router = useRouter()
  const [wishlist, setWishlist] = useState<WishlistItem[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (authLoading) {
      return // Wait for auth to finish loading
    }

    if (isAuthenticated) {
      // Try to load from cache first for instant loading
      const cached = loadWishlistCache()
      if (cached) {
        const validCachedWishlist = cached.wishlist.filter(
          (item: WishlistItem) => item && item.organization_id
        )
        setWishlist(validCachedWishlist)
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
      // Filter out items with missing organization data
      const validWishlistData = wishlistData.filter(
        (item: WishlistItem) => item && item.organization_id
      )

      setWishlist(validWishlistData)

      // Save to cache for future instant loading
      saveWishlistCache(validWishlistData)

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

  const removeItemFromState = (organizationId: string) => {
    // Remove from local state
    const updatedWishlist = wishlist.filter(
      (item) => item.organization_id._id !== organizationId
    )
    setWishlist(updatedWishlist)

    // Update cache with new data
    saveWishlistCache(updatedWishlist)
  }

  return (
    <div className="relative min-h-screen bg-black overflow-hidden">
      {/* Background Elements */}
      <div className="absolute inset-0 z-0 pointer-events-none">
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#80808012_1px,transparent_1px),linear-gradient(to_bottom,#80808012_1px,transparent_1px)] bg-[size:40px_40px]" />
      </div>

      <div className="w-full max-w-none px-4 sm:px-6 lg:px-8 py-12 relative z-10">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8 }}
          className="relative mb-12"
        >
          <div className="w-full bg-black/40 backdrop-blur-xl border border-white/10 rounded-2xl p-2 flex flex-col lg:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-4 px-2">
              <div className="h-10 w-10 rounded-xl bg-white/5 flex items-center justify-center border border-white/5">
                <Heart className="w-5 h-5 text-cyan-500" />
              </div>
              <p className="text-zinc-400 text-sm font-medium">
                Keep track of organizations you&apos;re interested in
                contributing to.
              </p>
            </div>

            <Link href="/dashboard/organizations">
              <div className="group h-9 px-4 rounded-xl bg-white/5 border border-white/10 flex items-center text-white text-sm hover:bg-white/10 hover:border-cyan-500/50 transition-all duration-300 gap-2 cursor-pointer">
                <Sparkles className="w-4 h-4 text-cyan-500" />
                Browse More
              </div>
            </Link>
          </div>
        </motion.div>

        {/* Content */}
        {!authLoading && !isAuthenticated ? (
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="flex flex-col items-center justify-center py-20 text-center"
          >
            <div className="w-24 h-24 bg-zinc-900/50 rounded-3xl flex items-center justify-center mb-8 border border-white/10 backdrop-blur-xl">
              <span className="text-4xl">🔒</span>
            </div>
            <h2 className="text-3xl font-bold text-white mb-4">
              Sign in to view your wishlist
            </h2>
            <p className="text-zinc-400 mb-8 max-w-md">
              Create an account or log in to save your favorite organizations
              and access them from any device.
            </p>
            <div className="flex gap-4">
              <Link
                href="/login?redirect=/dashboard/wishlist"
                className="px-8 py-3 bg-white text-black rounded-xl font-bold hover:bg-zinc-200 transition-colors"
              >
                Log In
              </Link>
              <Link
                href="/signup?redirect=/dashboard/wishlist"
                className="px-8 py-3 bg-zinc-900 text-white border border-zinc-800 rounded-xl font-bold hover:bg-zinc-800 transition-colors"
              >
                Sign Up
              </Link>
            </div>
          </motion.div>
        ) : loading ? (
          <div className="flex flex-col items-center justify-center py-32">
            <CompassLoader size={80} />
            <p className="text-zinc-500 font-medium">
              Loading your favorites...
            </p>
          </div>
        ) : error ? (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="flex flex-col items-center justify-center py-20 text-center"
          >
            <div className="w-20 h-20 bg-red-500/10 rounded-full flex items-center justify-center mb-6">
              <span className="text-3xl">⚠️</span>
            </div>
            <h2 className="text-2xl font-bold text-white mb-2">
              Failed to load wishlist
            </h2>
            <p className="text-zinc-400 mb-8">{error}</p>
            <button
              onClick={() => {
                setError(null)
                fetchWishlist()
              }}
              className="px-6 py-2 bg-zinc-800 hover:bg-zinc-700 text-white rounded-lg font-medium transition-colors"
            >
              Try Again
            </button>
          </motion.div>
        ) : wishlist.length === 0 ? (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex flex-col items-center justify-center py-20 text-center border border-white/5 rounded-3xl bg-white/[0.02] backdrop-blur-sm"
          >
            <div className="relative mb-8">
              <div className="absolute inset-0 bg-cyan-500/20 blur-2xl rounded-full" />
              <div className="relative w-24 h-24 bg-zinc-900 rounded-2xl border border-white/10 flex items-center justify-center">
                <Sparkles className="w-10 h-10 text-cyan-400" />
              </div>
            </div>
            <h2 className="text-2xl md:text-3xl font-bold text-white mb-3">
              Your wishlist is empty
            </h2>
            <p className="text-zinc-400 mb-8 max-w-md">
              Start exploring organizations and save the ones that spark your
              interest. Your future contributions start here.
            </p>
            <button
              onClick={() => router.push("/dashboard/organizations")}
              className="group px-8 py-3 bg-cyan-500 hover:bg-cyan-400 text-black rounded-xl font-bold transition-all flex items-center gap-2"
            >
              Explore Organizations
              <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
            </button>
          </motion.div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {wishlist
              .filter((item) => item && item.organization_id)
              .map((item, index) => (
                <motion.div
                  key={item.organization_id._id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.05 }}
                >
                  <OrganizationCard
                    organization={item.organization_id}
                    initialWishlistState={true}
                    onWishlistChange={(isInWishlist) => {
                      if (!isInWishlist) {
                        removeItemFromState(item.organization_id._id)
                      }
                    }}
                  />
                </motion.div>
              ))}
          </div>
        )}
      </div>
    </div>
  )
}
