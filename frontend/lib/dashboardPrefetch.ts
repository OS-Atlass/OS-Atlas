// Dashboard stats prefetching utility
import { safeSetItem } from "@/lib/cacheManager"
import { fetchWishlistData, loadWishlistCache } from "./wishlistPrefetch"

const DASHBOARD_STATS_CACHE_KEY = "dashboard_stats_cache"
const DASHBOARD_STATS_CACHE_DURATION = 5 * 60 * 1000 // 5 minutes

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL ||
  process.env.NEXT_PUBLIC_API_URL ||
  "https://os-atlas-backend-689708011722.us-central1.run.app"

interface DashboardStats {
  wishlistCount: number
  alertsCount: number
  contributingOrgsCount: number
  upcomingSessionsCount: number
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
  contributingOrgsCount: number
  upcomingSessionsCount: number
}): void => {
  if (typeof window === "undefined") return

  try {
    const cache: DashboardStats = {
      wishlistCount: stats.wishlistCount,
      alertsCount: stats.alertsCount,
      contributingOrgsCount: stats.contributingOrgsCount,
      upcomingSessionsCount: stats.upcomingSessionsCount,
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
  contributingOrgsCount: number
  upcomingSessionsCount: number
} | null => {
  if (globalDashboardStatsCache) {
    const cacheAge = Date.now() - globalDashboardStatsCache.timestamp
    if (cacheAge < DASHBOARD_STATS_CACHE_DURATION) {
      // Sync with wishlist cache if available
      const wishlistCache = loadWishlistCache()
      if (wishlistCache) {
        globalDashboardStatsCache.wishlistCount = wishlistCache.wishlist.length
      }

      return {
        wishlistCount: globalDashboardStatsCache.wishlistCount,
        alertsCount: globalDashboardStatsCache.alertsCount,
        contributingOrgsCount:
          globalDashboardStatsCache.contributingOrgsCount || 0,
        upcomingSessionsCount:
          globalDashboardStatsCache.upcomingSessionsCount || 0,
      }
    } else {
      globalDashboardStatsCache = null
    }
  }

  // Try loading from localStorage
  const loadedCache = loadDashboardStatsCache()

  if (loadedCache) {
    // Sync with wishlist cache to ensure accurate count
    const wishlistCache = loadWishlistCache()
    if (wishlistCache) {
      loadedCache.wishlistCount = wishlistCache.wishlist.length
    }

    return {
      wishlistCount: loadedCache.wishlistCount,
      alertsCount: loadedCache.alertsCount,
      contributingOrgsCount: loadedCache.contributingOrgsCount || 0,
      upcomingSessionsCount: loadedCache.upcomingSessionsCount || 0,
    }
  }

  return null
}

// Fetch dashboard stats efficiently
export const fetchDashboardStats = async (
  token: string
): Promise<{
  wishlistCount: number
  alertsCount: number
  contributingOrgsCount: number
  upcomingSessionsCount: number
}> => {
  try {
    // Fetch all stats in parallel for better performance
    const [
      wishlistResponse,
      alertsResponse,
      prsResponse,
      issuesResponse,
      sessionsResponse,
    ] = await Promise.allSettled([
      fetchWishlistData(token),
      fetch(`${API_BASE_URL}/api/email-alerts`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }),
      fetch(`${API_BASE_URL}/api/analytics/prs`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }),
      fetch(`${API_BASE_URL}/api/analytics/issues/opened`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }),
      fetch(`${API_BASE_URL}/api/mentor/sessions`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }),
    ])

    let wishlistCount = 0
    let alertsCount = 0
    let contributingOrgsCount = 0
    let upcomingSessionsCount = 0

    // Process wishlist response
    if (wishlistResponse.status === "fulfilled") {
      try {
        const wishlistItems = wishlistResponse.value
        wishlistCount = wishlistItems?.length || 0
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

    // Calculate Active Contributing Orgs (Active Orgs 30d)
    try {
      const uniqueOrgs = new Set<string>()
      const thirtyDaysAgo = new Date()
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30)

      // Process PRs
      if (prsResponse.status === "fulfilled" && prsResponse.value.ok) {
        const prsData = await prsResponse.value.json()
        if (prsData.prs && Array.isArray(prsData.prs)) {
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          prsData.prs.forEach((pr: any) => {
            if (new Date(pr.updatedAt) >= thirtyDaysAgo) {
              // Extract org name from repository.fullName (owner/repo)
              const fullName = pr.repository?.fullName || ""
              const orgName = fullName.split("/")[0]
              if (orgName) uniqueOrgs.add(orgName.toLowerCase())
            }
          })
        }
      }

      // Process Issues
      if (issuesResponse.status === "fulfilled" && issuesResponse.value.ok) {
        const issuesData = await issuesResponse.value.json()
        if (issuesData.issues && Array.isArray(issuesData.issues)) {
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          issuesData.issues.forEach((issue: any) => {
            if (new Date(issue.updatedAt) >= thirtyDaysAgo) {
              const fullName = issue.repository?.fullName || ""
              const orgName = fullName.split("/")[0]
              if (orgName) uniqueOrgs.add(orgName.toLowerCase())
            }
          })
        }
      }

      contributingOrgsCount = uniqueOrgs.size
    } catch (error) {
      console.warn("Failed to calculate active orgs count:", error)
    }

    // Process sessions response (Upcoming Sessions)
    if (sessionsResponse.status === "fulfilled" && sessionsResponse.value.ok) {
      try {
        const sessionsData = await sessionsResponse.value.json()
        const now = new Date()
        upcomingSessionsCount = (sessionsData.sessions || []).filter(
          (s: { status: string; startTime: string }) =>
            s.status === "ACCEPTED" &&
            s.startTime &&
            new Date(s.startTime) > now
        ).length
      } catch (error) {
        console.warn("Failed to parse sessions data:", error)
      }
    }

    const stats = {
      wishlistCount,
      alertsCount,
      contributingOrgsCount,
      upcomingSessionsCount,
    }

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
