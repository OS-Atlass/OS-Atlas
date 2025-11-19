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
import { fetchOrganizations, Organization } from "@/lib/api"
import FilterSidebar from "@/components/FilterSidebar"
import MobileFilterDrawer from "@/components/MobileFilterDrawer"
import ActiveFilterChips from "@/components/ActiveFilterChips"
import OrganizationGrid from "@/components/OrganizationGrid"
import ProgramSelectionModal from "@/components/ProgramSelectionModal"
import { useSidebar } from "@/components/ui/sidebar"

type ProgramName = "GSoC" | "LFX" | "SoB" | "ESoC"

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

const CACHE_DURATION = 5 * 60 * 1000 // 5 minutes
const LOCALSTORAGE_CACHE_KEY = "organizations_cache_v2"
const LOCALSTORAGE_CACHE_DURATION = 30 * 60 * 1000 // 30 minutes for localStorage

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
  }
}

// Save cache to localStorage
const saveCacheToStorage = (): void => {
  if (typeof window === "undefined") return
  
  try {
    const cacheObj: Record<string, CacheEntry> = {}
    organizationsCache.forEach((value, key) => {
      cacheObj[key] = value
    })
    localStorage.setItem(LOCALSTORAGE_CACHE_KEY, JSON.stringify(cacheObj))
  } catch (error) {
    console.error("Failed to save cache to localStorage:", error)
  }
}

// Initialize cache from localStorage
if (typeof window !== "undefined") {
  loadCacheFromStorage()
}

