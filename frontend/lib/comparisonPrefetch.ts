// Comparison prefetching utility
import { fetchOrganizationBySlug, Organization } from "@/lib/api"
import { safeSetItem } from "@/lib/cacheManager"

const COMPARISON_CACHE_KEY = "comparison_cache"
const COMPARISON_CACHE_DURATION = 15 * 60 * 1000 // 15 minutes

interface ComparisonCache {
  [slugsKey: string]: {
    organizations: Organization[]
    timestamp: number
  }
}

let globalComparisonCache: ComparisonCache = {}
const prefetchPromises: Map<string, Promise<void>> = new Map()

// Generate cache key for organization slugs
const generateComparisonCacheKey = (slugs: string[]): string => {
  return slugs.sort().join(",")
}

// Load comparison cache from localStorage
export const loadComparisonCache = (): ComparisonCache => {
  if (typeof window === "undefined") return {}

  try {
    const stored = localStorage.getItem(COMPARISON_CACHE_KEY)
    if (stored) {
      const parsed = JSON.parse(stored) as ComparisonCache
      const now = Date.now()

      // Filter out expired entries
      const validEntries: ComparisonCache = {}
      Object.entries(parsed).forEach(([key, cache]) => {
        if (now - cache.timestamp < COMPARISON_CACHE_DURATION) {
          validEntries[key] = cache
        }
      })

      globalComparisonCache = validEntries
      return validEntries
    }
  } catch (error) {
    console.error("Failed to load comparison cache:", error)
    localStorage.removeItem(COMPARISON_CACHE_KEY)
  }

  return {}
}

// Save comparison cache to localStorage
export const saveComparisonCache = (
  slugs: string[],
  organizations: Organization[]
): void => {
  if (typeof window === "undefined") return

  try {
    const cacheKey = generateComparisonCacheKey(slugs)

    globalComparisonCache[cacheKey] = {
      organizations,
      timestamp: Date.now(),
    }

    // Limit cache size - keep only the 10 most recent comparisons
    const entries = Object.entries(globalComparisonCache)
    if (entries.length > 10) {
      entries.sort(([, a], [, b]) => b.timestamp - a.timestamp)
      globalComparisonCache = Object.fromEntries(entries.slice(0, 10))
    }

    const success = safeSetItem(
      COMPARISON_CACHE_KEY,
      JSON.stringify(globalComparisonCache)
    )
    if (success) {
      console.log(`✅ Comparison cache saved for: ${slugs.join(", ")}`)
    }
  } catch (error) {
    console.error("Failed to save comparison cache:", error)
  }
}

// Get cached comparison
export const getCachedComparison = (slugs: string[]): Organization[] | null => {
  const cacheKey = generateComparisonCacheKey(slugs)

  if (globalComparisonCache[cacheKey]) {
    const cache = globalComparisonCache[cacheKey]
    const cacheAge = Date.now() - cache.timestamp
    if (cacheAge < COMPARISON_CACHE_DURATION) {
      return cache.organizations
    } else {
      delete globalComparisonCache[cacheKey]
    }
  }

  // Try loading from localStorage
  const loadedCache = loadComparisonCache()
  return loadedCache[cacheKey]?.organizations || null
}

// Fetch organizations for comparison
export const fetchComparisonOrganizations = async (
  slugs: string[]
): Promise<Organization[]> => {
  const organizations: Organization[] = []

  // Fetch all organizations in parallel
  const fetchPromises = slugs.map(async (slug) => {
    try {
      return await fetchOrganizationBySlug(slug)
    } catch (error) {
      console.warn(`Failed to fetch organization ${slug}:`, error)
      return null
    }
  })

  const results = await Promise.allSettled(fetchPromises)

  results.forEach((result, index) => {
    if (result.status === "fulfilled" && result.value) {
      organizations.push(result.value)
    } else {
      console.warn(`Failed to load organization: ${slugs[index]}`)
    }
  })

  return organizations
}

