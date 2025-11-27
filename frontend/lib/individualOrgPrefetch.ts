// Individual organization prefetching utility
import { fetchOrganizationBySlug, Organization } from "@/lib/api"
import { safeSetItem } from "@/lib/cacheManager"

const INDIVIDUAL_ORG_CACHE_KEY = "individual_org_cache_v2"
const INDIVIDUAL_ORG_CACHE_DURATION = 20 * 60 * 1000 // 20 minutes
const MAX_INDIVIDUAL_ORGS_CACHED = 50 // Maximum number of individual orgs to cache

interface IndividualOrgCache {
  [slug: string]: {
    organization: Organization
    relatedOrgs?: Organization[]
    timestamp: number
  }
}

let globalIndividualOrgCache: IndividualOrgCache = {}
const prefetchPromises: Map<string, Promise<void>> = new Map()

// Load individual organization cache from localStorage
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

      // Update localStorage with cleaned cache if needed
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

// Compress organization data to reduce size
const compressOrganization = (org: Organization): Organization =>
  ({
    _id: org._id,
    name: org.name,
    slug: org.slug,
    url: org.url,
    image_url: org.image_url,
    image_background_color: org.image_background_color,
    description: org.description,
    category: org.category,
    topics: org.topics.slice(0, 15), // Limit topics
    technologies: org.technologies.slice(0, 20), // Limit technologies
    participation: org.participation.map((p) => ({
      program: p.program,
      years: p.years,
      // Keep yearData but limit projects
      yearData: p.yearData
        ? Object.fromEntries(
            Object.entries(p.yearData).map(([year, data]) => [
              year,
              {
                ...data,
                projects: data.projects?.slice(0, 10) || [], // Limit projects per year
              },
            ])
          )
        : undefined,
    })),
    irc_channel: org.irc_channel,
    contact_email: org.contact_email,
    github_url: org.github_url,
    ideas_url: org.ideas_url,
    guide_url: org.guide_url,
    // Skip other optional fields to save space
  }) as Organization

// Clean up old cache entries
const cleanupIndividualOrgCache = (): void => {
  const entries = Object.entries(globalIndividualOrgCache)

  if (entries.length <= MAX_INDIVIDUAL_ORGS_CACHED) return

  // Sort by timestamp (oldest first)
  entries.sort(([, a], [, b]) => a.timestamp - b.timestamp)

  // Remove oldest entries
  const toRemove = entries.length - MAX_INDIVIDUAL_ORGS_CACHED
  for (let i = 0; i < toRemove; i++) {
    delete globalIndividualOrgCache[entries[i][0]]
  }
}

// Save individual organization to cache
export const saveIndividualOrgCache = (
  slug: string,
  organization: Organization,
  relatedOrgs?: Organization[]
): void => {
  if (typeof window === "undefined") return

  try {
    // Compress data to reduce size
    const compressedOrg = compressOrganization(organization)
    const compressedRelated = relatedOrgs?.slice(0, 5).map(compressOrganization)

    globalIndividualOrgCache[slug] = {
      organization: compressedOrg,
      relatedOrgs: compressedRelated,
      timestamp: Date.now(),
    }

    // Clean up old entries
    cleanupIndividualOrgCache()

    const success = safeSetItem(
      INDIVIDUAL_ORG_CACHE_KEY,
      JSON.stringify(globalIndividualOrgCache)
    )
    if (success) {
      console.log(`✅ Individual org cache saved for: ${slug}`)
    } else {
      console.warn(
        "Failed to save individual org cache, trying with reduced data"
      )
      // Keep only the most recent entries
      const entries = Object.entries(globalIndividualOrgCache)
      entries.sort(([, a], [, b]) => b.timestamp - a.timestamp)

      const recentEntries = entries.slice(0, 10) // Keep only 10 most recent
      globalIndividualOrgCache = Object.fromEntries(recentEntries)

      const retrySuccess = safeSetItem(
        INDIVIDUAL_ORG_CACHE_KEY,
        JSON.stringify(globalIndividualOrgCache)
      )
      if (retrySuccess) {
        console.log(
          `✅ Individual org cache saved (after cleanup) for: ${slug}`
        )
      }
    }
  } catch (error) {
    console.error("Failed to save individual org cache:", error)
    // Clear cache on persistent errors
    try {
      localStorage.removeItem(INDIVIDUAL_ORG_CACHE_KEY)
      globalIndividualOrgCache = {}
    } catch {
      // Ignore cleanup errors
    }
  }
}

// Get cached individual organization
export const getCachedIndividualOrg = (
  slug: string
): { organization: Organization; relatedOrgs?: Organization[] } | null => {
  if (globalIndividualOrgCache[slug]) {
    const cache = globalIndividualOrgCache[slug]
    const cacheAge = Date.now() - cache.timestamp
    if (cacheAge < INDIVIDUAL_ORG_CACHE_DURATION) {
      return {
        organization: cache.organization,
        relatedOrgs: cache.relatedOrgs,
      }
    } else {
      delete globalIndividualOrgCache[slug]
    }
  }

  // Try loading from localStorage
  const loadedCache = loadIndividualOrgCache()
  const cached = loadedCache[slug]
  return cached
    ? {
        organization: cached.organization,
        relatedOrgs: cached.relatedOrgs,
      }
    : null
}

