// Statistics prefetching utility
import { fetchStatistics, StatisticsResponse } from "@/lib/api"

const STATS_CACHE_KEY = "statistics_cache"
const STATS_CACHE_DURATION = 30 * 60 * 1000 // 30 minutes

interface StatisticsCache {
  stats: StatisticsResponse
  timestamp: number
}

let globalStatsCache: StatisticsCache | null = null
let prefetchPromise: Promise<void> | null = null

// Load statistics cache from localStorage
export const loadStatisticsCache = (): StatisticsCache | null => {
  if (typeof window === "undefined") return null

  try {
    const stored = localStorage.getItem(STATS_CACHE_KEY)
    if (stored) {
      const parsed = JSON.parse(stored) as StatisticsCache
      const now = Date.now()

      // Only return if still valid
      if (now - parsed.timestamp < STATS_CACHE_DURATION) {
        globalStatsCache = parsed
        return parsed
      } else {
        // Clear expired cache
        localStorage.removeItem(STATS_CACHE_KEY)
      }
    }
  } catch (error) {
    console.error("Failed to load statistics cache:", error)
    localStorage.removeItem(STATS_CACHE_KEY)
  }

  return null
}

// Save statistics cache to localStorage
export const saveStatisticsCache = (stats: StatisticsResponse): void => {
  if (typeof window === "undefined") return

  try {
    const cache: StatisticsCache = {
      stats,
      timestamp: Date.now(),
    }

    globalStatsCache = cache

    try {
      localStorage.setItem(STATS_CACHE_KEY, JSON.stringify(cache))
      console.log("✅ Statistics cache saved to localStorage")
    } catch (_storageError) {
      console.warn(
        "localStorage quota exceeded for statistics cache, clearing and retrying"
      )
      // Import emergency cleanup
      import("./organizationsPrefetch").then(({ emergencyCacheCleanup }) => {
        emergencyCacheCleanup()
        try {
          localStorage.setItem(STATS_CACHE_KEY, JSON.stringify(cache))
          console.log("✅ Statistics cache saved after cleanup")
        } catch {
          console.warn("Failed to save statistics cache even after cleanup")
        }
      })
    }
  } catch (error) {
    console.error("Failed to save statistics cache:", error)
  }
}

// Get cached statistics (in-memory first, then localStorage)
export const getCachedStatistics = (): StatisticsCache | null => {
  if (globalStatsCache) {
    const cacheAge = Date.now() - globalStatsCache.timestamp
    if (cacheAge < STATS_CACHE_DURATION) {
      return globalStatsCache
    } else {
      globalStatsCache = null
    }
  }

  return loadStatisticsCache()
}

// Prefetch all statistics data
export const prefetchStatistics = async (): Promise<void> => {
  // If already prefetching, return existing promise
  if (prefetchPromise) {
    return prefetchPromise
  }

  // Check if we already have fresh cache
  const cached = getCachedStatistics()
  if (cached) {
    const cacheAge = Date.now() - cached.timestamp
    if (cacheAge < STATS_CACHE_DURATION / 2) {
      // Don't refetch if cache is less than 15 minutes old
      return Promise.resolve()
    }
  }

  prefetchPromise = (async () => {
    try {
      console.log("📊 Prefetching statistics data...")
      const stats = await fetchStatistics({ limit: 10000 })
      saveStatisticsCache(stats)
      console.log("✅ Statistics data prefetched and cached")
    } catch (error) {
      console.warn("⚠️ Failed to prefetch statistics:", error)
      throw error
    } finally {
      prefetchPromise = null
    }
  })()

  return prefetchPromise
}

// Background prefetch with retry logic
export const backgroundPrefetchStatistics = (): void => {
  if (typeof window === "undefined") return

  // Use requestIdleCallback if available, otherwise setTimeout
  const scheduleWork = (callback: () => void) => {
    if ("requestIdleCallback" in window) {
      requestIdleCallback(callback, { timeout: 5000 })
    } else {
      setTimeout(callback, 1000)
    }
  }

  scheduleWork(() => {
    prefetchStatistics().catch((error) => {
      console.warn("Background statistics prefetch failed:", error)

      // Retry once after 5 seconds
      setTimeout(() => {
        prefetchStatistics().catch(() => {
          console.warn("Statistics prefetch retry also failed")
        })
      }, 5000)
    })
  })
}

// Clear statistics cache
export const clearStatisticsCache = (): void => {
  globalStatsCache = null
  if (typeof window !== "undefined") {
    localStorage.removeItem(STATS_CACHE_KEY)
  }
}
