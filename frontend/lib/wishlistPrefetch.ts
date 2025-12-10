// Wishlist prefetching utility
const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL ||
  process.env.NEXT_PUBLIC_API_URL ||
  "https://os-atlas-backend-689708011722.us-central1.run.app"

const WISHLIST_CACHE_KEY = "wishlist_cache"
const WISHLIST_CACHE_DURATION = 15 * 60 * 1000 // 15 minutes

interface WishlistItem {
  organization_id: {
    _id: string
    name: string
    slug: string
    url: string
    image_url?: string
    description: string
    category: string
    topics: string[]
    technologies: string[]
    participation: Array<{
      program: "GSoC" | "LFX" | "SoB" | "ESoC"
      years: number[]
      yearData?: Record<
        number,
        {
          projects_url: string
          num_projects: number
          projects: Array<{
            title: string
            short_description?: string
            technologies?: string[]
            topics?: string[]
            difficulty?: string
            project_url?: string
          }>
        }
      >
    }>
    github_url?: string
    community_health?: Record<string, unknown>
  }
  added_at: string
  notes?: string
}

interface WishlistCache {
  wishlist: WishlistItem[]
  timestamp: number
}

let globalWishlistCache: WishlistCache | null = null
let prefetchPromise: Promise<void> | null = null

// Load wishlist cache from localStorage
export const loadWishlistCache = (): WishlistCache | null => {
  if (typeof window === "undefined") return null

  try {
    const stored = localStorage.getItem(WISHLIST_CACHE_KEY)
    if (stored) {
      const parsed = JSON.parse(stored) as WishlistCache
      const now = Date.now()

      // Only return if still valid
      if (now - parsed.timestamp < WISHLIST_CACHE_DURATION) {
        globalWishlistCache = parsed
        return parsed
      } else {
        // Clear expired cache
        localStorage.removeItem(WISHLIST_CACHE_KEY)
      }
    }
  } catch (error) {
    console.error("Failed to load wishlist cache:", error)
    localStorage.removeItem(WISHLIST_CACHE_KEY)
  }

  return null
}

// Save wishlist cache to localStorage
export const saveWishlistCache = (wishlist: WishlistItem[]): void => {
  if (typeof window === "undefined") return

  try {
    const cache: WishlistCache = {
      wishlist,
      timestamp: Date.now(),
    }

    globalWishlistCache = cache

    try {
      localStorage.setItem(WISHLIST_CACHE_KEY, JSON.stringify(cache))
      console.log("✅ Wishlist cache saved to localStorage")
    } catch {
      console.warn("localStorage quota exceeded for wishlist cache")
      // Clear cache on quota exceeded
      try {
        localStorage.removeItem(WISHLIST_CACHE_KEY)
        localStorage.setItem(WISHLIST_CACHE_KEY, JSON.stringify(cache))
        console.log("✅ Wishlist cache saved after cleanup")
      } catch {
        console.warn("Failed to save wishlist cache even after cleanup")
      }
    }
  } catch (error) {
    console.error("Failed to save wishlist cache:", error)
  }
}

// Get cached wishlist (in-memory first, then localStorage)
export const getCachedWishlist = (): WishlistCache | null => {
  if (globalWishlistCache) {
    const cacheAge = Date.now() - globalWishlistCache.timestamp
    if (cacheAge < WISHLIST_CACHE_DURATION) {
      return globalWishlistCache
    } else {
      globalWishlistCache = null
    }
  }

  return loadWishlistCache()
}

// Fetch wishlist data
export const fetchWishlistData = async (
  token: string
): Promise<WishlistItem[]> => {
  const response = await fetch(`${API_BASE_URL}/api/wishlist`, {
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
  })

  if (!response.ok) {
    throw new Error("Failed to fetch wishlist")
  }

  const data = await response.json()
  return data.wishlist?.items || []
}

// Prefetch wishlist data
export const prefetchWishlist = async (token: string): Promise<void> => {
  // If already prefetching, return existing promise
  if (prefetchPromise) {
    return prefetchPromise
  }

  // Check if we already have fresh cache
  const cached = getCachedWishlist()
  if (cached) {
    const cacheAge = Date.now() - cached.timestamp
    if (cacheAge < WISHLIST_CACHE_DURATION / 2) {
      // Don't refetch if cache is less than 7.5 minutes old
      return Promise.resolve()
    }
  }

  prefetchPromise = (async () => {
    try {
      console.log("📋 Prefetching wishlist data...")
      const wishlist = await fetchWishlistData(token)
      saveWishlistCache(wishlist)
      console.log("✅ Wishlist data prefetched and cached")
    } catch (error) {
      console.warn("⚠️ Failed to prefetch wishlist:", error)
      throw error
    } finally {
      prefetchPromise = null
    }
  })()

  return prefetchPromise
}

// Background prefetch with retry logic
export const backgroundPrefetchWishlist = (token: string): void => {
  if (typeof window === "undefined" || !token) return

  // Use requestIdleCallback if available, otherwise setTimeout
  const scheduleWork = (callback: () => void) => {
    if ("requestIdleCallback" in window) {
      requestIdleCallback(callback, { timeout: 5000 })
    } else {
      setTimeout(callback, 1000)
    }
  }

  scheduleWork(() => {
    prefetchWishlist(token).catch((error) => {
      console.warn("Background wishlist prefetch failed:", error)

      // Retry once after 3 seconds
      setTimeout(() => {
        prefetchWishlist(token).catch(() => {
          console.warn("Wishlist prefetch retry also failed")
        })
      }, 3000)
    })
  })
}

// Clear wishlist cache
export const clearWishlistCache = (): void => {
  globalWishlistCache = null
  if (typeof window !== "undefined") {
    localStorage.removeItem(WISHLIST_CACHE_KEY)
  }
}
