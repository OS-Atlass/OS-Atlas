// Global cache management utility
export const CACHE_KEYS = {
  ORGANIZATIONS: "organizations_cache",
  FILTER_OPTIONS: "filter_options_cache",
  INDIVIDUAL_ORG: "individual_org_cache_v2",
  STATISTICS: "statistics_cache",
  WISHLIST: "wishlist_cache",
  SHOWCASE: "showcase_cache",
} as const

// Get localStorage usage info
export const getStorageInfo = (): {
  used: number
  available: number
  total: number
  usedMB: number
  availableMB: number
  totalMB: number
  percentage: number
} => {
  if (typeof window === "undefined") {
    return {
      used: 0,
      available: 0,
      total: 0,
      usedMB: 0,
      availableMB: 0,
      totalMB: 0,
      percentage: 0,
    }
  }

  let used = 0
  for (const key in localStorage) {
    if (localStorage.hasOwnProperty(key)) {
      used += localStorage.getItem(key)?.length || 0
    }
  }

  // Estimate total available (usually 5-10MB, we'll use 8MB as conservative estimate)
  const total = 8 * 1024 * 1024 // 8MB in characters (UTF-16 = 2 bytes per char)
  const available = Math.max(0, total - used)

  return {
    used,
    available,
    total,
    usedMB: Math.round((used / 1024 / 1024) * 100) / 100,
    availableMB: Math.round((available / 1024 / 1024) * 100) / 100,
    totalMB: Math.round((total / 1024 / 1024) * 100) / 100,
    percentage: Math.round((used / total) * 100),
  }
}

// Get cache sizes for each cache type
export const getCacheSizes = (): Record<
  string,
  { size: number; sizeMB: number }
> => {
  if (typeof window === "undefined") return {}

  const sizes: Record<string, { size: number; sizeMB: number }> = {}

  Object.values(CACHE_KEYS).forEach((key) => {
    const item = localStorage.getItem(key)
    const size = item?.length || 0
    sizes[key] = {
      size,
      sizeMB: Math.round((size / 1024 / 1024) * 100) / 100,
    }
  })

  return sizes
}

// Clear specific cache
export const clearCache = (cacheKey: string): void => {
  if (typeof window === "undefined") return

  try {
    localStorage.removeItem(cacheKey)
    console.log(`✅ Cleared cache: ${cacheKey}`)
  } catch (error) {
    console.error(`Failed to clear cache ${cacheKey}:`, error)
  }
}

// Clear all caches
export const clearAllCaches = (): void => {
  if (typeof window === "undefined") return

  try {
    Object.values(CACHE_KEYS).forEach((key) => {
      localStorage.removeItem(key)
    })
    console.log("✅ All caches cleared")
  } catch (error) {
    console.error("Failed to clear all caches:", error)
  }
}

// Smart cache cleanup - removes least recently used caches
export const smartCacheCleanup = (): void => {
  if (typeof window === "undefined") return

  try {
    const storageInfo = getStorageInfo()

    // If we're using more than 80% of storage, start cleanup
    if (storageInfo.percentage > 80) {
      console.warn(
        `🚨 Storage usage high (${storageInfo.percentage}%), starting smart cleanup`
      )

      // Priority order for cache removal (least important first)
      const cleanupOrder = [
        CACHE_KEYS.INDIVIDUAL_ORG, // Individual orgs can be refetched quickly
        CACHE_KEYS.SHOWCASE, // Showcase data changes less frequently
        CACHE_KEYS.WISHLIST, // User-specific, smaller impact
        CACHE_KEYS.FILTER_OPTIONS, // Can be refetched quickly
        CACHE_KEYS.ORGANIZATIONS, // Important but can be rebuilt
        CACHE_KEYS.STATISTICS, // Most expensive to rebuild, keep last
      ]

      for (const cacheKey of cleanupOrder) {
        clearCache(cacheKey)

        const newStorageInfo = getStorageInfo()
        console.log(
          `After clearing ${cacheKey}: ${newStorageInfo.percentage}% used`
        )

        // Stop if we've freed enough space
        if (newStorageInfo.percentage < 60) {
          break
        }
      }

      const finalStorageInfo = getStorageInfo()
      console.log(
        `✅ Smart cleanup completed. Storage usage: ${finalStorageInfo.percentage}%`
      )
    }
  } catch (error) {
    console.error("Smart cache cleanup failed:", error)
  }
}

// Monitor storage and automatically cleanup if needed
export const monitorStorage = (): void => {
  if (typeof window === "undefined") return

  // Check storage usage periodically
  const checkStorage = () => {
    const storageInfo = getStorageInfo()

    if (storageInfo.percentage > 90) {
      console.warn("🚨 Storage critically full, triggering emergency cleanup")
      smartCacheCleanup()
    } else if (storageInfo.percentage > 75) {
      console.warn(`⚠️ Storage usage high: ${storageInfo.percentage}%`)
    }
  }

  // Check immediately
  checkStorage()

  // Check every 5 minutes
  setInterval(checkStorage, 5 * 60 * 1000)
}

// Safe localStorage setItem with automatic cleanup on quota exceeded
export const safeSetItem = (key: string, value: string): boolean => {
  if (typeof window === "undefined") return false

  try {
    localStorage.setItem(key, value)
    return true
  } catch (error) {
    if (error instanceof DOMException && error.code === 22) {
      // QuotaExceededError
      console.warn("🚨 localStorage quota exceeded, attempting cleanup")

      // Try smart cleanup first
      smartCacheCleanup()

      try {
        localStorage.setItem(key, value)
        console.log("✅ Successfully saved after cleanup")
        return true
      } catch (_retryError) {
        // If still failing, clear all caches
        console.warn(
          "🚨 Still failing after smart cleanup, clearing all caches"
        )
        clearAllCaches()

        try {
          localStorage.setItem(key, value)
          console.log("✅ Successfully saved after clearing all caches")
          return true
        } catch (finalError) {
          console.error(
            "❌ Failed to save even after clearing all caches:",
            finalError
          )
          return false
        }
      }
    } else {
      console.error("Failed to save to localStorage:", error)
      return false
    }
  }
}

// Initialize storage monitoring
if (typeof window !== "undefined") {
  // Start monitoring when the module loads
  setTimeout(monitorStorage, 1000)
}
