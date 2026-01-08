"use client"

import {
  useState,
  useEffect,
  useCallback,
  useMemo,
  useRef,
  Suspense,
} from "react"
import { useSearchParams, useRouter } from "next/navigation"
import { GitCompare } from "lucide-react"
import { toast } from "sonner"
import Image from "next/image"
import { fetchOrganizations, Organization } from "@/lib/api"
import { useAuth } from "@/contexts/AuthContext"
import {
  getCachedOrganizations,
  saveOrganizationsCache,
  loadOrganizationsCache,
  loadFilterOptionsCache,
} from "@/lib/organizationsPrefetch"
import dynamic from "next/dynamic"
import OrganizationGrid from "@/components/OrganizationGrid"

// Lazy load below-the-fold components for better performance
const FilterSidebar = dynamic(() => import("@/components/FilterSidebar"), {
  loading: () => (
    <div className="bg-[#1A1528]/60 backdrop-blur-xl rounded-xl border border-white/5 p-6 animate-pulse">
      <div className="h-4 bg-white/10 rounded w-1/3 mb-4"></div>
      <div className="space-y-2">
        <div className="h-3 bg-white/5 rounded w-full"></div>
        <div className="h-3 bg-white/5 rounded w-2/3"></div>
      </div>
    </div>
  ),
  ssr: true,
})

const MobileFilterDrawer = dynamic(
  () => import("@/components/MobileFilterDrawer"),
  {
    loading: () => null,
    ssr: false, // Only load on client for mobile
  }
)

const CompareOrganizations = dynamic(
  () => import("@/components/CompareOrganizations"),
  {
    loading: () => null,
    ssr: true,
  }
)

type ProgramName = "GSoC" | "LFX" | "SoB" | "ESoC"

// Program logo URLs
const getProgramLogo = (program: ProgramName): string => {
  switch (program) {
    case "GSoC":
      return "https://upload.wikimedia.org/wikipedia/commons/thumb/7/7c/Google_Summer_of_Code_sun_logo_2022.svg/1200px-Google_Summer_of_Code_sun_logo_2022.svg.png"
    case "LFX":
      return "https://upload.wikimedia.org/wikipedia/commons/thumb/f/fd/Linux_Foundation_logo_2013.svg/1200px-Linux_Foundation_logo_2013.svg.png"
    case "SoB":
      return "https://assets.softr-files.com/applications/5abf9a13-d06f-44d6-b50c-187328a34a81/assets/c44fe3ae-957b-45e6-b30f-37986cc291f3.png"
    case "ESoC":
      return "https://www.esoc.dev/logo.png"
    default:
      return ""
  }
}

// Debounce hook
function useDebounce<T>(value: T, delay: number): T {
  const [debouncedValue, setDebouncedValue] = useState<T>(value)

  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedValue(value)
    }, delay)

    return () => {
      clearTimeout(handler)
    }
  }, [value, delay])

  return debouncedValue
}

// Simple in-memory cache for organizations by program
type FilterOptionsType = {
  programs: string[]
  years: number[]
  categories: string[]
  technologies: string[]
  topics: string[]
  contribution_types: string[]
  difficulties: string[]
  eligibility: string[]
  communication_channels: string[]
}

type CacheEntry = {
  organizations: Organization[]
  totalResults: number
  filterOptions: FilterOptionsType | undefined
  timestamp: number
}

const organizationsCache = new Map<string, CacheEntry>()

// Global pre-fetched organizations store (all organizations without filters)
let allOrganizationsCache: {
  organizations: Organization[]
  filterOptions: FilterOptionsType | undefined
  timestamp: number
} | null = null

// Pre-indexed organizations by program for instant filtering
const organizationsByProgram: Map<ProgramName, Organization[]> = new Map()

let isPreFetchingAllOrgs = false
let preFetchPromise: Promise<void> | null = null

const CACHE_DURATION = 5 * 60 * 1000 // 5 minutes
const LOCALSTORAGE_CACHE_KEY = "organizations_cache_v2"
const ALL_ORGS_CACHE_KEY = "all_organizations_cache"
const LOCALSTORAGE_CACHE_DURATION = 30 * 60 * 1000 // 30 minutes for localStorage
const MAX_CACHE_ENTRIES = 5 // Limit number of cache entries to prevent quota exceeded
const MAX_ORGS_PER_CACHE_ENTRY = 500 // Limit organizations per cache entry to reduce size

// Load cache from localStorage on module load
const loadCacheFromStorage = (): void => {
  if (typeof window === "undefined") return

  try {
    const stored = localStorage.getItem(LOCALSTORAGE_CACHE_KEY)
    if (stored) {
      const parsed = JSON.parse(stored) as Record<string, CacheEntry>
      const now = Date.now()

      // Only load entries that are still valid
      for (const [key, entry] of Object.entries(parsed)) {
        if (now - entry.timestamp < LOCALSTORAGE_CACHE_DURATION) {
          organizationsCache.set(key, entry)
        }
      }
    }
  } catch (error) {
    console.error("Failed to load cache from localStorage:", error)
    // Clear corrupted cache
    try {
      localStorage.removeItem(LOCALSTORAGE_CACHE_KEY)
    } catch {
      // Ignore errors when clearing
    }
  }
}

// Save cache to localStorage with size management
const saveCacheToStorage = (): void => {
  if (typeof window === "undefined") return

  try {
    // Limit cache entries to most recent ones
    const entries = Array.from(organizationsCache.entries())
      .sort((a, b) => b[1].timestamp - a[1].timestamp) // Sort by timestamp, newest first
      .slice(0, MAX_CACHE_ENTRIES) // Keep only the most recent entries

    const cacheObj: Record<string, CacheEntry> = {}
    entries.forEach(([key, entry]) => {
      // Limit organizations per entry to reduce size
      const limitedEntry: CacheEntry = {
        ...entry,
        organizations: entry.organizations.slice(0, MAX_ORGS_PER_CACHE_ENTRY),
      }
      cacheObj[key] = limitedEntry
    })

    const cacheString = JSON.stringify(cacheObj)

    // Check estimated size (rough estimate: 1 char ≈ 1 byte)
    const estimatedSize = new Blob([cacheString]).size
    const maxSize = 4 * 1024 * 1024 // 4MB limit (conservative, most browsers allow 5-10MB)

    if (estimatedSize > maxSize) {
      // If still too large, reduce to top 3 entries
      const reducedEntries = entries.slice(0, 3)
      const reducedCacheObj: Record<string, CacheEntry> = {}
      reducedEntries.forEach(([key, entry]) => {
        reducedCacheObj[key] = {
          ...entry,
          organizations: entry.organizations.slice(0, MAX_ORGS_PER_CACHE_ENTRY),
        }
      })
      localStorage.setItem(
        LOCALSTORAGE_CACHE_KEY,
        JSON.stringify(reducedCacheObj)
      )
      return
    }

    localStorage.setItem(LOCALSTORAGE_CACHE_KEY, cacheString)
  } catch (error) {
    // Handle quota exceeded error specifically
    if (
      error instanceof DOMException &&
      (error.name === "QuotaExceededError" ||
        error.name === "NS_ERROR_DOM_QUOTA_REACHED")
    ) {
      console.warn("localStorage quota exceeded, clearing old cache entries")

      // Try to save with fewer entries
      try {
        const entries = Array.from(organizationsCache.entries())
          .sort((a, b) => b[1].timestamp - a[1].timestamp)
          .slice(0, 2) // Keep only top 2 entries

        const cacheObj: Record<string, CacheEntry> = {}
        entries.forEach(([key, entry]) => {
          cacheObj[key] = {
            ...entry,
            organizations: entry.organizations.slice(0, 200), // Further reduce
          }
        })
        localStorage.setItem(LOCALSTORAGE_CACHE_KEY, JSON.stringify(cacheObj))
      } catch {
        // If still failing, clear the cache entirely
        console.warn(
          "Failed to save cache even with reduced size, clearing cache"
        )
        try {
          localStorage.removeItem(LOCALSTORAGE_CACHE_KEY)
        } catch {
          // Ignore errors when clearing
        }
      }
    } else {
      console.error("Failed to save cache to localStorage:", error)
    }
  }
}

