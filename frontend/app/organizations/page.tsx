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
import dynamic from "next/dynamic"
import Image from "next/image"
import { Scale } from "lucide-react"
import { toast } from "sonner"
import { fetchOrganizations, Organization } from "@/lib/api"
import {
  getCachedOrganizations,
  saveOrganizationsCache,
  loadOrganizationsCache,
  loadFilterOptionsCache,
} from "@/lib/organizationsPrefetch"

// Lazy load heavy components for better initial performance
const FilterSidebar = dynamic(() => import("@/components/FilterSidebar"), {
  loading: () => <div className="w-64 min-h-screen" />,
})

const OrganizationGrid = dynamic(
  () => import("@/components/OrganizationGrid"),
  {
    loading: () => <div className="min-h-[400px]" />,
  }
)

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

const organizationsCache = new Map<
  string,
  {
    organizations: Organization[]
    totalResults: number
    filterOptions: FilterOptionsType | undefined
    timestamp: number
  }
>()

const CACHE_DURATION = 5 * 60 * 1000 // 5 minutes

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
    if (programParam) {
      // Only take the first program (or first from comma-separated list)
      const program = programParam.split(",")[0]
      if (["GSoC", "LFX", "SoB", "ESoC"].includes(program)) {
        return [program as ProgramName]
      }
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
  const debouncedSearchTerm = useDebounce(searchTerm, 300) // Increased debounce for better performance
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
    [organizations, selectedForCompare]
  )

  const handleCompare = useCallback(() => {
    if (selectedForCompare.size >= 2) {
      const slugs = Array.from(selectedForCompare)
        .map((id) => organizations.find((org) => org._id === id)?.slug)
        .filter(Boolean)
      window.location.href = `/compare?orgs=${slugs.join(",")}`
    }
  }, [selectedForCompare, organizations])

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

  // Initialize selectedPrograms from URL params only on initial mount
  // Don't override user selections when they click program buttons
  const hasInitializedFromURL = useRef(false)
  useEffect(() => {
    if (!hasInitializedFromURL.current) {
      const programParam = searchParams.get("program")
      if (programParam) {
        // Only take the first program (or first from comma-separated list)
        const program = programParam.split(",")[0]
        if (["GSoC", "LFX", "SoB", "ESoC"].includes(program)) {
          setSelectedPrograms([program as ProgramName])
          // Save program to localStorage when selected from URL
          if (typeof window !== "undefined") {
            localStorage.setItem("lastOpenedProgram", program)
          }
        }
      }
      hasInitializedFromURL.current = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []) // Only run on mount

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

  const [, setShowProgramModal] = useState(shouldShowModal)

  // Load cache on mount for instant loading
  useEffect(() => {
    loadOrganizationsCache()
    loadFilterOptionsCache()
  }, [])

  // Handle redirect to last opened program (only on initial load, optional)
  useEffect(() => {
    const showModalParam = searchParams.get("showModal")
    const programParam = searchParams.get("program")

    // If showModal=true is explicitly set, show modal
    if (showModalParam === "true") {
      setShowProgramModal(true)
      return
    }

    // If program is already in URL, don't redirect or show modal
    if (programParam && ["GSoC", "LFX", "SoB", "ESoC"].includes(programParam)) {
      setShowProgramModal(false)
      return
    }

    // Only auto-select last program on initial load if no program is in URL
    // This is optional - users can now select programs directly via the selector
    if (!hasRedirectedRef.current && selectedPrograms.length === 0) {
      // Check localStorage for last opened program
      if (typeof window !== "undefined") {
        const lastProgram = localStorage.getItem("lastOpenedProgram")
        if (
          lastProgram &&
          ["GSoC", "LFX", "SoB", "ESoC"].includes(lastProgram)
        ) {
          // Auto-select the last program (but don't redirect, let user see selector)
          hasRedirectedRef.current = true
          setSelectedPrograms([lastProgram as ProgramName])
          router.replace(`/organizations?program=${lastProgram}`)
          return
        }
      }
      hasRedirectedRef.current = true
    }
  }, [searchParams, router, selectedPrograms.length])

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
      return
    }

    // Check cache first for instant results - show immediately even if stale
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
      // Show cached data immediately for instant UI update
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

      // Check cache age - refresh in background if stale, but don't block UI
      const cacheAge = Date.now() - cachedData.timestamp
      if (cacheAge > 5 * 60 * 1000) {
        // Cache is older than 5 minutes, refresh in background
        // Continue to fetch fresh data below, but don't show loading
        isFetchingRef.current = true
      } else {
        // Cache is fresh, don't fetch
        return
      }
    }

    // Check if program changed - if so, clear organizations immediately
    const programChanged =
      JSON.stringify(previousProgramsRef.current) !==
      JSON.stringify(selectedPrograms)
    const isProgramChange = programChanged && !initialLoad
    if (isProgramChange) {
      setOrganizations([])
      setTotalResults(0)
    }
    previousProgramsRef.current = [...selectedPrograms]

    // Prevent concurrent requests (unless we're refreshing stale cache)
    if (isFetchingRef.current && !cachedData) {
      return
    }

    // Cancel previous request if any
    if (abortControllerRef.current) {
      abortControllerRef.current.abort()
    }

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

    // Only use cache if it's available and we're not switching programs
    if (hasOnlyProgramFilter && !isProgramChange) {
      const cached = organizationsCache.get(cacheKey)
      if (cached && Date.now() - cached.timestamp < CACHE_DURATION) {
        // Use cached data immediately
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
        // Still fetch in background to update cache
        isFetchingRef.current = true
        fetchOrganizations({
          program: selectedPrograms,
          page: 1,
          limit: 500, // Reduced for faster background refresh
        })
          .then((response) => {
            organizationsCache.set(cacheKey, {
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
                communication_channels:
                  response.filters.communication_channels || [],
              })
            }
            isFetchingRef.current = false
          })
          .catch(() => {
            isFetchingRef.current = false
          })
        return
      }
    }

    // Only show loading if we don't have cached data
    if (!cachedData) {
      isFetchingRef.current = true
      setLoading(true)
    } else {
      // We have cached data, fetch in background without showing loading
      isFetchingRef.current = true
    }
    setError(null)

    try {
      const searchQuery = debouncedSearchTerm.trim() || undefined

      // Create abort controller for this request
      const controller = new AbortController()
      abortControllerRef.current = controller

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
        limit: 500, // Reduced from 1000 for faster initial load
        signal: controller.signal,
      })

      // Check if request was aborted before updating state
      if (controller.signal.aborted) {
        return
      }

      // Check if request was aborted before updating state
      if (controller.signal.aborted) {
        return
      }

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
        organizationsCache.set(cacheKey, {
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
        })
      }
    } catch (err: unknown) {
      // Don't set error if request was aborted or if we have cached data
      if (err instanceof Error && err.name === "AbortError") {
        return
      }

      // Only show error if we don't have cached data to fall back to
      if (!cachedData) {
        const errorMessage =
          err instanceof Error ? err.message : "Failed to load organizations"
        setError(errorMessage)
        if (process.env.NODE_ENV === "development") {
          console.error("Failed to load organizations:", err)
        }
      }
    } finally {
      setLoading(false)
      isFetchingRef.current = false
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
    // Capture the ref value at the time the effect runs
    const currentController = abortControllerRef.current
    return () => {
      if (currentController) {
        currentController.abort()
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

  return (
    <>
      {/* Hero Section */}
      <div className="relative border-b border-border dark:border-[#8A6FA0]/30">
        <div className="relative w-full max-w-[95%] mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
          {/* Title and Description */}
          <div className="mb-4 sm:mb-6">
            {selectedPrograms.length > 0 ? (
              <>
                <h1
                  className={`text-2xl sm:text-3xl md:text-4xl font-bold mb-2 transition-opacity ${
                    loading && !initialLoad ? "opacity-70" : ""
                  }`}
                >
                  <span className="bg-gradient-to-r from-foreground via-[#8A6FA0] to-foreground dark:from-white dark:via-[#B899D6] dark:to-white bg-clip-text text-transparent">
                    {selectedPrograms[0]} Organizations
                    {loading && !initialLoad && (
                      <span className="ml-2 sm:ml-3 inline-block">
                        <div className="w-4 h-4 sm:w-5 sm:h-5 border-2 border-accent/50 dark:border-[#B899D6]/50 border-t-accent dark:border-t-[#B899D6] rounded-full animate-spin"></div>
                      </span>
                    )}
                  </span>
                </h1>
                <p
                  className={`text-sm sm:text-base text-muted-foreground dark:text-white/70 transition-opacity ${
                    loading && !initialLoad ? "opacity-60" : ""
                  }`}
                >
                  Discover and explore organizations participating in{" "}
                  {selectedPrograms[0]}
                </p>
              </>
            ) : (
              <>
                <h1 className="text-2xl sm:text-3xl md:text-4xl font-bold mb-2">
                  <span className="bg-gradient-to-r from-foreground via-[#8A6FA0] to-foreground dark:from-white dark:via-[#B899D6] dark:to-white bg-clip-text text-transparent">
                    Explore Organizations
                  </span>
                </h1>
                <p className="text-sm sm:text-base text-muted-foreground dark:text-white/70">
                  Find the perfect open source organization for your mentorship
                  journey
                </p>
              </>
            )}
          </div>

          {/* Program Selector - Always Visible */}
          <div className="mb-4 sm:mb-6">
            <div className="flex flex-wrap items-center gap-2 sm:gap-3">
              <span className="text-xs sm:text-sm font-medium text-foreground/80 dark:text-white/70">
                Filter by program:
              </span>
              {[
                {
                  name: "GSoC" as ProgramName,
                  logo: "https://upload.wikimedia.org/wikipedia/commons/thumb/7/7c/Google_Summer_of_Code_sun_logo_2022.svg/1200px-Google_Summer_of_Code_sun_logo_2022.svg.png",
                },
                {
                  name: "LFX" as ProgramName,
                  logo: "https://upload.wikimedia.org/wikipedia/commons/thumb/f/fd/Linux_Foundation_logo_2013.svg/1200px-Linux_Foundation_logo_2013.svg.png",
                },
                {
                  name: "SoB" as ProgramName,
                  logo: "https://assets.softr-files.com/applications/5abf9a13-d06f-44d6-b50c-187328a34a81/assets/c44fe3ae-957b-45e6-b30f-37986cc291f3.png",
                },
                {
                  name: "ESoC" as ProgramName,
                  logo: "https://www.esoc.dev/logo.png",
                },
              ].map(({ name: program, logo }) => {
                const isSelected = selectedPrograms.includes(program)
                const getProgramColor = (prog: ProgramName) => {
                  switch (prog) {
                    case "GSoC":
                      return {
                        bg: "bg-yellow-500/20 dark:bg-yellow-500/20 hover:bg-yellow-500/30 dark:hover:bg-yellow-500/30",
                        border: isSelected
                          ? "border-yellow-500 dark:border-yellow-400 border-2"
                          : "border-yellow-500/50 dark:border-yellow-400/50",
                        text: "text-yellow-700 dark:text-yellow-300",
                      }
                    case "LFX":
                      return {
                        bg: "bg-blue-600/20 dark:bg-blue-600/20 hover:bg-blue-600/30 dark:hover:bg-blue-600/30",
                        border: isSelected
                          ? "border-blue-600 dark:border-blue-500 border-2"
                          : "border-blue-600/50 dark:border-blue-500/50",
                        text: "text-blue-700 dark:text-blue-300",
                      }
                    case "SoB":
                      return {
                        bg: "bg-orange-600/20 dark:bg-orange-600/20 hover:bg-orange-600/30 dark:hover:bg-orange-600/30",
                        border: isSelected
                          ? "border-orange-600 dark:border-orange-500 border-2"
                          : "border-orange-600/50 dark:border-orange-500/50",
                        text: "text-orange-700 dark:text-orange-300",
                      }
                    case "ESoC":
                      return {
                        bg: "bg-blue-800/20 dark:bg-blue-800/20 hover:bg-blue-800/30 dark:hover:bg-blue-800/30",
                        border: isSelected
                          ? "border-blue-800 dark:border-blue-700 border-2"
                          : "border-blue-800/50 dark:border-blue-700/50",
                        text: "text-blue-900 dark:text-blue-300",
                      }
                  }
                }
                const colors = getProgramColor(program)
                return (
                  <button
                    key={program}
                    onClick={() => {
                      // Only allow one program at a time
                      // If clicking the same program, deselect it. Otherwise, select only this program
                      const newPrograms = isSelected
                        ? [] // Deselect if already selected
                        : [program] // Select only this program (deselect others)

                      // Update state immediately
                      setSelectedPrograms(newPrograms)

                      // Update URL without triggering navigation (prevents state reset)
                      if (typeof window !== "undefined") {
                        const url = new URL(window.location.href)
                        if (newPrograms.length === 0) {
                          url.searchParams.delete("program")
                        } else {
                          url.searchParams.set("program", newPrograms[0])
                        }
                        window.history.replaceState({}, "", url.toString())
                      }

                      // Save to localStorage
                      if (
                        typeof window !== "undefined" &&
                        newPrograms.length > 0
                      ) {
                        localStorage.setItem(
                          "lastOpenedProgram",
                          newPrograms[0]
                        )
                      }
                    }}
                    className={`px-2.5 sm:px-3 py-2 sm:py-2.5 rounded-lg font-medium text-xs sm:text-sm transition-all flex items-center justify-center ${
                      isSelected
                        ? `${colors.bg} ${colors.text} ${colors.border} shadow-lg`
                        : `${colors.bg} ${colors.text} ${colors.border}`
                    }`}
                    title={program}
                  >
                    <Image
                      src={logo}
                      alt={program}
                      width={24}
                      height={24}
                      className={`w-5 h-5 sm:w-6 sm:h-6 object-contain ${
                        program === "LFX" ? "brightness-0 invert" : ""
                      }`}
                      unoptimized
                    />
                  </button>
                )
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Main Layout */}
      <div className="w-full max-w-[95%] mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-6 md:py-8">
        {/* Search Bar Section - Above filters */}
        <div className="mb-4 sm:mb-6">
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 sm:gap-4">
            {/* Search Bar */}
            <div className="flex-1 w-full">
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
                  className="w-full px-4 sm:px-5 py-2.5 sm:py-3 pl-10 sm:pl-12 bg-card/50 dark:bg-[#271E37]/40 backdrop-blur-md border border-border dark:border-[#8A6FA0]/30 text-foreground dark:text-white placeholder:text-muted-foreground dark:placeholder:text-white/50 rounded-lg sm:rounded-xl focus:outline-none focus:ring-2 focus:ring-[#8A6FA0]/50 focus:border-[#8A6FA0]/50 transition-all shadow-lg text-sm sm:text-base"
                />
                <svg
                  className="absolute left-3 sm:left-4 top-2.5 sm:top-3.5 w-4 h-4 sm:w-5 sm:h-5 text-muted-foreground dark:text-white/70"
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

            {/* Compare Button - Shows when at least 2 organizations are selected */}
            {selectedForCompare.size >= 2 && (
              <button
                onClick={handleCompare}
                className="px-3 sm:px-4 py-2.5 sm:py-3 bg-teal-600 hover:bg-teal-700 text-white rounded-lg sm:rounded-xl font-medium transition-all flex items-center justify-center gap-2 shadow-lg hover:shadow-xl whitespace-nowrap text-sm sm:text-base"
                title={`Compare ${selectedForCompare.size} organizations`}
              >
                <Scale className="w-4 h-4 sm:w-5 sm:h-5" />
                <span className="hidden sm:inline">Compare</span>
                <span className="sm:hidden">Compare</span>
                <span className="ml-1">({selectedForCompare.size})</span>
              </button>
            )}

            {/* Results Count */}
            {loading && initialLoad ? (
              <div className="px-4 sm:px-5 py-2.5 sm:py-3 bg-muted/50 dark:bg-[#533F67]/50 border border-border dark:border-[#8A6FA0]/30 rounded-lg sm:rounded-xl text-muted-foreground dark:text-white/70 text-xs sm:text-sm font-medium whitespace-nowrap">
                Loading...
              </div>
            ) : (
              <div
                className={`px-4 sm:px-5 py-2.5 sm:py-3 bg-muted/50 dark:bg-[#533F67]/50 border border-border dark:border-[#8A6FA0]/30 rounded-lg sm:rounded-xl text-foreground dark:text-white text-xs sm:text-sm font-semibold whitespace-nowrap shadow-lg transition-opacity ${
                  loading && !initialLoad ? "opacity-50" : ""
                }`}
              >
                {loading && !initialLoad ? (
                  <div className="flex items-center gap-2">
                    <div className="w-3 h-3 border-2 border-white/50 border-t-white rounded-full animate-spin"></div>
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

        <div className="flex flex-col lg:flex-row gap-8 items-start relative">
          {/* Left Sidebar - Filters */}
          <div className="hidden lg:block lg:w-80 flex-shrink-0 lg:sticky lg:top-20 lg:self-start">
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

          {/* Mobile Filter Button */}
          <div className="lg:hidden mb-4">
            <button className="w-full px-4 py-2.5 sm:py-3 bg-card/50 dark:bg-[#271E37]/40 backdrop-blur-md border border-border dark:border-[#8A6FA0]/30 rounded-lg sm:rounded-xl font-medium text-sm sm:text-base text-foreground dark:text-white hover:bg-muted dark:hover:bg-[#271E37]/60 transition-colors shadow-lg">
              <span className="flex items-center justify-center gap-2">
                <svg
                  className="w-4 h-4 sm:w-5 sm:h-5"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z"
                  />
                </svg>
                Filters
              </span>
            </button>
          </div>

          {/* Main Content */}
          <div className="flex-1 min-w-0">
            {/* Error Message */}
            {error && (
              <div className="mb-4 sm:mb-6 p-3 sm:p-4 bg-red-900/20 backdrop-blur-md border border-red-500/30 rounded-lg sm:rounded-xl text-red-200">
                <div className="flex items-center gap-2">
                  <svg
                    className="w-4 h-4 sm:w-5 sm:h-5 flex-shrink-0"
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
                  <span className="font-medium text-sm sm:text-base break-words">
                    {error}
                  </span>
                </div>
              </div>
            )}

            {/* Organization Grid */}
            {loading && initialLoad && organizations.length === 0 ? (
              // Skeleton loader for initial load
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
                {[...Array(6)].map((_, i) => (
                  <div
                    key={i}
                    className="bg-card/50 dark:bg-[#271E37]/40 backdrop-blur-md rounded-xl border border-border dark:border-[#8A6FA0]/30 p-4 animate-pulse"
                  >
                    <div className="flex items-start gap-3 mb-3">
                      <div className="w-14 h-14 bg-muted/50 dark:bg-[#533F67]/40 rounded-lg"></div>
                      <div className="flex-1 space-y-2">
                        <div className="h-4 bg-muted/50 dark:bg-[#533F67]/40 rounded w-3/4"></div>
                        <div className="h-3 bg-muted/50 dark:bg-[#533F67]/40 rounded w-1/2"></div>
                      </div>
                    </div>
                    <div className="space-y-2">
                      <div className="h-3 bg-muted/50 dark:bg-[#533F67]/40 rounded"></div>
                      <div className="h-3 bg-muted/50 dark:bg-[#533F67]/40 rounded w-5/6"></div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <OrganizationGrid
                organizations={organizations}
                onCompareToggle={handleCompareToggle}
                selectedForCompare={selectedForCompare}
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
