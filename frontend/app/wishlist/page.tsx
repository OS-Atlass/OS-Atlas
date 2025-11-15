"use client"

import { useState, useEffect } from "react"
import { useAuth } from "@/contexts/AuthContext"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { Organization } from "@/lib/api"
import OrganizationCard from "@/components/OrganizationCard"
import { ThemeSwitcher } from "@/components/theme-switcher"
import Header from "@/components/Header"
import NavigationSidebar from "@/components/NavigationSidebar"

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
  const router = useRouter()
  const [wishlist, setWishlist] = useState<WishlistItem[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      router.push("/login")
      return
    }

    if (isAuthenticated) {
      fetchWishlist()
    }
  }, [isAuthenticated, authLoading, router])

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

  if (authLoading || loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-orange-600"></div>
          <p className="mt-4 text-muted-foreground">Loading your wishlist...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="relative min-h-screen">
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
        {/* Top Banner */}
        <div className={`bg-green-600 dark:bg-green-700 text-white py-3 px-4 transition-all duration-300 ${sidebarCollapsed ? "lg:ml-16" : "lg:ml-56"}`}>
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <Link
              href="/organizations"
              className="text-white hover:text-green-100 transition-colors"
            >
              ← Back to Organizations
            </Link>
            <span className="text-sm opacity-80">|</span>
            <p className="text-sm">
              Your saved organizations - Apply when you&apos;re ready!
            </p>
          </div>
          <ThemeSwitcher />
        </div>
      </div>

      {/* Main Content */}
      <div className={`max-w-7xl mx-auto px-4 py-8 transition-all duration-300 ${sidebarCollapsed ? "lg:ml-16" : "lg:ml-56"}`}>
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-foreground mb-2">
            ❤️ My Wishlist
          </h1>
          <p className="text-muted-foreground">
            You have {wishlist.length}{" "}
            {wishlist.length === 1 ? "organization" : "organizations"} saved
          </p>
        </div>

        {error && (
          <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-4 mb-6">
            <p className="text-red-800 dark:text-red-200">{error}</p>
          </div>
        )}

        {wishlist.length === 0 ? (
          <div className="text-center py-16">
            <div className="text-6xl mb-4">💔</div>
            <h2 className="text-xl font-semibold text-foreground mb-2">
              Your wishlist is empty
            </h2>
            <p className="text-muted-foreground mb-6">
              Start adding organizations you&apos;re interested in!
            </p>
            <Link
              href="/organizations"
              className="inline-block px-6 py-3 bg-orange-600 hover:bg-orange-700 text-white rounded-lg font-medium transition-colors"
            >
              Explore Organizations
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {wishlist.map((item) => (
              <div key={item.organization_id._id} className="relative">
                <OrganizationCard organization={item.organization_id} />
                <div className="mt-2 flex items-center gap-2">
                  <button
                    onClick={() => handleRemove(item.organization_id._id)}
                    className="flex-1 px-3 py-2 text-sm bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 border border-red-200 dark:border-red-800 rounded-lg hover:bg-red-100 dark:hover:bg-red-900/30 transition-colors"
                  >
                    🗑️ Remove
                  </button>
                  <a
                    href={`/organizations/${item.organization_id.slug}`}
                    className="flex-1 px-3 py-2 text-sm bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400 border border-blue-200 dark:border-blue-800 rounded-lg hover:bg-blue-100 dark:hover:bg-blue-900/30 transition-colors text-center"
                  >
                    View Details
                  </a>
                </div>
              </div>
            ))}
          </div>
        )}
        </div>
      </div>
    </div>
  )
}