// Load all organizations cache from localStorage
const loadAllOrgsCacheFromStorage = (): void => {
  if (typeof window === "undefined") return

  try {
    const stored = localStorage.getItem(ALL_ORGS_CACHE_KEY)
    if (stored) {
      const parsed = JSON.parse(stored) as {
        organizations: Organization[]
        filterOptions: FilterOptionsType | undefined
        timestamp: number
      }
      const now = Date.now()

      // Only load if still valid
      if (now - parsed.timestamp < LOCALSTORAGE_CACHE_DURATION) {
        allOrganizationsCache = parsed

        // Re-index organizations by program
        organizationsByProgram.clear()
        const programs: ProgramName[] = ["GSoC", "LFX", "SoB", "ESoC"]
        programs.forEach((program) => {
          organizationsByProgram.set(
            program,
            parsed.organizations.filter((org) =>
              org.participation?.some((p) => p.program === program)
            )
          )
        })
      }
    }
  } catch (error) {
    console.error(
      "Failed to load all organizations cache from localStorage:",
      error
    )
  }
}

// Save all organizations cache to localStorage
const saveAllOrgsCacheToStorage = (): void => {
  if (typeof window === "undefined" || !allOrganizationsCache) return

  try {
    localStorage.setItem(
      ALL_ORGS_CACHE_KEY,
      JSON.stringify(allOrganizationsCache)
    )
  } catch (error) {
    console.error(
      "Failed to save all organizations cache to localStorage:",
      error
    )
  }
}

// Pre-fetch all organizations (no filters)
const preFetchAllOrganizations = async (): Promise<void> => {
  // If already fetching, wait for it
  if (preFetchPromise) {
    return preFetchPromise
  }

  // If cache is still valid, don't fetch
  if (allOrganizationsCache) {
    const cacheAge = Date.now() - allOrganizationsCache.timestamp
    if (cacheAge < CACHE_DURATION) {
      return Promise.resolve()
    }
  }

  // If already fetching, return the promise
  if (isPreFetchingAllOrgs) {
    return preFetchPromise || Promise.resolve()
  }

  isPreFetchingAllOrgs = true
  preFetchPromise = (async () => {
    try {
      console.log("Pre-fetching all organizations...")
      const response = await fetchOrganizations({
        page: 1,
        limit: 10000, // Fetch all organizations
      })

      allOrganizationsCache = {
        organizations: response.organizations,
        filterOptions: response.filters
          ? {
              programs: response.filters.programs || [],
              years: response.filters.years || [],
              categories: response.filters.categories || [],
              technologies: response.filters.technologies || [],
              topics: response.filters.topics || [],
              contribution_types: response.filters.contribution_types || [],
              difficulties: response.filters.difficulties || [],
              eligibility: response.filters.eligibility || [],
              communication_channels:
                response.filters.communication_channels || [],
            }
          : undefined,
        timestamp: Date.now(),
      }

      // Pre-index organizations by program for instant filtering
      organizationsByProgram.clear()
      const programs: ProgramName[] = ["GSoC", "LFX", "SoB", "ESoC"]
      programs.forEach((program) => {
        organizationsByProgram.set(
          program,
          response.organizations.filter((org) =>
            org.participation?.some((p) => p.program === program)
          )
        )
      })

      saveAllOrgsCacheToStorage()
      console.log(
        "✅ Pre-fetched all organizations:",
        response.organizations.length
      )
      console.log("✅ Pre-indexed by program:", {
        GSoC: organizationsByProgram.get("GSoC")?.length || 0,
        LFX: organizationsByProgram.get("LFX")?.length || 0,
        SoB: organizationsByProgram.get("SoB")?.length || 0,
        ESoC: organizationsByProgram.get("ESoC")?.length || 0,
      })
    } catch (error) {
      console.error("Failed to pre-fetch all organizations:", error)
    } finally {
      isPreFetchingAllOrgs = false
      preFetchPromise = null
    }
  })()

  return preFetchPromise
}

// Initialize cache from localStorage
if (typeof window !== "undefined") {
  loadCacheFromStorage()
  loadAllOrgsCacheFromStorage()
}

// LocalStorage key for saving filters
const FILTERS_STORAGE_KEY = "organizationFilters"
const COMPARE_SELECTION_KEY = "compareSelection"

// Type for saved filters
type SavedFilters = {
  years: number[]
  categories: string[]
  technologies: string[]
  topics: string[]
  contributionTypes: string[]
  difficulties: string[]
  eligibility: string[]
  communicationChannels: string[]
  minScore: number | null
  searchTerm: string
}

// Save filters to localStorage
const saveFiltersToStorage = (filters: SavedFilters) => {
  if (typeof window !== "undefined") {
    try {
      localStorage.setItem(FILTERS_STORAGE_KEY, JSON.stringify(filters))
    } catch (error) {
      console.error("Failed to save filters to localStorage:", error)
    }
  }
}

// Load filters from localStorage
const loadFiltersFromStorage = (): SavedFilters | null => {
  if (typeof window !== "undefined") {
    try {
      const saved = localStorage.getItem(FILTERS_STORAGE_KEY)
      if (saved) {
        return JSON.parse(saved) as SavedFilters
      }
    } catch (error) {
      console.error("Failed to load filters from localStorage:", error)
    }
  }
  return null
}

