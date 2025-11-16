"use client"

import { useState, useEffect } from "react"
import { useAuth } from "@/contexts/AuthContext"
import Link from "next/link"
import { Home, Heart, Plus } from "lucide-react"
import { Organization } from "@/lib/api"
import OrganizationCard from "@/components/OrganizationCard"
import Header from "@/components/Header"
import NavigationSidebar from "@/components/NavigationSidebar"
import ProgramSelectionModal from "@/components/ProgramSelectionModal"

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
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const { isAuthenticated, loading: authLoading } = useAuth()
  const [wishlist, setWishlist] = useState<WishlistItem[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [showProgramModal, setShowProgramModal] = useState(false)

  useEffect(() => {
    if (authLoading) {
      return // Wait for auth to finish loading
    }

    if (isAuthenticated) {
      fetchWishlist()
    } else {
      // Not authenticated, stop loading
      setLoading(false)
    }
  }, [isAuthenticated, authLoading])

  const fetchWishlist = async () => {
    setLoading(true)
    setError(null)

    try {
      const token = localStorage.getItem("auth_token")
      const response = await fetch(`${API_BASE_URL}/api/wishlist`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      })

      if (!response.ok) {
        throw new Error("Failed to fetch wishlist")
      }

      const data = await response.json()
      setWishlist(data.wishlist?.items || [])
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to fetch wishlist")
      console.error("Error fetching wishlist:", err)
    } finally {
      setLoading(false)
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
        setWishlist((prev) =>
          prev.filter((item) => item.organization_id._id !== organizationId)
        )
      }
    } catch (error) {
      console.error("Error removing from wishlist:", error)
    }
  }

  // Don't redirect, show login prompt instead

  return (
    <div className="relative min-h-screen">
      {/* Program Selection Modal */}
      <ProgramSelectionModal
        isOpen={showProgramModal}
        onClose={() => setShowProgramModal(false)}
      />

      {/* Background matching landing page */}
      <div className="fixed inset-0 bg-gradient-to-b from-[#0F0B18] via-[#1A1528] to-[#271E37] -z-10" />

      {/* Flowing Organic Shapes - Purple */}
      <div className="fixed top-0 left-0 w-full h-1/2 bg-gradient-to-br from-[#533F67]/20 via-[#8A6FA0]/15 to-transparent rounded-b-[50%] blur-3xl -z-10" />
      <div className="fixed bottom-0 right-0 w-full h-1/2 bg-gradient-to-tl from-[#8A6FA0]/20 via-[#533F67]/15 to-transparent rounded-t-[50%] blur-3xl -z-10" />

      {/* Radial Gradients for Depth */}
      <div className="fixed inset-0 bg-[radial-gradient(ellipse_at_20%_30%,rgba(138,111,160,0.15),transparent_60%)] -z-10" />
      <div className="fixed inset-0 bg-[radial-gradient(ellipse_at_80%_70%,rgba(83,63,103,0.15),transparent_60%)] -z-10" />

      <div className="relative z-0">
        <Header />
        <NavigationSidebar onCollapseChange={setSidebarCollapsed} />

        {/* Breadcrumb Navigation */}
        <div
          className={`bg-[#271E37]/40 backdrop-blur-sm border-b border-[#8A6FA0]/30 py-3 px-4 pt-20 transition-all duration-300 ${sidebarCollapsed ? "lg:ml-16" : "lg:ml-56"}`}
        >
          <div className="max-w-7xl mx-auto">
            <nav className="flex items-center gap-2 text-sm">
              <Link
                href="/"
                className="flex items-center gap-1 text-white/70 hover:text-white transition-colors"
              >
                <Home className="w-4 h-4" />
                <span>Home</span>
              </Link>
              <span className="text-white/50">/</span>
              <Link
                href="/organizations"
                className="text-white/70 hover:text-white transition-colors"
              >
                Organizations
              </Link>
              <span className="text-white/50">/</span>
              <span className="text-white font-medium">My Wishlist</span>
            </nav>
          </div>
        </div>

        {/* Main Content */}
        {!authLoading && !isAuthenticated ? (
          <div
            className={`flex items-center justify-center min-h-[calc(100vh-120px)] transition-all duration-300 ${sidebarCollapsed ? "lg:ml-16" : "lg:ml-56"}`}
          >
            <div className="text-center max-w-md w-full">
              <div className="text-6xl mb-6">🔒</div>
              <h2 className="text-3xl font-bold text-white mb-4">
                Please log in to view your wishlist
              </h2>
              <p className="text-white/70 mb-8 text-base">
                Sign in to save and manage your favorite organizations for easy
                access
              </p>
              <div className="flex items-center justify-center gap-4">
                <Link
                  href="/login?redirect=/wishlist"
                  className="px-6 py-2.5 bg-[#8A6FA0] hover:bg-[#8A6FA0]/90 text-white rounded-lg font-medium transition-all"
                >
                  Log In
                </Link>
                <Link
                  href="/signup?redirect=/wishlist"
                  className="px-6 py-2.5 bg-white hover:bg-white/90 text-[#533F67] rounded-lg font-medium transition-all"
                >
                  Sign Up
                </Link>
              </div>
            </div>
          </div>
        ) : loading ? (
          <div
            className={`flex items-center justify-center min-h-[calc(100vh-120px)] transition-all duration-300 ${sidebarCollapsed ? "lg:ml-16" : "lg:ml-56"}`}
          >
            <div className="text-center">
              <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-[#8A6FA0]"></div>
              <p className="mt-4 text-white/70">Loading your wishlist...</p>
            </div>
          </div>
        ) : wishlist.length === 0 ? (
          <div
            className={`flex items-center justify-center min-h-[calc(100vh-120px)] transition-all duration-300 ${sidebarCollapsed ? "lg:ml-16" : "lg:ml-56"}`}
          >
            <div className="text-center max-w-md w-full">
              <div className="relative inline-flex items-center justify-center mb-4">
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
                className="inline-block px-6 py-3 bg-[#8A6FA0]/30 hover:bg-[#8A6FA0]/40 text-white rounded-lg font-medium transition-all border border-[#8A6FA0]/50 shadow-lg hover:shadow-xl"
              >
                Explore Organizations
              </button>
            </div>
          </div>
        ) : (
          <div
            className={`max-w-7xl mx-auto px-4 py-8 transition-all duration-300 ${sidebarCollapsed ? "lg:ml-16" : "lg:ml-56"}`}
          >
            <div className="mb-8">
              <h1 className="text-4xl font-bold mb-3 flex items-center gap-3">
                <span className="text-4xl"></span>
                <span className="bg-gradient-to-r from-white via-[#B899D6] to-white bg-clip-text text-transparent">
                  My Wishlist
                </span>
              </h1>
              <p className="text-lg text-white/70">
                You have {wishlist.length}{" "}
                {wishlist.length === 1 ? "organization" : "organizations"} saved
              </p>
            </div>

            {error && (
              <div className="bg-red-900/20 backdrop-blur-md border border-red-500/30 rounded-xl p-4 mb-6 text-red-200">
                <p>{error}</p>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {wishlist.map((item) => (
                <div key={item.organization_id._id} className="flex flex-col">
                  <div className="flex-1">
                    <OrganizationCard organization={item.organization_id} />
                  </div>
                  <div className="mt-3 flex items-center gap-2">
                    <button
                      onClick={() => handleRemove(item.organization_id._id)}
                      className="flex-1 px-3 py-2 text-sm bg-red-900/20 hover:bg-red-900/30 text-red-300 border border-red-500/30 rounded-lg transition-all font-medium"
                    >
                      🗑️ Remove
                    </button>
                    <Link
                      href={`/organizations/${item.organization_id.slug}`}
                      className="flex-1 px-3 py-2 text-sm bg-[#8A6FA0]/30 hover:bg-[#8A6FA0]/40 text-white border border-[#8A6FA0]/50 rounded-lg transition-all text-center font-medium"
                    >
                      View Details
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
