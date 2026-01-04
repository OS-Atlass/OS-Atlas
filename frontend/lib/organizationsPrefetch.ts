// Organizations prefetching utility
import {
  fetchOrganizations,
  fetchFilterOptions,
  Organization,
  FilterOptions,
} from "@/lib/api"
import { safeSetItem } from "@/lib/cacheManager"

const ORGANIZATIONS_CACHE_KEY = "organizations_cache"
const FILTER_OPTIONS_CACHE_KEY = "filter_options_cache"
const INDIVIDUAL_ORG_CACHE_KEY = "individual_org_cache"
const ORGANIZATIONS_CACHE_DURATION = 25 * 60 * 1000 // 25 minutes
const FILTER_OPTIONS_CACHE_DURATION = 30 * 60 * 1000 // 30 minutes
const INDIVIDUAL_ORG_CACHE_DURATION = 20 * 60 * 1000 // 20 minutes

// Cache size limits to prevent localStorage quota exceeded
const MAX_CACHE_ENTRIES = 10 // Maximum number of different filter combinations to cache
const MAX_CACHE_SIZE_MB = 4 // Maximum cache size in MB
const MAX_ORGS_PER_CACHE = 500 // Maximum organizations per cache entry

interface OrganizationsCache {
  organizations: Organization[]
  filterOptions: FilterOptions
  totalResults: number
  timestamp: number
  cacheKey: string // To identify different filter combinations
}

interface IndividualOrgCache {
  [slug: string]: {
    organization: Organization
    timestamp: number
  }
}

let globalOrganizationsCache: Map<string, OrganizationsCache> = new Map()
let globalFilterOptionsCache: {
  options: FilterOptions
  timestamp: number
} | null = null
let globalIndividualOrgCache: IndividualOrgCache = {}
let prefetchPromise: Promise<void> | null = null

// Generate cache key for filter combination
export const generateCacheKey = (params: Record<string, unknown>): string => {
  const keys = [
    "search",
    "program",
    "year",
    "category",
    "technology",
    "topic",
    "contribution_type",
    "difficulty",
    "eligibility",
    "communication_channel",
  ]
  const values = keys
    .map((key) => {
      const value = params[key]
      if (Array.isArray(value)) {
        return `${key}:${value.sort().join(",")}`
      }
      return value ? `${key}:${value}` : ""
    })
    .filter(Boolean)
  return values.join("|") || "default"
}

// Load organizations cache from localStorage
export const loadOrganizationsCache = (): Map<string, OrganizationsCache> => {
  if (typeof window === "undefined") return new Map()

  try {
    const stored = localStorage.getItem(ORGANIZATIONS_CACHE_KEY)
    if (stored) {
      const parsed = JSON.parse(stored) as Array<[string, OrganizationsCache]>
      const now = Date.now()

      const validEntries = parsed.filter(
        ([, cache]) => now - cache.timestamp < ORGANIZATIONS_CACHE_DURATION
      )

      if (validEntries.length > 0) {
        globalOrganizationsCache = new Map(validEntries)
        return globalOrganizationsCache
      } else {
        // Clear expired cache
        localStorage.removeItem(ORGANIZATIONS_CACHE_KEY)
      }
    }
  } catch (error) {
    console.error("Failed to load organizations cache:", error)
    localStorage.removeItem(ORGANIZATIONS_CACHE_KEY)
  }

  return new Map()
}

// Estimate cache size in bytes
const estimateCacheSize = (cache: OrganizationsCache): number => {
  return JSON.stringify(cache).length * 2 // Rough estimate (UTF-16)
}

// Clean up old cache entries to make room
const cleanupOldCacheEntries = (): void => {
  const entries = Array.from(globalOrganizationsCache.entries())

  // Sort by timestamp (oldest first)
  entries.sort(([, a], [, b]) => a.timestamp - b.timestamp)

  // Remove oldest entries if we have too many
  while (entries.length > MAX_CACHE_ENTRIES) {
    const [keyToRemove] = entries.shift()!
    globalOrganizationsCache.delete(keyToRemove)
  }
}

// Compress organization data by removing unnecessary fields
const compressOrganizations = (
  organizations: Organization[]
): Organization[] => {
  return organizations.slice(0, MAX_ORGS_PER_CACHE).map(
    (org) =>
      ({
        _id: org._id,
        name: org.name,
        slug: org.slug,
        url: org.url,
        image_url: org.image_url,
        image_background_color: org.image_background_color,
        description:
          org.description && org.description.length > 200
            ? org.description.substring(0, 200) + "..."
            : org.description || "",
        category: org.category || "Uncategorized",
        topics: (org.topics || []).slice(0, 10), // Limit topics
        technologies: (org.technologies || []).slice(0, 15), // Limit technologies
        participation: (org.participation || []).map((p) => ({
          program: p.program,
          years: p.years,
          // Remove yearData to save space
        })),
        // Remove optional fields to save space
        irc_channel: org.irc_channel,
        contact_email: org.contact_email,
        github_url: org.github_url,
        // Skip other optional fields
      }) as Organization
  )
}

