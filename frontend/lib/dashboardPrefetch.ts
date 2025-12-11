// Dashboard stats prefetching utility
import { safeSetItem } from "@/lib/cacheManager"

const DASHBOARD_STATS_CACHE_KEY = "dashboard_stats_cache"
const DASHBOARD_STATS_CACHE_DURATION = 5 * 60 * 1000 // 5 minutes

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL ||
  process.env.NEXT_PUBLIC_API_URL ||
  "https://os-atlas-backend-689708011722.us-central1.run.app"

interface DashboardStats {
  wishlistCount: number
  alertsCount: number
  timestamp: number
}

let globalDashboardStatsCache: DashboardStats | null = null
let prefetchPromise: Promise<void> | null = null

// Load dashboard stats cache from localStorage
export const loadDashboardStatsCache = (): DashboardStats | null => {
  if (typeof window === "undefined") return null

  try {
    const stored = localStorage.getItem(DASHBOARD_STATS_CACHE_KEY)
    if (stored) {
      const parsed = JSON.parse(stored) as DashboardStats
      const now = Date.now()

      if (now - parsed.timestamp < DASHBOARD_STATS_CACHE_DURATION) {
        globalDashboardStatsCache = parsed
        return parsed
      } else {
        localStorage.removeItem(DASHBOARD_STATS_CACHE_KEY)
      }
    }
  } catch (error) {
    console.error("Failed to load dashboard stats cache:", error)
    localStorage.removeItem(DASHBOARD_STATS_CACHE_KEY)
  }

  return null
}

// Save dashboard stats cache to localStorage
export const saveDashboardStatsCache = (stats: {
  wishlistCount: number
  alertsCount: number
}): void => {
  if (typeof window === "undefined") return

  try {
    const cache: DashboardStats = {
      wishlistCount: stats.wishlistCount,
      alertsCount: stats.alertsCount,
      timestamp: Date.now(),
    }

    globalDashboardStatsCache = cache

    const success = safeSetItem(
      DASHBOARD_STATS_CACHE_KEY,
      JSON.stringify(cache)
    )
    if (success) {
      console.log("✅ Dashboard stats cache saved")
    }
  } catch (error) {
    console.error("Failed to save dashboard stats cache:", error)
  }
}

// Get cached dashboard stats
export const getCachedDashboardStats = (): {
  wishlistCount: number
  alertsCount: number
} | null => {
  if (globalDashboardStatsCache) {
    const cacheAge = Date.now() - globalDashboardStatsCache.timestamp
    if (cacheAge < DASHBOARD_STATS_CACHE_DURATION) {
      return {
        wishlistCount: globalDashboardStatsCache.wishlistCount,
        alertsCount: globalDashboardStatsCache.alertsCount,
      }
    } else {
      globalDashboardStatsCache = null
    }
  }

  // Try loading from localStorage
  const loadedCache = loadDashboardStatsCache()
  return loadedCache
    ? {
        wishlistCount: loadedCache.wishlistCount,
        alertsCount: loadedCache.alertsCount,
      }
    : null
}

// Fetch dashboard stats efficiently
export const fetchDashboardStats = async (
  token: string
): Promise<{ wishlistCount: number; alertsCount: number }> => {
  try {
    // Fetch both stats in parallel for better performance
    const [wishlistResponse, alertsResponse] = await Promise.allSettled([
      fetch(`${API_BASE_URL}/api/wishlist`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }),
      fetch(`${API_BASE_URL}/api/email-alerts`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }),
    ])

    let wishlistCount = 0
    let alertsCount = 0

    // Process wishlist response
    if (wishlistResponse.status === "fulfilled" && wishlistResponse.value.ok) {
      try {
        const wishlistData = await wishlistResponse.value.json()
        wishlistCount = wishlistData.wishlist?.items?.length || 0
      } catch (error) {
        console.warn("Failed to parse wishlist data:", error)
      }
    }

    // Process alerts response
    if (alertsResponse.status === "fulfilled" && alertsResponse.value.ok) {
      try {
        const alertsData = await alertsResponse.value.json()
        alertsCount = alertsData.alerts?.length || 0
      } catch (error) {
        console.warn("Failed to parse alerts data:", error)
      }
    }

    const stats = { wishlistCount, alertsCount }

    // Save to cache
    saveDashboardStatsCache(stats)

    return stats
  } catch (error) {
    console.error("Failed to fetch dashboard stats:", error)
    throw error
  }
}

// Prefetch dashboard stats
export const prefetchDashboardStats = async (token: string): Promise<void> => {
  // If already prefetching, return existing promise
  if (prefetchPromise) {
    return prefetchPromise
  }

  // Check if we already have fresh cache
  const cached = getCachedDashboardStats()
  if (cached) {
    const cacheAge = Date.now() - (globalDashboardStatsCache?.timestamp || 0)
    if (cacheAge < DASHBOARD_STATS_CACHE_DURATION / 2) {
      // Don't refetch if cache is less than 2.5 minutes old
      return Promise.resolve()
    }
  }

  prefetchPromise = (async () => {
    try {
      console.log("📊 Prefetching dashboard stats...")
      await fetchDashboardStats(token)
      console.log("✅ Dashboard stats prefetched")
    } catch (error) {
      console.warn("⚠️ Failed to prefetch dashboard stats:", error)
      throw error
    } finally {
      prefetchPromise = null
    }
  })()

  return prefetchPromise
}

// Background prefetch with retry logic
export const backgroundPrefetchDashboardStats = (token: string): void => {
  if (typeof window === "undefined" || !token) return

  const scheduleWork = (callback: () => void) => {
    if ("requestIdleCallback" in window) {
      requestIdleCallback(callback, { timeout: 3000 })
    } else {
      setTimeout(callback, 500)
    }
  }

  scheduleWork(() => {
    prefetchDashboardStats(token).catch((error) => {
      console.warn("Background dashboard stats prefetch failed:", error)

      // Retry once after 3 seconds
      setTimeout(() => {
        prefetchDashboardStats(token).catch(() => {
          console.warn("Dashboard stats prefetch retry also failed")
        })
      }, 3000)
    })
  })
}

// Clear dashboard stats cache
export const clearDashboardStatsCache = (): void => {
  globalDashboardStatsCache = null
  prefetchPromise = null

  if (typeof window !== "undefined") {
    try {
      localStorage.removeItem(DASHBOARD_STATS_CACHE_KEY)
      console.log("✅ Dashboard stats cache cleared")
    } catch (error) {
      console.error("Failed to clear dashboard stats cache:", error)
    }
  }
}