function OrganizationsPageContent() {
  const searchParams = useSearchParams()
  const router = useRouter()
  const { isAuthenticated } = useAuth()
  const isFetchingRef = useRef(false)
  const abortControllerRef = useRef<AbortController | null>(null)
  const hasRedirectedRef = useRef(false)
  const filtersRestoredRef = useRef(false)
  const hasPreFetchedRef = useRef(false)
  const handledSynchronouslyRef = useRef(false)

  // Data states
  const [organizations, setOrganizations] = useState<Organization[]>([])
  const [filterOptions, setFilterOptions] = useState({
    programs: [] as string[],
    years: [] as number[],
    categories: [] as string[],
    technologies: [] as string[],
    topics: [] as string[],
    contribution_types: [] as string[],
    difficulties: [] as string[],
    eligibility: [] as string[],
    communication_channels: [] as string[],
  })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [totalResults, setTotalResults] = useState(0)
  const [initialLoad, setInitialLoad] = useState(true)
  const previousProgramsRef = useRef<ProgramName[]>([])

  // Initialize selectedPrograms from URL params, default to GSoC
  const getInitialPrograms = useCallback((): ProgramName[] => {
    const programParam = searchParams.get("program")
    if (programParam && ["GSoC", "LFX", "SoB", "ESoC"].includes(programParam)) {
      return [programParam as ProgramName]
    }
    return ["GSoC"] // Default to GSoC
  }, [searchParams])

  // Initialize selectedPrograms directly from URL to prevent flash
  const initialPrograms = useMemo(
    () => getInitialPrograms(),
    [getInitialPrograms]
  )
  const [selectedPrograms, setSelectedPrograms] =
    useState<ProgramName[]>(initialPrograms)

  // Load saved filters from localStorage on initial load
  const savedFilters = useMemo(() => {
    if (!filtersRestoredRef.current && typeof window !== "undefined") {
      return loadFiltersFromStorage()
    }
    return null
  }, [])

  // Filter states - initialize from saved filters if available
  const [searchTerm, setSearchTerm] = useState(savedFilters?.searchTerm || "")
  const debouncedSearchTerm = useDebounce(searchTerm, 150)
  const [selectedYears, setSelectedYears] = useState<number[]>(
    savedFilters?.years || []
  )
  const [selectedCategories, setSelectedCategories] = useState<string[]>(
    savedFilters?.categories || []
  )
  const [selectedTechnologies, setSelectedTechnologies] = useState<string[]>(
    savedFilters?.technologies || []
  )
  const [selectedTopics, setSelectedTopics] = useState<string[]>(
    savedFilters?.topics || []
  )

  // Advanced filter states
  const [selectedContributionTypes, setSelectedContributionTypes] = useState<
    string[]
  >(savedFilters?.contributionTypes || [])
  const [selectedDifficulties, setSelectedDifficulties] = useState<string[]>(
    savedFilters?.difficulties || []
  )
  const [selectedEligibility, setSelectedEligibility] = useState<string[]>(
    savedFilters?.eligibility || []
  )
  const [selectedCommunicationChannels, setSelectedCommunicationChannels] =
    useState<string[]>(savedFilters?.communicationChannels || [])
  const [minScore, setMinScore] = useState<number | null>(
    savedFilters?.minScore ?? null
  )

  // Compare feature states - initialize from localStorage
  const getInitialCompareSelection = (): Set<string> => {
    if (typeof window === "undefined") return new Set()
    try {
      const saved = localStorage.getItem(COMPARE_SELECTION_KEY)
      if (saved) {
        const ids = JSON.parse(saved) as string[]
        return new Set(ids)
      }
    } catch (error) {
      console.error(
        "Failed to load compare selection from localStorage:",
        error
      )
    }
    return new Set()
  }

  const [selectedForCompare, setSelectedForCompare] = useState<Set<string>>(
    () => getInitialCompareSelection()
  )

  // Save compare selection to localStorage whenever it changes
  useEffect(() => {
    if (typeof window !== "undefined" && selectedForCompare.size > 0) {
      try {
        localStorage.setItem(
          COMPARE_SELECTION_KEY,
          JSON.stringify(Array.from(selectedForCompare))
        )
      } catch (error) {
        console.error(
          "Failed to save compare selection to localStorage:",
          error
        )
      }
    } else if (typeof window !== "undefined" && selectedForCompare.size === 0) {
      // Clear localStorage when selection is empty
      try {
        localStorage.removeItem(COMPARE_SELECTION_KEY)
      } catch (error) {
        console.error(
          "Failed to clear compare selection from localStorage:",
          error
        )
      }
    }
  }, [selectedForCompare])

  const handleCompareToggle = useCallback(
    (orgId: string, checked: boolean) => {
      if (!checked) {
        // Removing is always allowed
        setSelectedForCompare((prev) => {
          const newSet = new Set(prev)
          newSet.delete(orgId)
          return newSet
        })
        return
      }

      // Check authentication before allowing selection
      if (!isAuthenticated) {
        toast.info("Please login or signup to compare organizations")
        router.push("/login")
        return
      }

      // When adding, check if organization shares a program with already selected ones
      const orgToAdd = organizations.find((org) => org._id === orgId)
      if (!orgToAdd) return

      const selectedOrgs = Array.from(selectedForCompare)
        .map((id) => organizations.find((org) => org._id === id))
        .filter((org): org is Organization => org !== undefined)

      if (selectedOrgs.length === 0) {
        // First selection is always allowed
        if (selectedForCompare.size < 5) {
          setSelectedForCompare((prev) => {
            const newSet = new Set(prev)
            newSet.add(orgId)
            return newSet
          })
        }
        return
      }

      // Get programs from already selected organizations
      const selectedPrograms = new Set<string>()
      selectedOrgs.forEach((org) => {
        org.participation?.forEach((p) => {
          selectedPrograms.add(p.program)
        })
      })

      // Get programs from the organization being added
      const orgToAddPrograms = new Set<string>()
      orgToAdd.participation?.forEach((p) => {
        orgToAddPrograms.add(p.program)
      })

      // Check if there's any common program
      const hasCommonProgram = Array.from(selectedPrograms).some((program) =>
        orgToAddPrograms.has(program)
      )

      if (!hasCommonProgram) {
        toast.error(
          "Cannot compare organizations from different programs. Please select organizations from the same program."
        )
        return
      }

      // If they share a program, allow selection
      if (selectedForCompare.size < 5) {
        setSelectedForCompare((prev) => {
          const newSet = new Set(prev)
          newSet.add(orgId)
          return newSet
        })
      }
    },
    [organizations, selectedForCompare, isAuthenticated, router]
  )

  const handleCompare = useCallback(() => {
    // Check authentication before allowing comparison
    if (!isAuthenticated) {
      toast.info("Please login or signup to compare organizations")
      router.push("/login")
      return
    }

    if (selectedForCompare.size >= 2) {
      const slugs = Array.from(selectedForCompare)
        .map((id) => organizations.find((org) => org._id === id)?.slug)
        .filter(Boolean)
      router.push(`/dashboard/compare?orgs=${slugs.join(",")}`)
    }
  }, [selectedForCompare, organizations, router, isAuthenticated])

  // Restore selected organizations from URL param when coming back from compare page
  // This runs after organizations are loaded to ensure we can match slugs to IDs
  const hasRestoredFromURL = useRef(false)
  useEffect(() => {
    const compareParam = searchParams.get("compare")
    if (
      compareParam &&
      organizations.length > 0 &&
      !hasRestoredFromURL.current
    ) {
      const slugs = compareParam.split(",").filter(Boolean)
      // Convert slugs to IDs
      const ids = slugs
        .map((slug) => organizations.find((org) => org.slug === slug)?._id)
        .filter(Boolean) as string[]

      if (ids.length > 0) {
        setSelectedForCompare(new Set(ids))
        hasRestoredFromURL.current = true
        // Remove the compare param from URL without reloading
        const newUrl = new URL(window.location.href)
        newUrl.searchParams.delete("compare")
        window.history.replaceState({}, "", newUrl.toString())
      }
    }
  }, [searchParams, organizations])

  // Also restore from localStorage on mount (in case URL param is missing)
  // Only restore if we haven't restored from URL and organizations are loaded
  const hasRestoredFromLocalStorage = useRef(false)
  useEffect(() => {
    if (
      organizations.length > 0 &&
      !hasRestoredFromURL.current &&
      !hasRestoredFromLocalStorage.current &&
      selectedForCompare.size === 0
    ) {
      const saved = getInitialCompareSelection()
      if (saved.size > 0) {
        // Verify that saved IDs still exist in current organizations
        const validIds = Array.from(saved).filter((id) =>
          organizations.some((org) => org._id === id)
        )
        if (validIds.length > 0) {
          setSelectedForCompare(new Set(validIds))
          hasRestoredFromLocalStorage.current = true
        }
      }
    }
  }, [organizations, selectedForCompare.size])

  // Initialize selectedPrograms from URL params only on initial mount
  // Don't reset when user manually selects programs
  const hasInitializedFromURL = useRef(false)
  useEffect(() => {
    // Only initialize from URL once on mount, not on every change
    if (!hasInitializedFromURL.current) {
      const programs = getInitialPrograms()
      if (programs.length > 0) {
        setSelectedPrograms(programs)
        hasInitializedFromURL.current = true

        // Save program to localStorage when selected from URL
        if (typeof window !== "undefined") {
          localStorage.setItem("lastOpenedProgram", programs[0])
        }
      } else {
        hasInitializedFromURL.current = true
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []) // Only run once on mount

  // Update URL when selectedPrograms changes (but not on initial mount)
  const isInitialMount = useRef(true)
  useEffect(() => {
    // Skip URL update on initial mount
    if (isInitialMount.current) {
      isInitialMount.current = false
      return
    }

    // Update URL to reflect the first selected program (or remove if none)
    // This maintains URL sync but allows multiple selections in state
    if (typeof window !== "undefined") {
      const newUrl = new URL(window.location.href)
      if (selectedPrograms.length > 0) {
        newUrl.searchParams.set("program", selectedPrograms[0])
        // Update the last opened program
        localStorage.setItem("lastOpenedProgram", selectedPrograms[0])
      } else {
        newUrl.searchParams.delete("program")
      }
      window.history.replaceState({}, "", newUrl.toString())
    }
  }, [selectedPrograms])

  // Pre-fetch all programs on mount for zero loading time when switching
  useEffect(() => {
    const programs: ProgramName[] = ["GSoC", "LFX", "SoB", "ESoC"]
    const preFetchPromises: Promise<void>[] = []

    programs.forEach((program) => {
      const cacheKey = JSON.stringify({ program: [program] })
      const cached = organizationsCache.get(cacheKey)
      const cacheAge = cached ? Date.now() - cached.timestamp : Infinity

      // Only pre-fetch if cache doesn't exist or is stale
      if (!cached || cacheAge >= CACHE_DURATION) {
        const promise = fetchOrganizations({
          program: [program],
          page: 1,
          limit: 1000,
        })
          .then((response) => {
            const cacheEntry: CacheEntry = {
              organizations: response.organizations,
              totalResults: response.pagination.total,
              filterOptions: response.filters
                ? {
                    programs: response.filters.programs || [],
                    years: response.filters.years || [],
                    categories: response.filters.categories || [],
                    technologies: response.filters.technologies || [],
                    topics: response.filters.topics || [],
                    contribution_types:
                      response.filters.contribution_types || [],
                    difficulties: response.filters.difficulties || [],
                    eligibility: response.filters.eligibility || [],
                    communication_channels:
                      response.filters.communication_channels || [],
                  }
                : undefined,
              timestamp: Date.now(),
            }
            organizationsCache.set(cacheKey, cacheEntry)
            saveCacheToStorage() // Persist to localStorage
          })
          .catch((error) => {
            // Silently fail - pre-fetch is best effort
            console.log(`Pre-fetch failed for ${program}:`, error)
          })

        preFetchPromises.push(promise)
      }
    })

    // Pre-fetch all programs in parallel (non-blocking)
    if (preFetchPromises.length > 0) {
      Promise.all(preFetchPromises).catch(() => {
        // Ignore errors - pre-fetch is best effort
      })
    }
  }, []) // Only run once on mount

  // Mark filters as restored after initial load
  useEffect(() => {
    if (!filtersRestoredRef.current) {
      filtersRestoredRef.current = true
    }
  }, [])

  // Save filters to localStorage whenever they change
  useEffect(() => {
    // Don't save on initial load (before filters are restored)
    if (!filtersRestoredRef.current) return

    const filtersToSave: SavedFilters = {
      years: selectedYears,
      categories: selectedCategories,
      technologies: selectedTechnologies,
      topics: selectedTopics,
      contributionTypes: selectedContributionTypes,
      difficulties: selectedDifficulties,
      eligibility: selectedEligibility,
      communicationChannels: selectedCommunicationChannels,
      minScore: minScore,
      searchTerm: searchTerm,
    }

    saveFiltersToStorage(filtersToSave)
  }, [
    selectedYears,
    selectedCategories,
    selectedTechnologies,
    selectedTopics,
    selectedContributionTypes,
    selectedDifficulties,
    selectedEligibility,
    selectedCommunicationChannels,
    minScore,
    searchTerm,
  ])

  // Check if program is selected from URL (coming from landing page or navbar)
  // Check directly from URL params to avoid flash during state initialization
  const isProgramFromURL = useMemo(() => {
    const programParam = searchParams.get("program")
    return (
      programParam !== null &&
      ["GSoC", "LFX", "SoB", "ESoC"].includes(programParam)
    )
  }, [searchParams])

  // Scroll detection for search bar width adjustment
  const [isScrolled, setIsScrolled] = useState(false)

  useEffect(() => {
    const handleScroll = () => {
      const scrollPosition = window.scrollY || window.pageYOffset
      setIsScrolled(scrollPosition > 100) // Adjust threshold as needed
    }

    window.addEventListener("scroll", handleScroll)
    return () => window.removeEventListener("scroll", handleScroll)
  }, [])

  // Check if we should show modal or redirect to last program
  const shouldShowModal = useMemo(() => {
    const showModalParam = searchParams.get("showModal")
    const programParam = searchParams.get("program")

    // If showModal=true is explicitly set, show the modal
    if (showModalParam === "true") {
      return true
    }

    // If a program is already selected in URL, don't show modal
    if (programParam && ["GSoC", "LFX", "SoB", "ESoC"].includes(programParam)) {
      return false
    }

    // Otherwise, check if we should redirect to last program
    return false
  }, [searchParams])

  const [, setShowProgramModal] = useState(shouldShowModal)

  // Load cache on mount for instant loading
  useEffect(() => {
    loadOrganizationsCache()
    loadFilterOptionsCache()
  }, [])

  // Handle redirect to last opened program
  useEffect(() => {
    const showModalParam = searchParams.get("showModal")
    const programParam = searchParams.get("program")

    // If showModal=true is set, show modal and don't redirect
    if (showModalParam === "true") {
      setShowProgramModal(true)
      return
    }

    // If program is already in URL, don't redirect
    if (programParam && ["GSoC", "LFX", "SoB", "ESoC"].includes(programParam)) {
      setShowProgramModal(false)
      return
    }

    // Only redirect if we haven't redirected yet and no program/showModal param exists
    if (!hasRedirectedRef.current) {
      // Check localStorage for last opened program
      if (typeof window !== "undefined") {
        const lastProgram = localStorage.getItem("lastOpenedProgram")
        if (
          lastProgram &&
          ["GSoC", "LFX", "SoB", "ESoC"].includes(lastProgram)
        ) {
          // Redirect to last opened program (use dashboard route since we're in dashboard)
          hasRedirectedRef.current = true
          router.replace(`/dashboard/organizations?program=${lastProgram}`)
          return
        }
      }

      // No last program found, show modal
      setShowProgramModal(true)
      hasRedirectedRef.current = true
    }
  }, [searchParams, router])

  useEffect(() => {
    // Update modal state when URL changes (e.g., when showModal param is removed)
    const showModalParam = searchParams.get("showModal")
    const programParam = searchParams.get("program")

    if (showModalParam === "true") {
      setShowProgramModal(true)
      // Reset redirect ref when showModal is explicitly set
      hasRedirectedRef.current = false
    } else if (
      programParam &&
      ["GSoC", "LFX", "SoB", "ESoC"].includes(programParam)
    ) {
      setShowProgramModal(false)
    }
  }, [searchParams])

  // Fetch organizations when filters change
  const loadOrganizations = useCallback(async () => {
    // Skip if we already handled it synchronously in handleProgramToggle
    if (handledSynchronouslyRef.current) {
      return
    }

    // Don't fetch if no program is selected
    if (selectedPrograms.length === 0) {
      setOrganizations([])
      setTotalResults(0)
      setInitialLoad(false)
      setLoading(false)
      previousProgramsRef.current = []
      isFetchingRef.current = false
      return
    }

    // Check cache first for instant results
    const filterParams = {
      search: debouncedSearchTerm.trim() || undefined,
      program: selectedPrograms.length > 0 ? selectedPrograms : undefined,
      year: selectedYears.length > 0 ? selectedYears : undefined,
      category: selectedCategories.length > 0 ? selectedCategories : undefined,
      technology:
        selectedTechnologies.length > 0 ? selectedTechnologies : undefined,
      topic: selectedTopics.length > 0 ? selectedTopics : undefined,
    }

    const cachedData = getCachedOrganizations(filterParams)
    if (cachedData) {
      console.log("✅ Using cached organizations data")
      setOrganizations(cachedData.organizations)
      setTotalResults(cachedData.totalResults)
      setFilterOptions({
        programs: cachedData.filterOptions.programs || [],
        years: cachedData.filterOptions.years || [],
        categories: cachedData.filterOptions.categories || [],
        technologies: cachedData.filterOptions.technologies || [],
        topics: cachedData.filterOptions.topics || [],
        contribution_types: cachedData.filterOptions.contribution_types || [],
        difficulties: cachedData.filterOptions.difficulties || [],
        eligibility: cachedData.filterOptions.eligibility || [],
        communication_channels:
          cachedData.filterOptions.communication_channels || [],
      })
      setLoading(false)
      setInitialLoad(false)

      // Still refresh in background if cache is getting old
      const cacheAge = Date.now() - cachedData.timestamp
      if (cacheAge > 12.5 * 60 * 1000) {
        // Refresh if older than 12.5 minutes
        // Continue to fetch fresh data in background
      } else {
        return // Use cache and don't fetch
      }
    }

    // Check if program changed
    const programChanged =
      JSON.stringify(previousProgramsRef.current) !==
      JSON.stringify(selectedPrograms)
    previousProgramsRef.current = [...selectedPrograms]

    // Check if we have only program filter (no other filters)
    const hasOnlyProgramFilter =
      selectedPrograms.length > 0 &&
      selectedYears.length === 0 &&
      selectedCategories.length === 0 &&
      selectedTechnologies.length === 0 &&
      selectedTopics.length === 0 &&
      selectedContributionTypes.length === 0 &&
      selectedDifficulties.length === 0 &&
      selectedEligibility.length === 0 &&
      selectedCommunicationChannels.length === 0 &&
      minScore === null &&
      !debouncedSearchTerm.trim()

    // Create cache key for regular cache check
    const cacheKey = JSON.stringify({
      program: selectedPrograms,
      year: selectedYears,
      category: selectedCategories,
      technology: selectedTechnologies,
      topic: selectedTopics,
      contribution_type: selectedContributionTypes,
      difficulty: selectedDifficulties,
      eligibility: selectedEligibility,
      communication_channel: selectedCommunicationChannels,
      min_score: minScore,
      search: debouncedSearchTerm.trim() || undefined,
    })

    // PRIORITY 1: Check if we have all organizations pre-fetched and only program filter - INSTANT
    if (hasOnlyProgramFilter && allOrganizationsCache) {
      // Use pre-indexed data for instant filtering - O(1) lookup instead of O(n) filter
      let filtered: Organization[] = []
      if (selectedPrograms.length === 1) {
        // Single program - instant lookup from pre-indexed Map
        filtered = organizationsByProgram.get(selectedPrograms[0]) || []
      } else if (selectedPrograms.length > 1) {
        // Multiple programs - combine from pre-indexed Maps (still fast)
        const seen = new Set<string>()
        selectedPrograms.forEach((program) => {
          const orgs = organizationsByProgram.get(program) || []
          orgs.forEach((org) => {
            if (!seen.has(org._id)) {
              seen.add(org._id)
              filtered.push(org)
            }
          })
        })
      }

      setOrganizations(filtered)
      setTotalResults(filtered.length)
      if (allOrganizationsCache.filterOptions) {
        setFilterOptions({
          programs: allOrganizationsCache.filterOptions.programs || [],
          years: allOrganizationsCache.filterOptions.years || [],
          categories: allOrganizationsCache.filterOptions.categories || [],
          technologies: allOrganizationsCache.filterOptions.technologies || [],
          topics: allOrganizationsCache.filterOptions.topics || [],
          contribution_types:
            allOrganizationsCache.filterOptions.contribution_types || [],
          difficulties: allOrganizationsCache.filterOptions.difficulties || [],
          eligibility: allOrganizationsCache.filterOptions.eligibility || [],
          communication_channels:
            allOrganizationsCache.filterOptions.communication_channels || [],
        })
      }
      setInitialLoad(false)
      setLoading(false) // No loading - instant display

      // Refresh in background if cache is stale
      const cacheAge = Date.now() - allOrganizationsCache.timestamp
      if (cacheAge > CACHE_DURATION) {
        preFetchAllOrganizations().catch(console.error)
      }

      return // Exit early - data shown instantly from pre-fetched cache
    }

    // PRIORITY 2: Check regular cache - INSTANT if available
    if (hasOnlyProgramFilter) {
      const cached = organizationsCache.get(cacheKey)
      if (cached) {
        // Use cached data immediately - ZERO loading time
        setOrganizations(cached.organizations)
        setTotalResults(cached.totalResults)
        if (cached.filterOptions) {
          setFilterOptions({
            programs: cached.filterOptions.programs || [],
            years: cached.filterOptions.years || [],
            categories: cached.filterOptions.categories || [],
            technologies: cached.filterOptions.technologies || [],
            topics: cached.filterOptions.topics || [],
            contribution_types: cached.filterOptions.contribution_types || [],
            difficulties: cached.filterOptions.difficulties || [],
            eligibility: cached.filterOptions.eligibility || [],
            communication_channels:
              cached.filterOptions.communication_channels || [],
          })
        }
        setInitialLoad(false)
        setLoading(false) // No loading state - instant display

        // Refresh in background if cache is stale
        const cacheAge = Date.now() - cached.timestamp
        if (cacheAge > CACHE_DURATION) {
          // Fetch in background to update cache (silently, no loading state)
          isFetchingRef.current = true
          const abortController = new AbortController()
          abortControllerRef.current = abortController

          fetchOrganizations({
            program: selectedPrograms,
            page: 1,
            limit: 1000,
            signal: abortController.signal,
          })
            .then((response) => {
              const cacheEntry: CacheEntry = {
                organizations: response.organizations,
                totalResults: response.pagination.total,
                filterOptions: response.filters
                  ? {
                      programs: response.filters.programs || [],
                      years: response.filters.years || [],
                      categories: response.filters.categories || [],
                      technologies: response.filters.technologies || [],
                      topics: response.filters.topics || [],
                      contribution_types:
                        response.filters.contribution_types || [],
                      difficulties: response.filters.difficulties || [],
                      eligibility: response.filters.eligibility || [],
                      communication_channels:
                        response.filters.communication_channels || [],
                    }
                  : undefined,
                timestamp: Date.now(),
              }
              organizationsCache.set(cacheKey, cacheEntry)
              saveCacheToStorage()

              // Silently update UI with fresh data
              setOrganizations(response.organizations)
              setTotalResults(response.pagination.total)
              if (response.filters) {
                setFilterOptions({
                  programs: response.filters.programs || [],
                  years: response.filters.years || [],
                  categories: response.filters.categories || [],
                  technologies: response.filters.technologies || [],
                  topics: response.filters.topics || [],
                  contribution_types: response.filters.contribution_types || [],
                  difficulties: response.filters.difficulties || [],
                  eligibility: response.filters.eligibility || [],
                  communication_channels:
                    response.filters.communication_channels || [],
                })
              }
              isFetchingRef.current = false
              abortControllerRef.current = null
            })
            .catch((error) => {
              if (
                error instanceof Error &&
                error.message === "Request was cancelled"
              ) {
                return
              }
              console.error(
                "Error fetching organizations in background:",
                error
              )
              isFetchingRef.current = false
              abortControllerRef.current = null
            })
        }
        return // Exit early - data already shown from cache
      }
    }

    // PRIORITY 3: Only if no cache available, set loading and make API call
    if (programChanged && organizations.length === 0) {
      // Only show loading if we have no data to display
      setLoading(true)
      setInitialLoad(false)
    }

    // Prevent concurrent requests
    if (isFetchingRef.current) {
      console.log("Request already in progress, skipping...")
      return
    }

    // Cancel previous request if any
    if (abortControllerRef.current) {
      abortControllerRef.current.abort()
    }

    // Create new AbortController for this request
    const abortController = new AbortController()
    abortControllerRef.current = abortController

    isFetchingRef.current = true
    // Only show loading if we don't have existing data
    if (organizations.length === 0) {
      setLoading(true)
    }
    setError(null)

    try {
      const searchQuery = debouncedSearchTerm.trim() || undefined

      const response = await fetchOrganizations({
        search: searchQuery,
        program: selectedPrograms.length > 0 ? selectedPrograms : undefined,
        year: selectedYears.length > 0 ? selectedYears : undefined,
        category:
          selectedCategories.length > 0 ? selectedCategories : undefined,
        technology:
          selectedTechnologies.length > 0 ? selectedTechnologies : undefined,
        topic: selectedTopics.length > 0 ? selectedTopics : undefined,
        contribution_type:
          selectedContributionTypes.length > 0
            ? selectedContributionTypes
            : undefined,
        difficulty:
          selectedDifficulties.length > 0 ? selectedDifficulties : undefined,
        eligibility:
          selectedEligibility.length > 0 ? selectedEligibility : undefined,
        communication_channel:
          selectedCommunicationChannels.length > 0
            ? selectedCommunicationChannels
            : undefined,
        min_score: minScore || undefined,
        page: 1,
        limit: 1000,
        signal: abortController.signal,
      })

      setOrganizations(response.organizations)
      setTotalResults(response.pagination.total)
      if (response.filters) {
        setFilterOptions({
          programs: response.filters.programs || [],
          years: response.filters.years || [],
          categories: response.filters.categories || [],
          technologies: response.filters.technologies || [],
          topics: response.filters.topics || [],
          contribution_types: response.filters.contribution_types || [],
          difficulties: response.filters.difficulties || [],
          eligibility: response.filters.eligibility || [],
          communication_channels: response.filters.communication_channels || [],
        })
      }
      setInitialLoad(false)

      // Save to cache for future instant loading
      if (response.filters) {
        const cacheKey = JSON.stringify(filterParams)
        saveOrganizationsCache(
          cacheKey,
          response.organizations,
          response.filters,
          response.pagination.total
        )
      }

      // Cache the result if it's a simple program-only query
      if (hasOnlyProgramFilter) {
        const cacheEntry: CacheEntry = {
          organizations: response.organizations,
          totalResults: response.pagination.total,
          filterOptions: response.filters
            ? {
                programs: response.filters.programs || [],
                years: response.filters.years || [],
                categories: response.filters.categories || [],
                technologies: response.filters.technologies || [],
                topics: response.filters.topics || [],
                contribution_types: response.filters.contribution_types || [],
                difficulties: response.filters.difficulties || [],
                eligibility: response.filters.eligibility || [],
                communication_channels:
                  response.filters.communication_channels || [],
              }
            : undefined,
          timestamp: Date.now(),
        }
        organizationsCache.set(cacheKey, cacheEntry)
        saveCacheToStorage() // Persist to localStorage
      }
    } catch (err: unknown) {
      // Don't set error if request was aborted or cancelled (user switching programs)
      if (
        (err instanceof Error && err.name === "AbortError") ||
        (err instanceof Error && err.message === "Request was cancelled")
      ) {
        console.log("Request was aborted/cancelled (likely program switch)")
        // Note: isFetchingRef will be cleared in finally block
        return
      }

      const errorMessage =
        err instanceof Error ? err.message : "Failed to load organizations"
      setError(errorMessage)
      console.error("Failed to load organizations:", err)
    } finally {
      // Always clear loading state and ref, regardless of how function exits
      setLoading(false)
      isFetchingRef.current = false
      // Clear the abort controller ref when request completes
      if (abortControllerRef.current === abortController) {
        abortControllerRef.current = null
      }
    }
  }, [
    debouncedSearchTerm,
    selectedPrograms,
    selectedYears,
    organizations.length,
    selectedCategories,
    selectedTechnologies,
    selectedTopics,
    selectedContributionTypes,
    selectedDifficulties,
    selectedEligibility,
    selectedCommunicationChannels,
    minScore,
  ])

  // Pre-fetch all organizations immediately on mount (no waiting)
  useEffect(() => {
    if (!hasPreFetchedRef.current) {
      hasPreFetchedRef.current = true
      // Start pre-fetch immediately - don't wait
      preFetchAllOrganizations().catch(console.error)
    }
  }, [])

  // Also try to pre-fetch if cache is empty or stale
  useEffect(() => {
    if (!allOrganizationsCache) {
      // Cache is empty, start pre-fetch
      preFetchAllOrganizations().catch(console.error)
    } else {
      const cacheAge = Date.now() - allOrganizationsCache.timestamp
      if (cacheAge > CACHE_DURATION) {
        // Cache is stale, refresh in background
        preFetchAllOrganizations().catch(console.error)
      }
    }
  }, [])

  useEffect(() => {
    loadOrganizations()

    // Cleanup: cancel any pending requests on unmount
    return () => {
      // Check current ref value (may have changed since effect ran)
      if (abortControllerRef.current) {
        abortControllerRef.current.abort()
        abortControllerRef.current = null
      }
      isFetchingRef.current = false
    }
  }, [loadOrganizations])

  // Preload logos for first visible organizations (above the fold only)
  useEffect(() => {
    if (organizations.length > 0 && typeof window !== "undefined") {
      // Preload first 6 organization logos (above the fold) with high priority
      const logosToPreload = organizations
        .slice(0, 6)
        .map((org) => org.image_url)
        .filter((url): url is string => !!url)

      logosToPreload.forEach((url) => {
        // Use link preload for critical above-the-fold images
        const link = document.createElement("link")
        link.rel = "preload"
        link.as = "image"
        link.href = url
        link.setAttribute("fetchpriority", "high")
        // Add crossorigin if needed for external images
        if (url.startsWith("http")) {
          link.crossOrigin = "anonymous"
        }
        document.head.appendChild(link)
      })
    }
  }, [organizations])

  const handleProgramToggle = useCallback(
    (program: ProgramName) => {
      const newPrograms: ProgramName[] = (() => {
        const current = selectedPrograms
        // If clicking the same program, deselect it
        if (current.includes(program)) {
          return []
        }
        // Otherwise, select only this program (single selection)
        return [program]
      })()

      // IMMEDIATELY check cache and filter synchronously before state update
      // This ensures instant display with zero delay
      if (
        newPrograms.length > 0 &&
        selectedYears.length === 0 &&
        selectedCategories.length === 0 &&
        selectedTechnologies.length === 0 &&
        selectedTopics.length === 0 &&
        selectedContributionTypes.length === 0 &&
        selectedDifficulties.length === 0 &&
        selectedEligibility.length === 0 &&
        selectedCommunicationChannels.length === 0 &&
        minScore === null &&
        !debouncedSearchTerm.trim()
      ) {
        // PRIORITY 1: Check allOrganizationsCache first - INSTANT
        if (allOrganizationsCache && newPrograms.length === 1) {
          // Use pre-indexed data for single program - O(1) lookup, instant!
          const program = newPrograms[0]
          const filtered = organizationsByProgram.get(program) || []

          // Update state immediately - synchronous, no delay
          setOrganizations(filtered)
          setTotalResults(filtered.length)
          if (allOrganizationsCache.filterOptions) {
            setFilterOptions({
              programs: allOrganizationsCache.filterOptions.programs || [],
              years: allOrganizationsCache.filterOptions.years || [],
              categories: allOrganizationsCache.filterOptions.categories || [],
              technologies:
                allOrganizationsCache.filterOptions.technologies || [],
              topics: allOrganizationsCache.filterOptions.topics || [],
              contribution_types:
                allOrganizationsCache.filterOptions.contribution_types || [],
              difficulties:
                allOrganizationsCache.filterOptions.difficulties || [],
              eligibility:
                allOrganizationsCache.filterOptions.eligibility || [],
              communication_channels:
                allOrganizationsCache.filterOptions.communication_channels ||
                [],
            })
          }
          setInitialLoad(false)
          setLoading(false)
          handledSynchronouslyRef.current = true
          setSelectedPrograms(newPrograms)

          // Refresh in background if stale
          const cacheAge = Date.now() - allOrganizationsCache.timestamp
          if (cacheAge > CACHE_DURATION) {
            preFetchAllOrganizations().catch(console.error)
          }

          // Reset flag after a tick to allow future updates
          setTimeout(() => {
            handledSynchronouslyRef.current = false
          }, 0)
          return // Exit early - instant display
        }

        // PRIORITY 2: Check regular cache - INSTANT
        const cacheKey = JSON.stringify({
          program: newPrograms,
          year: selectedYears,
          category: selectedCategories,
          technology: selectedTechnologies,
          topic: selectedTopics,
          contribution_type: selectedContributionTypes,
          difficulty: selectedDifficulties,
          eligibility: selectedEligibility,
          communication_channel: selectedCommunicationChannels,
          min_score: minScore,
          search: debouncedSearchTerm.trim() || undefined,
        })

        const cached = organizationsCache.get(cacheKey)
        if (cached) {
          // Use cached data immediately - ZERO loading time
          setOrganizations(cached.organizations)
          setTotalResults(cached.totalResults)
          if (cached.filterOptions) {
            setFilterOptions({
              programs: cached.filterOptions.programs || [],
              years: cached.filterOptions.years || [],
              categories: cached.filterOptions.categories || [],
              technologies: cached.filterOptions.technologies || [],
              topics: cached.filterOptions.topics || [],
              contribution_types: cached.filterOptions.contribution_types || [],
              difficulties: cached.filterOptions.difficulties || [],
              eligibility: cached.filterOptions.eligibility || [],
              communication_channels:
                cached.filterOptions.communication_channels || [],
            })
          }
          setInitialLoad(false)
          setLoading(false)
          handledSynchronouslyRef.current = true
          setSelectedPrograms(newPrograms)

          // Refresh in background if stale
          const cacheAge = Date.now() - cached.timestamp
          if (cacheAge > CACHE_DURATION) {
            // Background refresh - don't block UI
            isFetchingRef.current = true
            const abortController = new AbortController()
            abortControllerRef.current = abortController

            fetchOrganizations({
              program: newPrograms,
              page: 1,
              limit: 1000,
              signal: abortController.signal,
            })
              .then((response) => {
                const cacheEntry: CacheEntry = {
                  organizations: response.organizations,
                  totalResults: response.pagination.total,
                  filterOptions: response.filters
                    ? {
                        programs: response.filters.programs || [],
                        years: response.filters.years || [],
                        categories: response.filters.categories || [],
                        technologies: response.filters.technologies || [],
                        topics: response.filters.topics || [],
                        contribution_types:
                          response.filters.contribution_types || [],
                        difficulties: response.filters.difficulties || [],
                        eligibility: response.filters.eligibility || [],
                        communication_channels:
                          response.filters.communication_channels || [],
                      }
                    : undefined,
                  timestamp: Date.now(),
                }
                organizationsCache.set(cacheKey, cacheEntry)
                saveCacheToStorage()

                // Silently update UI with fresh data
                setOrganizations(response.organizations)
                setTotalResults(response.pagination.total)
                if (response.filters) {
                  setFilterOptions({
                    programs: response.filters.programs || [],
                    years: response.filters.years || [],
                    categories: response.filters.categories || [],
                    technologies: response.filters.technologies || [],
                    topics: response.filters.topics || [],
                    contribution_types:
                      response.filters.contribution_types || [],
                    difficulties: response.filters.difficulties || [],
                    eligibility: response.filters.eligibility || [],
                    communication_channels:
                      response.filters.communication_channels || [],
                  })
                }
                isFetchingRef.current = false
                abortControllerRef.current = null
              })
              .catch((error) => {
                if (
                  error instanceof Error &&
                  error.message === "Request was cancelled"
                ) {
                  return
                }
                console.error(
                  "Error fetching organizations in background:",
                  error
                )
                isFetchingRef.current = false
                abortControllerRef.current = null
              })
          }

          // Reset flag after a tick to allow future updates
          setTimeout(() => {
            handledSynchronouslyRef.current = false
          }, 0)
          return // Exit early - instant display
        }
      }

      // If no cache available, update program and let loadOrganizations handle it
      handledSynchronouslyRef.current = false
      setSelectedPrograms(newPrograms)
    },
    [
      selectedPrograms,
      selectedYears,
      selectedCategories,
      selectedTechnologies,
      selectedTopics,
      selectedContributionTypes,
      selectedDifficulties,
      selectedEligibility,
      selectedCommunicationChannels,
      minScore,
      debouncedSearchTerm,
    ]
  )

  const handleYearToggle = useCallback((year: number) => {
    setSelectedYears((prev) =>
      prev.includes(year) ? prev.filter((y) => y !== year) : [...prev, year]
    )
  }, [])

  const handleCategoryToggle = useCallback((category: string) => {
    setSelectedCategories((prev) =>
      prev.includes(category)
        ? prev.filter((c) => c !== category)
        : [...prev, category]
    )
  }, [])

  const handleTechnologyToggle = useCallback((technology: string) => {
    setSelectedTechnologies((prev) =>
      prev.includes(technology)
        ? prev.filter((t) => t !== technology)
        : [...prev, technology]
    )
  }, [])

  const handleTopicToggle = useCallback((topic: string) => {
    setSelectedTopics((prev) =>
      prev.includes(topic) ? prev.filter((t) => t !== topic) : [...prev, topic]
    )
  }, [])

  const handleContributionTypeToggle = useCallback((type: string) => {
    setSelectedContributionTypes((prev) =>
      prev.includes(type) ? prev.filter((t) => t !== type) : [...prev, type]
    )
  }, [])

  const handleDifficultyToggle = useCallback((difficulty: string) => {
    setSelectedDifficulties((prev) =>
      prev.includes(difficulty)
        ? prev.filter((d) => d !== difficulty)
        : [...prev, difficulty]
    )
  }, [])

  const handleEligibilityToggle = useCallback((eligibility: string) => {
    setSelectedEligibility((prev) =>
      prev.includes(eligibility)
        ? prev.filter((e) => e !== eligibility)
        : [...prev, eligibility]
    )
  }, [])

  const handleCommunicationChannelToggle = useCallback((channel: string) => {
    setSelectedCommunicationChannels((prev) =>
      prev.includes(channel)
        ? prev.filter((c) => c !== channel)
        : [...prev, channel]
    )
  }, [])

  const handleMinScoreChange = useCallback((score: number | null) => {
    setMinScore(score)
  }, [])

  const handleClearAll = useCallback(() => {
    // Preserve program filter if it came from URL
    if (isProgramFromURL && selectedPrograms.length > 0) {
      // Keep the program, clear everything else
      setSelectedYears([])
      setSelectedCategories([])
      setSelectedTechnologies([])
      setSelectedTopics([])
      setSelectedContributionTypes([])
      setSelectedDifficulties([])
      setSelectedEligibility([])
      setSelectedCommunicationChannels([])
      setMinScore(null)
      setSearchTerm("")
      // Clear saved filters from localStorage
      if (typeof window !== "undefined") {
        localStorage.removeItem(FILTERS_STORAGE_KEY)
      }
    } else {
      // Clear everything including programs
      setSelectedPrograms([])
      setSelectedYears([])
      setSelectedCategories([])
      setSelectedTechnologies([])
      setSelectedTopics([])
      setSelectedContributionTypes([])
      setSelectedDifficulties([])
      setSelectedEligibility([])
      setSelectedCommunicationChannels([])
      setMinScore(null)
      setSearchTerm("")
      // Clear saved filters from localStorage
      if (typeof window !== "undefined") {
        localStorage.removeItem(FILTERS_STORAGE_KEY)
      }
    }
  }, [isProgramFromURL, selectedPrograms])

  const handlers = useMemo(
    () => ({
      onProgramToggle: handleProgramToggle,
      onYearToggle: handleYearToggle,
      onCategoryToggle: handleCategoryToggle,
      onTechnologyToggle: handleTechnologyToggle,
      onTopicToggle: handleTopicToggle,
      onContributionTypeToggle: handleContributionTypeToggle,
      onDifficultyToggle: handleDifficultyToggle,
      onEligibilityToggle: handleEligibilityToggle,
      onCommunicationChannelToggle: handleCommunicationChannelToggle,
      onMinScoreChange: handleMinScoreChange,
      onClearAll: handleClearAll,
    }),
    [
      handleProgramToggle,
      handleYearToggle,
      handleCategoryToggle,
      handleTechnologyToggle,
      handleTopicToggle,
      handleContributionTypeToggle,
      handleDifficultyToggle,
      handleEligibilityToggle,
      handleCommunicationChannelToggle,
      handleMinScoreChange,
      handleClearAll,
    ]
  )

  // Calculate active filter count
  const activeFilterCount = useMemo(() => {
    let count = 0
    if (!isProgramFromURL && selectedPrograms.length > 0) count++
    if (selectedYears.length > 0) count++
    if (selectedCategories.length > 0) count++
    if (selectedTechnologies.length > 0) count++
    if (selectedTopics.length > 0) count++
    if (selectedContributionTypes.length > 0) count++
    if (selectedDifficulties.length > 0) count++
    if (selectedEligibility.length > 0) count++
    if (selectedCommunicationChannels.length > 0) count++
    if (minScore !== null) count++
    return count
  }, [
    isProgramFromURL,
    selectedPrograms,
    selectedYears,
    selectedCategories,
    selectedTechnologies,
    selectedTopics,
    selectedContributionTypes,
    selectedDifficulties,
    selectedEligibility,
    selectedCommunicationChannels,
    minScore,
  ])

  // Get program-specific colors
  const getProgramColor = (program: ProgramName, isSelected: boolean) => {
    if (!isSelected) {
      return "text-white/60 hover:text-white/80 hover:bg-white/5"
    }

    switch (program) {
      case "GSoC":
        return "bg-yellow-400/20 text-yellow-400 border border-yellow-400/30"
      case "LFX":
        return "bg-blue-400/20 text-blue-400 border border-blue-400/30"
      case "SoB":
        return "bg-orange-400/20 text-orange-400 border border-orange-400/30"
      case "ESoC":
        return "bg-blue-600/20 text-blue-300 border border-blue-600/30"
      default:
        return "bg-yellow-400/20 text-yellow-400 border border-yellow-400/30"
    }
  }

  // Memoize program buttons to prevent unnecessary re-renders
  const programButtons = useMemo(() => {
    const programs: ProgramName[] = ["GSoC", "LFX", "SoB", "ESoC"]
    return programs.map((program) => {
      const isSelected = selectedPrograms.includes(program)
      const logoUrl = getProgramLogo(program)

      return (
        <button
          key={program}
          type="button"
          aria-label={`Select ${program} program`}
          onClick={() => handleProgramToggle(program)}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault()
              handleProgramToggle(program)
            }
          }}
          className={`px-3 py-1.5 rounded-md cursor-pointer transition-all text-sm font-medium flex items-center gap-2 focus:outline-none ${getProgramColor(program, isSelected)}`}
        >
          <Image
            src={logoUrl}
            alt={program}
            width={18}
            height={18}
            className={`w-4 h-4 object-contain ${
              program === "LFX" ? "brightness-0 invert" : ""
            }`}
            priority
            quality={75}
            loading="eager"
            fetchPriority="high"
            sizes="18px"
            unoptimized={
              logoUrl.includes("upload.wikimedia.org") ||
              logoUrl.includes("esoc.dev") ||
              logoUrl.includes("softr-files.com")
            }
          />
          <span>{program}</span>
        </button>
      )
    })
  }, [selectedPrograms, handleProgramToggle])

  return (
    <>
      {/* Hero Section */}
      <div className="relative">
        <div className="relative w-full max-w-[95%] mx-auto px-4 sm:px-6 lg:px-8 py-8">
          {/* Title and Description */}
          <div className="mb-6">
            {selectedPrograms.length > 0 ? (
              <>
                <h1
                  className={`text-3xl font-bold mb-2 transition-opacity ${
                    loading && !initialLoad ? "opacity-70" : ""
                  }`}
                >
                  <span className="bg-gradient-to-r from-white via-[#B899D6] to-white bg-clip-text text-transparent">
                    {selectedPrograms[0]} Organizations
                    {loading && !initialLoad && (
                      <span className="ml-3 inline-block">
                        <div className="w-5 h-5 border-2 border-[#B899D6]/50 border-t-[#B899D6] rounded-full animate-spin"></div>
                      </span>
                    )}
                  </span>
                </h1>
                <p
                  className={`text-white/70 text-base mb-6 transition-opacity ${
                    loading && !initialLoad ? "opacity-60" : ""
                  }`}
                >
                  Discover and explore organizations participating in{" "}
                  {selectedPrograms[0]}
                </p>
              </>
            ) : (
              <>
                <h1 className="text-3xl font-bold mb-2">
                  <span className="bg-gradient-to-r from-white via-[#B899D6] to-white bg-clip-text text-transparent">
                    Explore Organizations
                  </span>
                </h1>
                <p className="text-white/70 text-base mb-6">
                  Find the perfect open source organization for your mentorship
                  journey
                </p>
              </>
            )}
          </div>

          {/* Mobile Filter Drawer - Moved to Hero */}
          <div className="lg:hidden mb-4">
            <MobileFilterDrawer
              filterOptions={filterOptions}
              selectedPrograms={selectedPrograms}
              selectedYears={selectedYears}
              selectedCategories={selectedCategories}
              selectedTechnologies={selectedTechnologies}
              selectedTopics={selectedTopics}
              selectedContributionTypes={selectedContributionTypes}
              selectedDifficulties={selectedDifficulties}
              selectedEligibility={selectedEligibility}
              selectedCommunicationChannels={selectedCommunicationChannels}
              minScore={minScore}
              isProgramFromURL={isProgramFromURL}
              activeFilterCount={activeFilterCount}
              onProgramToggle={handleProgramToggle}
              onYearToggle={handleYearToggle}
              onCategoryToggle={handleCategoryToggle}
              onTechnologyToggle={handleTechnologyToggle}
              onTopicToggle={handleTopicToggle}
              onContributionTypeToggle={handleContributionTypeToggle}
              onDifficultyToggle={handleDifficultyToggle}
              onEligibilityToggle={handleEligibilityToggle}
              onCommunicationChannelToggle={handleCommunicationChannelToggle}
              onMinScoreChange={handleMinScoreChange}
              onClearAll={handleClearAll}
              totalResults={totalResults}
            />
          </div>
        </div>
      </div>

      {/* Filter by Program Section - Above search bar */}
      <div className="w-full max-w-[95%] mx-auto px-4 sm:px-6 lg:px-8 pb-4">
        <div className="flex items-center gap-3 md:gap-4">
          <span className="text-white/60 text-sm font-medium whitespace-nowrap">
            Filter by program:
          </span>
          <div className="flex items-center gap-1.5 bg-white/5 rounded-lg p-1 border border-white/10">
            {programButtons}
          </div>
        </div>
      </div>

      {/* Sticky Search Bar - Fixed at top when scrolling */}
      <div className="sticky top-0 z-50 w-full">
        <div className="w-full max-w-[95%] mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div
            className={`transition-all duration-300 ${
              isScrolled
                ? "flex flex-col lg:flex-row gap-6 lg:gap-8 items-start"
                : "flex flex-col sm:flex-row items-stretch sm:items-center gap-3 sm:gap-4"
            }`}
          >
            {/* Search Bar - Matches sidebar width when scrolled on large screens */}
            <div
              className={`transition-all duration-300 ${
                isScrolled
                  ? "w-full lg:w-72 xl:w-80 flex-shrink-0"
                  : "flex-1 w-full min-w-0"
              }`}
            >
              <div className="relative">
                <input
                  type="text"
                  placeholder="Search organizations, technologies, categories..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault()
                      loadOrganizations()
                    }
                  }}
                  className="w-full px-4 sm:px-5 py-2.5 sm:py-3 pl-10 sm:pl-12 bg-[#271E37]/40 backdrop-blur-md border border-[#8A6FA0]/30 text-white placeholder:text-white/50 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#8A6FA0]/50 focus:border-[#8A6FA0]/50 transition-all shadow-lg text-sm sm:text-base"
                />
                <svg
                  className="absolute left-3 sm:left-4 top-2.5 sm:top-3.5 w-4 h-4 sm:w-5 sm:h-5 text-white/70"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                  />
                </svg>
              </div>
            </div>

            {/* Actions and Results - Hide when scrolled on large screens */}
            {!isScrolled && (
              <div className="flex items-center gap-3 sm:gap-4 flex-shrink-0">
                {/* Compare Button - Shows when at least 2 organizations are selected */}
                {selectedForCompare.size >= 2 && (
                  <button
                    onClick={handleCompare}
                    className="relative px-3 sm:px-4 py-2.5 sm:py-3 bg-gradient-to-r from-[#533F67] to-[#8A6FA0] hover:from-[#8A6FA0] hover:to-[#533F67] text-white rounded-xl font-medium transition-all flex items-center justify-center shadow-lg hover:shadow-xl"
                    title={`Compare ${selectedForCompare.size} organizations`}
                  >
                    <GitCompare className="w-5 h-5 sm:w-6 sm:h-6 mr-2" />
                    <span className="hidden sm:inline">Compare</span>
                    <span className="ml-2 bg-white/20 text-white text-xs font-bold rounded-full w-5 h-5 flex items-center justify-center">
                      {selectedForCompare.size}
                    </span>
                  </button>
                )}

                {/* Results Count */}
                {loading && initialLoad ? (
                  <div className="px-4 sm:px-5 py-2.5 sm:py-3 bg-[#533F67]/50 border border-[#8A6FA0]/30 rounded-xl text-white/70 text-xs sm:text-sm font-medium whitespace-nowrap flex-shrink-0">
                    Loading...
                  </div>
                ) : (
                  <div
                    className={`px-4 sm:px-5 py-2.5 sm:py-3 bg-[#533F67]/50 border border-[#8A6FA0]/30 rounded-xl text-white text-xs sm:text-sm font-semibold whitespace-nowrap shadow-lg transition-opacity flex-shrink-0 ${
                      loading && !initialLoad ? "opacity-50" : ""
                    }`}
                  >
                    {loading && !initialLoad ? (
                      <div className="flex items-center gap-2">
                        <div className="w-3 h-3 border-2 border-white/50 border-t-white rounded-full animate-spin flex-shrink-0"></div>
                        <span>
                          {totalResults} result{totalResults !== 1 ? "s" : ""}
                        </span>
                      </div>
                    ) : (
                      `${totalResults} result${totalResults !== 1 ? "s" : ""}`
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Main Layout */}
      <div className="w-full max-w-[95%] mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex flex-col lg:flex-row gap-6 lg:gap-8 items-start relative">
          {/* Left Sidebar - Filters */}
          <div className="hidden lg:block lg:w-72 xl:w-80 flex-shrink-0 lg:sticky lg:top-20 lg:self-start lg:max-h-[calc(100vh-5rem)] overflow-y-auto pr-2 scrollbar-hide">
            <div className="space-y-6">
              <FilterSidebar
                filterOptions={filterOptions}
                selectedPrograms={selectedPrograms}
                selectedYears={selectedYears}
                selectedCategories={selectedCategories}
                selectedTechnologies={selectedTechnologies}
                selectedTopics={selectedTopics}
                selectedContributionTypes={selectedContributionTypes}
                selectedDifficulties={selectedDifficulties}
                selectedEligibility={selectedEligibility}
                selectedCommunicationChannels={selectedCommunicationChannels}
                minScore={minScore}
                isProgramFromURL={isProgramFromURL}
                totalResults={totalResults}
                {...handlers}
              />
              <CompareOrganizations
                organizations={organizations}
                selectedForCompare={selectedForCompare}
                onRemove={(orgId) => handleCompareToggle(orgId, false)}
                onCompare={handleCompare}
              />
            </div>
          </div>

          {/* Main Content */}
          <div className="flex-1 min-w-0 w-full lg:w-auto">
            {/* Error Message */}
            {error && (
              <div className="mb-6 p-4 bg-red-900/20 backdrop-blur-md border border-red-500/30 rounded-xl text-red-200">
                <div className="flex items-center gap-2">
                  <svg
                    className="w-5 h-5"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                    />
                  </svg>
                  <span className="font-medium">{error}</span>
                </div>
              </div>
            )}

            {/* Organization Grid */}
            {loading && initialLoad ? (
              <div className="text-center py-20">
                <div className="inline-flex flex-col items-center gap-4">
                  <div className="relative">
                    <div className="w-12 h-12 border-3 border-white/20 rounded-full"></div>
                    <div className="absolute top-0 left-0 w-12 h-12 border-3 border-[#8A6FA0] border-t-transparent rounded-full animate-spin"></div>
                  </div>
                  <p className="text-white/70 font-medium">
                    Loading organizations...
                  </p>
                </div>
              </div>
            ) : loading && organizations.length === 0 ? (
              <div className="text-center py-20">
                <div className="inline-flex flex-col items-center gap-4">
                  <div className="relative">
                    <div className="w-12 h-12 border-3 border-white/20 rounded-full"></div>
                    <div className="absolute top-0 left-0 w-12 h-12 border-3 border-[#8A6FA0] border-t-transparent rounded-full animate-spin"></div>
                  </div>
                  <p className="text-white/70 font-medium">
                    Loading{" "}
                    {selectedPrograms.length > 0
                      ? selectedPrograms[0]
                      : "selected"}{" "}
                    organizations...
                  </p>
                </div>
              </div>
            ) : (
              <OrganizationGrid
                organizations={organizations}
                onCompareToggle={handleCompareToggle}
                selectedForCompare={selectedForCompare}
                sidebarCollapsed={false}
                showWishlist={false}
              />
            )}
          </div>
        </div>
      </div>
    </>
  )
}

export default function OrganizationsPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-background flex items-center justify-center">
          <div className="text-center">
            <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-orange-600"></div>
            <p className="mt-4 text-muted-foreground">Loading...</p>
          </div>
        </div>
      }
    >
      <OrganizationsPageContent />
    </Suspense>
  )
}