// Save organizations cache to localStorage
export const saveOrganizationsCache = (
  cacheKey: string,
  organizations: Organization[],
  filterOptions: FilterOptions,
  totalResults: number
): void => {
  if (typeof window === "undefined") return

  try {
    // Compress organizations data to reduce size
    const compressedOrgs = compressOrganizations(organizations)

    const cache: OrganizationsCache = {
      organizations: compressedOrgs,
      filterOptions,
      totalResults,
      timestamp: Date.now(),
      cacheKey,
    }

    // Check cache size before adding
    const cacheSize = estimateCacheSize(cache)
    const maxSizeBytes = MAX_CACHE_SIZE_MB * 1024 * 1024

    if (cacheSize > maxSizeBytes) {
      console.warn(
        `Cache entry too large (${Math.round((cacheSize / 1024 / 1024) * 100) / 100}MB), skipping cache for: ${cacheKey}`
      )
      return
    }

    // Clean up old entries first
    cleanupOldCacheEntries()

    globalOrganizationsCache.set(cacheKey, cache)

    // Try to save to localStorage with error handling
    try {
      const cacheArray = Array.from(globalOrganizationsCache.entries())
      const serialized = JSON.stringify(cacheArray)

      // Check total size before saving
      if (serialized.length * 2 > 8 * 1024 * 1024) {
        // 8MB limit
        console.warn("Total cache size too large, clearing old entries")
        // Keep only the most recent entries
        const recentEntries = cacheArray.slice(-3)
        globalOrganizationsCache.clear()
        recentEntries.forEach(([key, value]) =>
          globalOrganizationsCache.set(key, value)
        )
        safeSetItem(ORGANIZATIONS_CACHE_KEY, JSON.stringify(recentEntries))
      } else {
        safeSetItem(ORGANIZATIONS_CACHE_KEY, serialized)
      }

      console.log(
        `✅ Organizations cache saved for key: ${cacheKey} (${Math.round(cacheSize / 1024)}KB)`
      )
    } catch {
      console.warn("localStorage quota exceeded, clearing cache and retrying")
      // Clear cache and try with just this entry
      globalOrganizationsCache.clear()
      globalOrganizationsCache.set(cacheKey, cache)
      localStorage.removeItem(ORGANIZATIONS_CACHE_KEY)
      safeSetItem(ORGANIZATIONS_CACHE_KEY, JSON.stringify([[cacheKey, cache]]))
      console.log(
        `✅ Organizations cache saved (after cleanup) for key: ${cacheKey}`
      )
    }
  } catch (error) {
    console.error("Failed to save organizations cache:", error)
    // Clear cache on persistent errors
    try {
      localStorage.removeItem(ORGANIZATIONS_CACHE_KEY)
      globalOrganizationsCache.clear()
    } catch {
      // Ignore cleanup errors
    }
  }
}

// Load filter options cache
export const loadFilterOptionsCache = (): FilterOptions | null => {
  if (typeof window === "undefined") return null

  try {
    const stored = localStorage.getItem(FILTER_OPTIONS_CACHE_KEY)
    if (stored) {
      const parsed = JSON.parse(stored) as {
        options: FilterOptions
        timestamp: number
      }
      const now = Date.now()

      if (now - parsed.timestamp < FILTER_OPTIONS_CACHE_DURATION) {
        globalFilterOptionsCache = parsed
        return parsed.options
      } else {
        localStorage.removeItem(FILTER_OPTIONS_CACHE_KEY)
      }
    }
  } catch (error) {
    console.error("Failed to load filter options cache:", error)
    localStorage.removeItem(FILTER_OPTIONS_CACHE_KEY)
  }

  return null
}

// Save filter options cache
export const saveFilterOptionsCache = (options: FilterOptions): void => {
  if (typeof window === "undefined") return

  try {
    const cache = {
      options,
      timestamp: Date.now(),
    }

    globalFilterOptionsCache = cache
    localStorage.setItem(FILTER_OPTIONS_CACHE_KEY, JSON.stringify(cache))
    console.log("✅ Filter options cache saved")
  } catch (error) {
    console.error("Failed to save filter options cache:", error)
  }
}

