// Showcase prefetching utility
import { fetchShowcaseProjects, ShowcaseProject } from "@/lib/api"

const SHOWCASE_CACHE_KEY = "showcase_cache"
const SHOWCASE_CACHE_DURATION = 20 * 60 * 1000 // 20 minutes

interface ShowcaseCache {
  projects: ShowcaseProject[]
  pendingCount?: number
  timestamp: number
}

let globalShowcaseCache: ShowcaseCache | null = null
let prefetchPromise: Promise<void> | null = null

// Load showcase cache from localStorage
export const loadShowcaseCache = (): ShowcaseCache | null => {
  if (typeof window === "undefined") return null

  try {
    const stored = localStorage.getItem(SHOWCASE_CACHE_KEY)
    if (stored) {
      const parsed = JSON.parse(stored) as ShowcaseCache
      const now = Date.now()

      // Only return if still valid
      if (now - parsed.timestamp < SHOWCASE_CACHE_DURATION) {
        globalShowcaseCache = parsed
        return parsed
      } else {
        // Clear expired cache
        localStorage.removeItem(SHOWCASE_CACHE_KEY)
      }
    }
  } catch (error) {
    console.error("Failed to load showcase cache:", error)
    localStorage.removeItem(SHOWCASE_CACHE_KEY)
  }

  return null
}

// Save showcase cache to localStorage
export const saveShowcaseCache = (projects: ShowcaseProject[], pendingCount?: number): void => {
  if (typeof window === "undefined") return

  try {
    const cache: ShowcaseCache = {
      projects,
      pendingCount,
      timestamp: Date.now(),
    }
    
    globalShowcaseCache = cache
    
    try {
      localStorage.setItem(SHOWCASE_CACHE_KEY, JSON.stringify(cache))
      console.log("✅ Showcase cache saved to localStorage")
    } catch (_storageError) {
      console.warn("localStorage quota exceeded for showcase cache")
      // Clear cache on quota exceeded
      try {
        localStorage.removeItem(SHOWCASE_CACHE_KEY)
        localStorage.setItem(SHOWCASE_CACHE_KEY, JSON.stringify(cache))
        console.log("✅ Showcase cache saved after cleanup")
      } catch {
        console.warn("Failed to save showcase cache even after cleanup")
      }
    }
  } catch (error) {
    console.error("Failed to save showcase cache:", error)
  }
}

// Get cached showcase (in-memory first, then localStorage)
export const getCachedShowcase = (): ShowcaseCache | null => {
  if (globalShowcaseCache) {
    const cacheAge = Date.now() - globalShowcaseCache.timestamp
    if (cacheAge < SHOWCASE_CACHE_DURATION) {
      return globalShowcaseCache
    } else {
      globalShowcaseCache = null
    }
  }

  return loadShowcaseCache()
}

// Prefetch showcase data
export const prefetchShowcase = async (token?: string): Promise<void> => {
  // If already prefetching, return existing promise
  if (prefetchPromise) {
    return prefetchPromise
  }

  // Check if we already have fresh cache
  const cached = getCachedShowcase()
  if (cached) {
    const cacheAge = Date.now() - cached.timestamp
    if (cacheAge < SHOWCASE_CACHE_DURATION / 2) { // Don't refetch if cache is less than 10 minutes old
      return Promise.resolve()
    }
  }

  prefetchPromise = (async () => {
    try {
      console.log("🎨 Prefetching showcase data...")
      const data = await fetchShowcaseProjects({
        limit: 100,
        token,
      })
      saveShowcaseCache(data.projects, data.pendingCount)
      console.log("✅ Showcase data prefetched and cached")
    } catch (error) {
      console.warn("⚠️ Failed to prefetch showcase:", error)
      throw error
    } finally {
      prefetchPromise = null
    }
  })()

  return prefetchPromise
}

// Background prefetch with retry logic
export const backgroundPrefetchShowcase = (token?: string): void => {
  if (typeof window === "undefined") return

  // Use requestIdleCallback if available, otherwise setTimeout
  const scheduleWork = (callback: () => void) => {
    if ('requestIdleCallback' in window) {
      requestIdleCallback(callback, { timeout: 5000 })
    } else {
      setTimeout(callback, 1000)
    }
  }

  scheduleWork(() => {
    prefetchShowcase(token).catch((error) => {
      console.warn("Background showcase prefetch failed:", error)
      
      // Retry once after 3 seconds
      setTimeout(() => {
        prefetchShowcase(token).catch(() => {
          console.warn("Showcase prefetch retry also failed")
        })
      }, 3000)
    })
  })
}

// Clear showcase cache
export const clearShowcaseCache = (): void => {
  globalShowcaseCache = null
  if (typeof window !== "undefined") {
    localStorage.removeItem(SHOWCASE_CACHE_KEY)
  }
}