// LocalStorage key for saving filters
const FILTERS_STORAGE_KEY = "organizationFilters"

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
  const { state: sidebarState } = useSidebar()
  const isFetchingRef = useRef(false)
  const abortControllerRef = useRef<AbortController | null>(null)
  const hasRedirectedRef = useRef(false)
  const filtersRestoredRef = useRef(false)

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

  // Initialize selectedPrograms from URL params
  const getInitialPrograms = useCallback((): ProgramName[] => {
    const programParam = searchParams.get("program")
    if (programParam && ["GSoC", "LFX", "SoB", "ESoC"].includes(programParam)) {
      return [programParam as ProgramName]
    }
    return []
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

  // Compare feature states
  const [selectedForCompare, setSelectedForCompare] = useState<Set<string>>(
    new Set()
  )

  const handleCompareToggle = useCallback((orgId: string, checked: boolean) => {
    setSelectedForCompare((prev) => {
      const newSet = new Set(prev)
      if (checked && newSet.size < 5) {
        newSet.add(orgId)
      } else if (!checked) {
        newSet.delete(orgId)
      }
      return newSet
    })
  }, [])

  const handleCompare = useCallback(() => {
    if (selectedForCompare.size >= 2) {
      const slugs = Array.from(selectedForCompare)
        .map((id) => organizations.find((org) => org._id === id)?.slug)
        .filter(Boolean)
      router.push(`/dashboard/compare?orgs=${slugs.join(",")}`)
    }
  }, [selectedForCompare, organizations, router])

  // Restore selected organizations from URL param when coming back from compare page
  useEffect(() => {
    const compareParam = searchParams.get("compare")
    if (compareParam && organizations.length > 0) {
      const slugs = compareParam.split(",").filter(Boolean)
      // Convert slugs to IDs
      const ids = slugs
        .map((slug) => organizations.find((org) => org.slug === slug)?._id)
        .filter(Boolean) as string[]

      if (ids.length > 0) {
        setSelectedForCompare(new Set(ids))
        // Remove the compare param from URL without reloading
        const newUrl = new URL(window.location.href)
        newUrl.searchParams.delete("compare")
        window.history.replaceState({}, "", newUrl.toString())
      }
    }
  }, [searchParams, organizations])

  // Initialize selectedPrograms when URL params change
  useEffect(() => {
    const programs = getInitialPrograms()
    setSelectedPrograms(programs)

    // Save program to localStorage when selected from URL
    if (programs.length > 0 && typeof window !== "undefined") {
      localStorage.setItem("lastOpenedProgram", programs[0])
    }
  }, [getInitialPrograms])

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

  const [showProgramModal, setShowProgramModal] = useState(shouldShowModal)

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

    // Track program changes (but don't clear data - we'll show cached data instantly)
    const programChanged =
      JSON.stringify(previousProgramsRef.current) !==
      JSON.stringify(selectedPrograms)
    const isProgramChange = programChanged && !initialLoad
    previousProgramsRef.current = [...selectedPrograms]

    // Prevent concurrent requests
    if (isFetchingRef.current) {
      console.log("Request already in progress, skipping...")
      // Note: Don't reset isFetchingRef here - let the in-progress request handle it
      return
    }

    // Cancel previous request if any
    if (abortControllerRef.current) {
      abortControllerRef.current.abort()
    }

    // Create new AbortController for this request
    const abortController = new AbortController()
    abortControllerRef.current = abortController

    // Create cache key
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

    // Check cache first (only if no search term and no additional filters)
    const hasOnlyProgramFilter =
      selectedPrograms.length === 1 &&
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

    // ALWAYS check cache first - even when switching programs (for zero loading time)
    if (hasOnlyProgramFilter) {
      const cached = organizationsCache.get(cacheKey)
      const cacheAge = cached ? Date.now() - cached.timestamp : Infinity
      const isCacheValid = cached && cacheAge < CACHE_DURATION
      
      // If cache exists (even if slightly stale), show it immediately for zero loading time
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
        
        // Only fetch in background if cache is stale or doesn't exist
        if (!isCacheValid) {
          // Fetch in background to update cache (silently, no loading state)
          isFetchingRef.current = true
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
              saveCacheToStorage() // Persist to localStorage
              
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
              // Ignore cancellation errors (user switching programs)
              if (error instanceof Error && error.message === "Request was cancelled") {
                console.log("Request cancelled (program switch)")
                return
              }
              // Only log error, don't show to user (background refresh failed)
              console.error("Error fetching organizations in background:", error)
              isFetchingRef.current = false
              abortControllerRef.current = null
            })
        }
        return // Exit early - data already shown from cache
      }
    }

    isFetchingRef.current = true
    setLoading(true)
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
    selectedCategories,
    selectedTechnologies,
    selectedTopics,
    selectedContributionTypes,
    selectedDifficulties,
    selectedEligibility,
    selectedCommunicationChannels,
    minScore,
    initialLoad,
  ])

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

  const handleProgramToggle = useCallback((program: ProgramName) => {
    setSelectedPrograms((prev) =>
      prev.includes(program)
        ? prev.filter((p) => p !== program)
        : [...prev, program]
    )
  }, [])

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

  return (
    <>
      {/* Program Selection Modal */}
      <ProgramSelectionModal
        isOpen={showProgramModal}
        onClose={() => setShowProgramModal(false)}
      />

      {/* Hero Section */}
      <div className="relative border-b border-[#8A6FA0]/30">
        <div className="relative w-full max-w-[95%] mx-auto px-4 sm:px-6 lg:px-8 py-8">
          {/* Title and Description */}
          <div className="mb-6">
            {isProgramFromURL && selectedPrograms.length > 0 ? (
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

          {/* Search Bar Section - Moved to Hero */}
          <div className="mb-4">
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 sm:gap-4">
              {/* Search Bar */}
              <div className="flex-1 w-full min-w-0">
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
            </div>
          </div>

          {/* Compare Button - Shows when organizations are selected */}
          {selectedForCompare.size > 0 && (
            <div className="mb-6">
              {/* Program Selector Toggle */}
              <div className="flex flex-wrap items-center gap-3">
                <span className="text-sm font-medium text-white/70">
                  Filter by program:
                </span>
                {(["GSoC", "LFX", "SoB", "ESoC"] as ProgramName[]).map(
                  (program) => {
                    const isSelected = selectedPrograms.includes(program)
                    const getProgramColor = (prog: ProgramName) => {
                      switch (prog) {
                        case "GSoC":
                          return {
                            bg: isSelected
                              ? "bg-blue-600 hover:bg-blue-700"
                              : "bg-blue-600/20 hover:bg-blue-600/30 border-blue-500/50",
                            text: isSelected ? "text-white" : "text-blue-300",
                          }
                        case "LFX":
                          return {
                            bg: isSelected
                              ? "bg-purple-600 hover:bg-purple-700"
                              : "bg-purple-600/20 hover:bg-purple-600/30 border-purple-500/50",
                            text: isSelected ? "text-white" : "text-purple-300",
                          }
                        case "SoB":
                          return {
                            bg: isSelected
                              ? "bg-orange-600 hover:bg-orange-700"
                              : "bg-orange-600/20 hover:bg-orange-600/30 border-orange-500/50",
                            text: isSelected ? "text-white" : "text-orange-300",
                          }
                        case "ESoC":
                          return {
                            bg: isSelected
                              ? "bg-green-600 hover:bg-green-700"
                              : "bg-green-600/20 hover:bg-green-600/30 border-green-500/50",
                            text: isSelected ? "text-white" : "text-green-300",
                          }
                      }
                    }
                    const colors = getProgramColor(program)
                    return (
                      <button
                        key={program}
                        onClick={() => {
                          // Navigate directly to the program URL like navbar buttons
                          router.push(
                            `/dashboard/organizations?program=${program}`
                          )
                        }}
                        className={`px-4 py-2 rounded-lg font-medium text-sm transition-all border ${
                          isSelected
                            ? `${colors.bg} ${colors.text} border-transparent shadow-lg`
                            : `${colors.bg} ${colors.text} border`
                        }`}
                      >
                        {program}
                      </button>
                    )
                  }
                )}
                {selectedPrograms.length > 0 && (
                  <button
                    onClick={handleCompare}
                    disabled={selectedForCompare.size < 2}
                    className="relative px-3 sm:px-4 py-2.5 sm:py-3 bg-gradient-to-r from-[#533F67] to-[#8A6FA0] hover:from-[#8A6FA0] hover:to-[#533F67] disabled:from-gray-600 disabled:to-gray-700 disabled:cursor-not-allowed text-white rounded-xl font-medium transition-all flex items-center justify-center shadow-lg hover:shadow-xl disabled:hover:shadow-lg"
                    title={
                      selectedForCompare.size < 2
                        ? "Select at least 2 organizations"
                        : `Compare ${selectedForCompare.size} organizations`
                    }
                  >
                    <GitCompare className="w-5 h-5 sm:w-6 sm:h-6" />
                    {selectedForCompare.size > 0 && (
                      <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs font-bold rounded-full w-5 h-5 flex items-center justify-center">
                        {selectedForCompare.size}
                      </span>
                    )}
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
            </div>
          )}

          {/* Active Filter Chips - Moved to Hero */}
          <div className="mb-4">
            <ActiveFilterChips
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
              {...handlers}
            />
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
            />
          </div>
        </div>
      </div>

      {/* Main Layout */}
      <div className="w-full max-w-[95%] mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex flex-col lg:flex-row gap-6 lg:gap-8 items-start relative">
          {/* Left Sidebar - Filters */}
          <div className="hidden lg:block lg:w-72 xl:w-80 flex-shrink-0 lg:sticky lg:top-20 lg:self-start lg:max-h-[calc(100vh-5rem)]">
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
              {...handlers}
            />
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
                sidebarCollapsed={sidebarState === "collapsed"}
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
