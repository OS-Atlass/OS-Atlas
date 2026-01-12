// Analytics prefetching utility
import {
  fetchProgramAnalytics,
  fetchUserActivities,
  ProgramAnalyticsResponse,
  UserActivity,
} from "@/lib/api"
import { safeSetItem } from "@/lib/cacheManager"

// Increment this version when the API changes to invalidate old caches
const CACHE_VERSION = "v2"
const ANALYTICS_CACHE_KEY = `analytics_cache_${CACHE_VERSION}`
const USER_ACTIVITIES_CACHE_KEY = `user_activities_cache_${CACHE_VERSION}`
const ANALYTICS_CACHE_DURATION = 15 * 60 * 1000 // 15 minutes
const USER_ACTIVITIES_CACHE_DURATION = 10 * 60 * 1000 // 10 minutes

interface AnalyticsCache {
  [program: string]: {
    data: ProgramAnalyticsResponse
    timestamp: number
  }
}

interface UserActivitiesCache {
  activities: UserActivity[]
  timestamp: number
}

let globalAnalyticsCache: AnalyticsCache = {}
let globalUserActivitiesCache: UserActivitiesCache | null = null
const prefetchPromises: Map<string, Promise<void>> = new Map()

// Load analytics cache from localStorage
export const loadAnalyticsCache = (): AnalyticsCache => {
  if (typeof window === "undefined") return {}

  try {
    const stored = localStorage.getItem(ANALYTICS_CACHE_KEY)
    if (stored) {
      const parsed = JSON.parse(stored) as AnalyticsCache
      const now = Date.now()

      // Filter out expired entries
      const validEntries: AnalyticsCache = {}
      Object.entries(parsed).forEach(([program, cache]) => {
        if (now - cache.timestamp < ANALYTICS_CACHE_DURATION) {
          validEntries[program] = cache
        }
      })

      globalAnalyticsCache = validEntries
      return validEntries
    }
  } catch (error) {
    console.error("Failed to load analytics cache:", error)
    localStorage.removeItem(ANALYTICS_CACHE_KEY)
  }

  return {}
}

// Save analytics cache to localStorage
export const saveAnalyticsCache = (
  program: string,
  data: ProgramAnalyticsResponse
): void => {
  if (typeof window === "undefined") return

  try {
    globalAnalyticsCache[program] = {
      data,
      timestamp: Date.now(),
    }

    const success = safeSetItem(
      ANALYTICS_CACHE_KEY,
      JSON.stringify(globalAnalyticsCache)
    )
    if (success) {
      console.log(`✅ Analytics cache saved for program: ${program}`)
    }
  } catch (error) {
    console.error("Failed to save analytics cache:", error)
  }
}

// Load user activities cache
export const loadUserActivitiesCache = (): UserActivitiesCache | null => {
  if (typeof window === "undefined") return null

  try {
    const stored = localStorage.getItem(USER_ACTIVITIES_CACHE_KEY)
    if (stored) {
      const parsed = JSON.parse(stored) as UserActivitiesCache
      const now = Date.now()

      if (now - parsed.timestamp < USER_ACTIVITIES_CACHE_DURATION) {
        globalUserActivitiesCache = parsed
        return parsed
      } else {
        localStorage.removeItem(USER_ACTIVITIES_CACHE_KEY)
      }
    }
  } catch (error) {
    console.error("Failed to load user activities cache:", error)
    localStorage.removeItem(USER_ACTIVITIES_CACHE_KEY)
  }

  return null
}

// Save user activities cache
export const saveUserActivitiesCache = (activities: UserActivity[]): void => {
  if (typeof window === "undefined") return

  try {
    const cache: UserActivitiesCache = {
      activities,
      timestamp: Date.now(),
    }

    globalUserActivitiesCache = cache

    const success = safeSetItem(
      USER_ACTIVITIES_CACHE_KEY,
      JSON.stringify(cache)
    )
    if (success) {
      console.log("✅ User activities cache saved")
    }
  } catch (error) {
    console.error("Failed to save user activities cache:", error)
  }
}

// Get cached analytics for a program
export const getCachedAnalytics = (
  program: string
): ProgramAnalyticsResponse | null => {
  if (globalAnalyticsCache[program]) {
    const cache = globalAnalyticsCache[program]
    const cacheAge = Date.now() - cache.timestamp
    if (cacheAge < ANALYTICS_CACHE_DURATION) {
      return cache.data
    } else {
      delete globalAnalyticsCache[program]
    }
  }

  // Try loading from localStorage
  const loadedCache = loadAnalyticsCache()
  return loadedCache[program]?.data || null
}

// Get cached user activities
export const getCachedUserActivities = (): UserActivity[] | null => {
  if (globalUserActivitiesCache) {
    const cacheAge = Date.now() - globalUserActivitiesCache.timestamp
    if (cacheAge < USER_ACTIVITIES_CACHE_DURATION) {
      return globalUserActivitiesCache.activities
    } else {
      globalUserActivitiesCache = null
    }
  }

  // Try loading from localStorage
  const loadedCache = loadUserActivitiesCache()
  return loadedCache?.activities || null
}

