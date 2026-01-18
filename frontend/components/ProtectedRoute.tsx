"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { useAuth } from "@/contexts/AuthContext"
import { getToken } from "@/lib/supabaseAuth"

interface ProtectedRouteProps {
  children: React.ReactNode
}

export function ProtectedRoute({ children }: ProtectedRouteProps) {
  const { isAuthenticated, loading } = useAuth()
  const router = useRouter()
  const [checkingLocalStorage, setCheckingLocalStorage] = useState(true)

  // Check localStorage directly as a fallback while AuthContext is loading
  useEffect(() => {
    // Give AuthContext a moment to initialize
    const timer = setTimeout(() => {
      setCheckingLocalStorage(false)
    }, 500)

    return () => clearTimeout(timer)
  }, [])

  useEffect(() => {
    // Only redirect if:
    // 1. AuthContext is not loading
    // 2. We've given it time to check localStorage
    // 3. User is not authenticated
    // 4. There's no token in localStorage (final check)
    if (!loading && !checkingLocalStorage && !isAuthenticated) {
      const token = getToken()
      const user = localStorage.getItem("user")

      // If we have token and user in localStorage, give AuthContext more time
      // Don't redirect immediately - let the component re-render and check again
      if (token && user) {
        console.log(
          "🔍 ProtectedRoute: Token and user found in localStorage, waiting for AuthContext to sync..."
        )
        // Wait a bit longer for AuthContext to process, then check again
        const timeoutId = setTimeout(() => {
          // Re-check after delay - if still not authenticated, it might be a real issue
          // But give it more time (up to 3 seconds total)
          const recheckToken = getToken()
          const recheckUser = localStorage.getItem("user")
          if (recheckToken && recheckUser && !isAuthenticated) {
            console.log(
              "⏳ ProtectedRoute: Still waiting for AuthContext after delay..."
            )
            // Don't redirect yet - AuthContext might still be processing
            // The component will re-render when AuthContext updates
          }
        }, 1000)

        return () => clearTimeout(timeoutId)
      }

      // No token or user, definitely redirect
      console.log(
        "⚠️ ProtectedRoute: No auth data found, redirecting to login..."
      )
      const currentPath = window.location.pathname
      const redirectUrl = `/login?redirect=${encodeURIComponent(currentPath)}`
      router.push(redirectUrl)
    }
  }, [isAuthenticated, loading, checkingLocalStorage, router])

  // Show loading state while checking authentication
  if (loading || checkingLocalStorage) {
    return (
      <div
        className="flex items-center justify-center min-h-screen"
        suppressHydrationWarning
      >
        <div className="text-center">
          <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-[#8A6FA0] mb-4"></div>
          <p className="text-white/70">Checking authentication...</p>
        </div>
      </div>
    )
  }

  // Check localStorage as final fallback before showing login screen
  // If we have token and user in localStorage but AuthContext says not authenticated,
  // it means AuthContext is still verifying - show loading
  const token = getToken()
  const user = localStorage.getItem("user")
  if (token && user && !isAuthenticated) {
    // We have auth data in localStorage, but AuthContext hasn't finished verifying yet
    // Show loading to give it time
    return (
      <div
        className="flex items-center justify-center min-h-screen"
        suppressHydrationWarning
      >
        <div className="text-center">
          <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-[#8A6FA0] mb-4"></div>
          <p className="text-white/70">Verifying authentication...</p>
        </div>
      </div>
    )
  }

  // Show nothing while redirecting (or show a message)
  if (!isAuthenticated) {
    return (
      <div
        className="flex items-center justify-center min-h-screen"
        suppressHydrationWarning
      >
        <div className="text-center">
          <div className="text-6xl mb-6">🔒</div>
          <h2 className="text-3xl font-bold text-white mb-4">
            Please log in to access this page
          </h2>
          <p className="text-white/70 mb-8 text-base">
            Redirecting to login page...
          </p>
        </div>
      </div>
    )
  }

  // User is authenticated, render children
  return <>{children}</>
}