// Prefetch comparison data
export const prefetchComparison = async (slugs: string[]): Promise<void> => {
  const cacheKey = generateComparisonCacheKey(slugs)

  // If already prefetching, return existing promise
  if (prefetchPromises.has(cacheKey)) {
    return prefetchPromises.get(cacheKey)!
  }

  // Check if we already have fresh cache
  const cached = getCachedComparison(slugs)
  if (cached && cached.length === slugs.length) {
    const cacheAge =
      Date.now() - (globalComparisonCache[cacheKey]?.timestamp || 0)
    if (cacheAge < COMPARISON_CACHE_DURATION / 2) {
      // Don't refetch if cache is less than 7.5 minutes old
      return Promise.resolve()
    }
  }

  const promise = (async () => {
    try {
      console.log(`🔄 Prefetching comparison for: ${slugs.join(", ")}`)
      const organizations = await fetchComparisonOrganizations(slugs)

      if (organizations.length > 0) {
        saveComparisonCache(slugs, organizations)
        console.log(`✅ Comparison prefetched for: ${slugs.join(", ")}`)
      }
    } catch (error) {
      console.warn(
        `⚠️ Failed to prefetch comparison for ${slugs.join(", ")}:`,
        error
      )
      throw error
    } finally {
      prefetchPromises.delete(cacheKey)
    }
  })()

  prefetchPromises.set(cacheKey, promise)
  return promise
}

// Prefetch popular organization comparisons
export const prefetchPopularComparisons = async (): Promise<void> => {
  try {
    console.log("🔄 Prefetching popular organization comparisons...")

    // Instead of hardcoding slugs that might not exist, let's fetch some organizations first
    // and then create comparisons from actual existing organizations
    const { fetchOrganizations } = await import("@/lib/api")

    try {
      // Fetch some popular organizations from different programs
      const [gsocOrgs, lfxOrgs] = await Promise.allSettled([
        fetchOrganizations({ program: "GSoC", limit: 10 }),
        fetchOrganizations({ program: "LFX", limit: 10 }),
      ])

      const allOrgs: Organization[] = []

      if (gsocOrgs.status === "fulfilled") {
        allOrgs.push(...gsocOrgs.value.organizations.slice(0, 5))
      }

      if (lfxOrgs.status === "fulfilled") {
        allOrgs.push(...lfxOrgs.value.organizations.slice(0, 5))
      }

      if (allOrgs.length >= 4) {
        // Create some comparison combinations from existing organizations
        const comparisons = []

        // Compare first two GSoC orgs
        if (allOrgs.length >= 2) {
          comparisons.push([allOrgs[0].slug, allOrgs[1].slug])
        }

        // Compare first GSoC with first LFX (if we have both)
        if (allOrgs.length >= 6) {
          comparisons.push([allOrgs[0].slug, allOrgs[5].slug])
        }

        // Compare within same categories if possible
        const webDevOrgs = allOrgs.filter(
          (org) =>
            org.category?.toLowerCase().includes("web") ||
            org.category?.toLowerCase().includes("development")
        )

        if (webDevOrgs.length >= 2) {
          comparisons.push([webDevOrgs[0].slug, webDevOrgs[1].slug])
        }

        // Prefetch these comparisons
        for (const slugs of comparisons) {
          try {
            await prefetchComparison(slugs)
            // Small delay between comparisons
            await new Promise((resolve) => setTimeout(resolve, 500))
          } catch (error) {
            console.warn(
              `Failed to prefetch comparison for ${slugs.join(", ")}:`,
              error
            )
          }
        }

        console.log(`✅ Prefetched ${comparisons.length} popular comparisons`)
      } else {
        console.log("⚠️ Not enough organizations found for popular comparisons")
      }
    } catch (error) {
      console.warn(
        "⚠️ Failed to fetch organizations for popular comparisons:",
        error
      )
    }
  } catch (error) {
    console.warn("⚠️ Failed to prefetch popular comparisons:", error)
  }
}

// Background prefetch with retry logic
export const backgroundPrefetchComparisons = (): void => {
  if (typeof window === "undefined") return

  const scheduleWork = (callback: () => void) => {
    if ("requestIdleCallback" in window) {
      requestIdleCallback(callback, { timeout: 5000 })
    } else {
      setTimeout(callback, 2000)
    }
  }

  scheduleWork(() => {
    prefetchPopularComparisons().catch((error) => {
      console.warn("Background comparison prefetch failed:", error)

      // Retry once after 5 seconds
      setTimeout(() => {
        prefetchPopularComparisons().catch(() => {
          console.warn("Comparison prefetch retry also failed")
        })
      }, 5000)
    })
  })
}

// Clear comparison cache
export const clearComparisonCache = (): void => {
  globalComparisonCache = {}
  prefetchPromises.clear()

  if (typeof window !== "undefined") {
    try {
      localStorage.removeItem(COMPARISON_CACHE_KEY)
      console.log("✅ Comparison cache cleared")
    } catch (error) {
      console.error("Failed to clear comparison cache:", error)
    }
  }
}