// Load individual organization cache
export const loadIndividualOrgCache = (): IndividualOrgCache => {
  if (typeof window === "undefined") return {}

  try {
    const stored = localStorage.getItem(INDIVIDUAL_ORG_CACHE_KEY)
    if (stored) {
      const parsed = JSON.parse(stored) as IndividualOrgCache
      const now = Date.now()

      // Filter out expired entries
      const validEntries: IndividualOrgCache = {}
      Object.entries(parsed).forEach(([slug, cache]) => {
        if (now - cache.timestamp < INDIVIDUAL_ORG_CACHE_DURATION) {
          validEntries[slug] = cache
        }
      })

      globalIndividualOrgCache = validEntries

      // Update localStorage with cleaned cache
      if (Object.keys(validEntries).length !== Object.keys(parsed).length) {
        localStorage.setItem(
          INDIVIDUAL_ORG_CACHE_KEY,
          JSON.stringify(validEntries)
        )
      }

      return validEntries
    }
  } catch (error) {
    console.error("Failed to load individual org cache:", error)
    localStorage.removeItem(INDIVIDUAL_ORG_CACHE_KEY)
  }

  return {}
}

// Save individual organization to cache
export const saveIndividualOrgCache = (
  slug: string,
  organization: Organization
): void => {
  if (typeof window === "undefined") return

  try {
    globalIndividualOrgCache[slug] = {
      organization,
      timestamp: Date.now(),
    }

    localStorage.setItem(
      INDIVIDUAL_ORG_CACHE_KEY,
      JSON.stringify(globalIndividualOrgCache)
    )
    console.log(`✅ Individual org cache saved for: ${slug}`)
  } catch (error) {
    console.error("Failed to save individual org cache:", error)
  }
}

// Get cached organizations
export const getCachedOrganizations = (
  params: Record<string, unknown>
): OrganizationsCache | null => {
  const cacheKey = generateCacheKey(params)

  if (globalOrganizationsCache.has(cacheKey)) {
    const cache = globalOrganizationsCache.get(cacheKey)!
    const cacheAge = Date.now() - cache.timestamp
    if (cacheAge < ORGANIZATIONS_CACHE_DURATION) {
      return cache
    } else {
      globalOrganizationsCache.delete(cacheKey)
    }
  }

  // Try loading from localStorage
  const loadedCache = loadOrganizationsCache()
  return loadedCache.get(cacheKey) || null
}

// Get cached individual organization
export const getCachedIndividualOrg = (slug: string): Organization | null => {
  if (globalIndividualOrgCache[slug]) {
    const cache = globalIndividualOrgCache[slug]
    const cacheAge = Date.now() - cache.timestamp
    if (cacheAge < INDIVIDUAL_ORG_CACHE_DURATION) {
      return cache.organization
    } else {
      delete globalIndividualOrgCache[slug]
    }
  }

  // Try loading from localStorage
  const loadedCache = loadIndividualOrgCache()
  return loadedCache[slug]?.organization || null
}

// Prefetch organizations data for common filter combinations
export const prefetchOrganizations = async (): Promise<void> => {
  if (prefetchPromise) {
    return prefetchPromise
  }

  prefetchPromise = (async () => {
    try {
      console.log("🏢 Prefetching organizations data...")

      // Prefetch most common filter combinations
      const commonFilters = [
        { program: ["GSoC"] }, // Most popular program
        { program: ["LFX"] },
        { program: ["SoB"] },
        { program: ["ESoC"] },
        { program: ["GSoC"], year: [2024] }, // Recent year
        { program: ["GSoC"], year: [2023] },
        { category: ["Web Development"] }, // Popular categories
        { category: ["Machine Learning"] },
        { category: ["Mobile Development"] },
      ]

      // Prefetch filter options first
      if (
        !globalFilterOptionsCache ||
        Date.now() - globalFilterOptionsCache.timestamp >
        FILTER_OPTIONS_CACHE_DURATION / 2
      ) {
        try {
          const filterOptions = await fetchFilterOptions()
          saveFilterOptionsCache(filterOptions)
        } catch (error) {
          console.warn("Failed to prefetch filter options:", error)
        }
      }

      // Prefetch organizations for each common filter combination
      const prefetchPromises = commonFilters.map(async (params) => {
        const cacheKey = generateCacheKey(params)
        const cached = getCachedOrganizations(params)

        if (
          !cached ||
          Date.now() - cached.timestamp > ORGANIZATIONS_CACHE_DURATION / 2
        ) {
          try {
            const response = await fetchOrganizations({
              ...params,
              limit: 1000,
            })

            saveOrganizationsCache(
              cacheKey,
              response.organizations,
              response.filters || ({} as FilterOptions),
              response.pagination.total
            )
          } catch (error) {
            console.warn(
              `Failed to prefetch organizations for ${cacheKey}:`,
              error
            )
          }
        }
      })

      await Promise.allSettled(prefetchPromises)
      console.log("✅ Organizations data prefetched")
    } catch (error) {
      console.warn("⚠️ Failed to prefetch organizations:", error)
    } finally {
      prefetchPromise = null
    }
  })()

  return prefetchPromise
}