// Prefetch individual organization
export const prefetchIndividualOrg = async (slug: string): Promise<void> => {
  // If already prefetching, return existing promise
  if (prefetchPromises.has(slug)) {
    return prefetchPromises.get(slug)!
  }

  // Check if we already have fresh cache
  const cached = getCachedIndividualOrg(slug)
  if (cached) {
    const cacheAge = Date.now() - globalIndividualOrgCache[slug].timestamp
    if (cacheAge < INDIVIDUAL_ORG_CACHE_DURATION / 2) {
      // Don't refetch if cache is less than 10 minutes old
      return Promise.resolve()
    }
  }

  const promise = (async () => {
    try {
      console.log(`🏢 Prefetching individual org: ${slug}`)
      const organization = await fetchOrganizationBySlug(slug)

      // Also prefetch related organizations if we have the category
      let relatedOrgs: Organization[] | undefined
      if (organization.category) {
        try {
          const { fetchOrganizations } = await import("@/lib/api")
          const relatedResponse = await fetchOrganizations({
            category: [organization.category],
            limit: 6,
          })
          relatedOrgs = relatedResponse.organizations
            .filter((org) => org.slug !== slug)
            .slice(0, 5)
        } catch (error) {
          console.warn(`Failed to prefetch related orgs for ${slug}:`, error)
        }
      }

      saveIndividualOrgCache(slug, organization, relatedOrgs)
      console.log(`✅ Individual org prefetched: ${slug}`)
    } catch (error) {
      console.warn(`⚠️ Failed to prefetch individual org ${slug}:`, error)
      throw error
    } finally {
      prefetchPromises.delete(slug)
    }
  })()

  prefetchPromises.set(slug, promise)
  return promise
}

// Background prefetch individual organization
export const backgroundPrefetchIndividualOrg = (slug: string): void => {
  if (typeof window === "undefined") return

  const scheduleWork = (callback: () => void) => {
    if ("requestIdleCallback" in window) {
      requestIdleCallback(callback, { timeout: 5000 })
    } else {
      setTimeout(callback, 1000)
    }
  }

  scheduleWork(() => {
    prefetchIndividualOrg(slug).catch((error) => {
      console.warn(
        `Background individual org prefetch failed for ${slug}:`,
        error
      )

      // Retry once after 3 seconds
      setTimeout(() => {
        prefetchIndividualOrg(slug).catch(() => {
          console.warn(`Individual org prefetch retry also failed for ${slug}`)
        })
      }, 3000)
    })
  })
}

// Prefetch popular organizations
export const prefetchPopularOrganizations = async (): Promise<void> => {
  try {
    console.log("🏢 Prefetching popular organizations...")

    // Instead of hardcoded slugs, fetch some actual organizations first
    const { fetchOrganizations } = await import("@/lib/api")

    try {
      // Fetch some organizations from different programs to prefetch
      const [gsocOrgs, lfxOrgs, sobOrgs] = await Promise.allSettled([
        fetchOrganizations({ program: "GSoC", limit: 10 }),
        fetchOrganizations({ program: "LFX", limit: 8 }),
        fetchOrganizations({ program: "SoB", limit: 5 }),
      ])

      const orgsToPreFetch: string[] = []

      if (gsocOrgs.status === "fulfilled") {
        orgsToPreFetch.push(
          ...gsocOrgs.value.organizations.slice(0, 6).map((org) => org.slug)
        )
      }

      if (lfxOrgs.status === "fulfilled") {
        orgsToPreFetch.push(
          ...lfxOrgs.value.organizations.slice(0, 5).map((org) => org.slug)
        )
      }

      if (sobOrgs.status === "fulfilled") {
        orgsToPreFetch.push(
          ...sobOrgs.value.organizations.slice(0, 4).map((org) => org.slug)
        )
      }

      if (orgsToPreFetch.length === 0) {
        console.log("⚠️ No organizations found to prefetch")
        return
      }

      console.log(`🏢 Found ${orgsToPreFetch.length} organizations to prefetch`)

      // Prefetch in batches to avoid overwhelming the server
      const batchSize = 3
      for (let i = 0; i < orgsToPreFetch.length; i += batchSize) {
        const batch = orgsToPreFetch.slice(i, i + batchSize)
        const batchPromises = batch.map((slug) =>
          prefetchIndividualOrg(slug).catch((error) => {
            console.warn(`Failed to prefetch individual org: ${slug}`, error)
          })
        )

        await Promise.allSettled(batchPromises)

        // Small delay between batches
        if (i + batchSize < orgsToPreFetch.length) {
          await new Promise((resolve) => setTimeout(resolve, 800))
        }
      }

      console.log(
        `✅ Popular organizations prefetched (${orgsToPreFetch.length} total)`
      )
    } catch (error) {
      console.warn("⚠️ Failed to fetch organizations for prefetching:", error)
    }
  } catch (error) {
    console.warn("⚠️ Failed to prefetch popular organizations:", error)
  }
}

// Clear individual organization cache
export const clearIndividualOrgCache = (): void => {
  globalIndividualOrgCache = {}
  prefetchPromises.clear()

  if (typeof window !== "undefined") {
    localStorage.removeItem(INDIVIDUAL_ORG_CACHE_KEY)
  }
}