// Prefetch analytics for a specific program
export const prefetchAnalytics = async (
  token: string,
  program: string
): Promise<void> => {
  const cacheKey = `analytics_${program}`

  // If already prefetching, return existing promise
  if (prefetchPromises.has(cacheKey)) {
    return prefetchPromises.get(cacheKey)!
  }

  // Check if we already have fresh cache
  const cached = getCachedAnalytics(program)
  if (cached) {
    const cacheAge =
      Date.now() - (globalAnalyticsCache[program]?.timestamp || 0)
    if (cacheAge < ANALYTICS_CACHE_DURATION / 2) {
      // Don't refetch if cache is less than 7.5 minutes old
      return Promise.resolve()
    }
  }

  const promise = (async () => {
    try {
      console.log(`📊 Prefetching analytics for program: ${program}`)
      const data = await fetchProgramAnalytics(
        token,
        program as "GSoC" | "LFX" | "SoB" | "ESoC"
      )
      saveAnalyticsCache(program, data)
      console.log(`✅ Analytics prefetched for program: ${program}`)
    } catch (error) {
      console.warn(`⚠️ Failed to prefetch analytics for ${program}:`, error)
      throw error
    } finally {
      prefetchPromises.delete(cacheKey)
    }
  })()

  prefetchPromises.set(cacheKey, promise)
  return promise
}

// Prefetch user activities
export const prefetchUserActivities = async (token: string): Promise<void> => {
  const cacheKey = "user_activities"

  // If already prefetching, return existing promise
  if (prefetchPromises.has(cacheKey)) {
    return prefetchPromises.get(cacheKey)!
  }

  // Check if we already have fresh cache
  const cached = getCachedUserActivities()
  if (cached) {
    const cacheAge = Date.now() - (globalUserActivitiesCache?.timestamp || 0)
    if (cacheAge < USER_ACTIVITIES_CACHE_DURATION / 2) {
      // Don't refetch if cache is less than 5 minutes old
      return Promise.resolve()
    }
  }

  const promise = (async () => {
    try {
      console.log("📊 Prefetching user activities...")
      const response = await fetchUserActivities(token)
      saveUserActivitiesCache(response.activities)
      console.log("✅ User activities prefetched")
    } catch (error) {
      console.warn("⚠️ Failed to prefetch user activities:", error)
      throw error
    } finally {
      prefetchPromises.delete(cacheKey)
    }
  })()

  prefetchPromises.set(cacheKey, promise)
  return promise
}

// Prefetch analytics for all programs
export const prefetchAllAnalytics = async (token: string): Promise<void> => {
  try {
    console.log("📊 Prefetching analytics for all programs...")

    const programs = ["GSoC", "LFX", "SoB", "ESoC"]

    // Prefetch in parallel but with small delays to avoid overwhelming the server
    const prefetchPromises = programs.map(
      (program, index) =>
        new Promise<void>((resolve) => {
          setTimeout(() => {
            prefetchAnalytics(token, program)
              .then(resolve)
              .catch(() => resolve())
          }, index * 2000) // 2000ms delay between each program
        })
    )

    await Promise.allSettled(prefetchPromises)

    // Also prefetch user activities
    await prefetchUserActivities(token).catch(() => {
      // Ignore errors for user activities
    })

    console.log("✅ All analytics data prefetched")
  } catch (error) {
    console.warn("⚠️ Failed to prefetch all analytics:", error)
  }
}

// Background prefetch with retry logic
export const backgroundPrefetchAnalytics = (token: string): void => {
  if (typeof window === "undefined" || !token) return

  const scheduleWork = (callback: () => void) => {
    if ("requestIdleCallback" in window) {
      requestIdleCallback(callback, { timeout: 5000 })
    } else {
      setTimeout(callback, 1000)
    }
  }

  scheduleWork(() => {
    prefetchAllAnalytics(token).catch((error) => {
      console.warn("Background analytics prefetch failed:", error)

      // Retry once after 5 seconds
      setTimeout(() => {
        prefetchAllAnalytics(token).catch(() => {
          console.warn("Analytics prefetch retry also failed")
        })
      }, 5000)
    })
  })
}

// Clear analytics caches
export const clearAnalyticsCaches = (): void => {
  globalAnalyticsCache = {}
  globalUserActivitiesCache = null
  prefetchPromises.clear()

  if (typeof window !== "undefined") {
    try {
      localStorage.removeItem(ANALYTICS_CACHE_KEY)
      localStorage.removeItem(USER_ACTIVITIES_CACHE_KEY)
      console.log("✅ Analytics caches cleared")
    } catch (error) {
      console.error("Failed to clear analytics caches:", error)
    }
  }
}