// Background prefetch with retry logic
export const backgroundPrefetchOrganizations = (): void => {
  if (typeof window === "undefined") return

  const scheduleWork = (callback: () => void) => {
    if ("requestIdleCallback" in window) {
      requestIdleCallback(callback, { timeout: 10000 })
    } else {
      setTimeout(callback, 2000)
    }
  }

  scheduleWork(() => {
    prefetchOrganizations().catch((error) => {
      console.warn("Background organizations prefetch failed:", error)

      // Retry once after 5 seconds
      setTimeout(() => {
        prefetchOrganizations().catch(() => {
          console.warn("Organizations prefetch retry also failed")
        })
      }, 5000)
    })
  })
}

// Clear all organization caches
export const clearOrganizationsCaches = (): void => {
  globalOrganizationsCache.clear()
  globalFilterOptionsCache = null
  globalIndividualOrgCache = {}

  if (typeof window !== "undefined") {
    try {
      localStorage.removeItem(ORGANIZATIONS_CACHE_KEY)
      localStorage.removeItem(FILTER_OPTIONS_CACHE_KEY)
      localStorage.removeItem(INDIVIDUAL_ORG_CACHE_KEY)
      console.log("✅ All organization caches cleared")
    } catch (error) {
      console.error("Failed to clear caches:", error)
    }
  }
}

// Emergency cache cleanup when quota is exceeded
export const emergencyCacheCleanup = (): void => {
  console.warn("🚨 Emergency cache cleanup due to quota exceeded")

  try {
    // Clear all organization-related caches
    clearOrganizationsCaches()

    // Also clear other potential large caches
    const keysToRemove = []
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i)
      if (
        key &&
        (key.includes("cache") ||
          key.includes("statistics") ||
          key.includes("wishlist") ||
          key.includes("showcase"))
      ) {
        keysToRemove.push(key)
      }
    }

    keysToRemove.forEach((key) => {
      try {
        localStorage.removeItem(key)
      } catch {
        // Ignore individual removal errors
      }
    })

    console.log(
      `✅ Emergency cleanup completed, removed ${keysToRemove.length} cache entries`
    )
  } catch (error) {
    console.error("Emergency cleanup failed:", error)
  }
}

// Client-side filtering for instant results
export const filterCachedOrganizations = (
  organizations: Organization[],
  filters: {
    search?: string
    program?: string[]
    year?: number[]
    category?: string[]
    technology?: string[]
    topic?: string[]
  }
): Organization[] => {
  return organizations.filter((org) => {
    // Search filter
    if (filters.search) {
      const searchTerm = filters.search.toLowerCase()
      const matchesSearch =
        org.name.toLowerCase().includes(searchTerm) ||
        org.description.toLowerCase().includes(searchTerm) ||
        org.topics.some((topic) => topic.toLowerCase().includes(searchTerm)) ||
        org.technologies.some((tech) => tech.toLowerCase().includes(searchTerm))

      if (!matchesSearch) return false
    }

    // Program filter
    if (filters.program && filters.program.length > 0) {
      const hasProgram = org.participation.some((p) =>
        filters.program!.includes(p.program)
      )
      if (!hasProgram) return false
    }

    // Year filter
    if (filters.year && filters.year.length > 0) {
      const hasYear = org.participation.some((p) =>
        p.years.some((year) => filters.year!.includes(year))
      )
      if (!hasYear) return false
    }

    // Category filter
    if (filters.category && filters.category.length > 0) {
      if (!filters.category.includes(org.category)) return false
    }

    // Technology filter
    if (filters.technology && filters.technology.length > 0) {
      const hasTechnology = filters.technology.some((tech) =>
        org.technologies.some((orgTech) =>
          orgTech.toLowerCase().includes(tech.toLowerCase())
        )
      )
      if (!hasTechnology) return false
    }

    // Topic filter
    if (filters.topic && filters.topic.length > 0) {
      const hasTopic = filters.topic.some((topic) =>
        org.topics.some((orgTopic) =>
          orgTopic.toLowerCase().includes(topic.toLowerCase())
        )
      )
      if (!hasTopic) return false
    }

    return true
  })
}
