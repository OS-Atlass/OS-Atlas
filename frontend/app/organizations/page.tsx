"use client"

import {
  useState,
  useEffect,
  useCallback,
  useMemo,
  useRef,
  Suspense,
} from "react"
import { useSearchParams } from "next/navigation"
import Link from "next/link"
import { Home, ChevronRight } from "lucide-react"
import { fetchOrganizations, Organization } from "@/lib/api"
import FilterSidebar from "@/components/FilterSidebar"
import OrganizationGrid from "@/components/OrganizationGrid"
import Header from "@/components/Header"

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

function OrganizationsPageContent() {
  const searchParams = useSearchParams()
  const isFetchingRef = useRef(false)
  const abortControllerRef = useRef<AbortController | null>(null)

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

  // Filter states
  const [searchTerm, setSearchTerm] = useState("")
  const debouncedSearchTerm = useDebounce(searchTerm, 150)

  // Initialize selectedPrograms from URL params
  const getInitialPrograms = useCallback((): ProgramName[] => {
    const programParam = searchParams.get("program")
    if (programParam && ["GSoC", "LFX", "SoB", "ESoC"].includes(programParam)) {
      return [programParam as ProgramName]
    }
    return []
  }, [searchParams])

  const [selectedPrograms, setSelectedPrograms] = useState<ProgramName[]>([])
  const [selectedYears, setSelectedYears] = useState<number[]>([])
  const [selectedCategories, setSelectedCategories] = useState<string[]>([])
  const [selectedTechnologies, setSelectedTechnologies] = useState<string[]>([])
  const [selectedTopics, setSelectedTopics] = useState<string[]>([])

  // Advanced filter states
  const [selectedContributionTypes, setSelectedContributionTypes] = useState<
    string[]
  >([])
  const [selectedDifficulties, setSelectedDifficulties] = useState<string[]>([])
  const [selectedEligibility, setSelectedEligibility] = useState<string[]>([])
  const [selectedCommunicationChannels, setSelectedCommunicationChannels] =
    useState<string[]>([])
  const [minScore, setMinScore] = useState<number | null>(null)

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

  // Initialize selectedPrograms when URL params change
  useEffect(() => {
    const programs = getInitialPrograms()
    setSelectedPrograms(programs)
  }, [getInitialPrograms])

  // Fetch organizations when filters change
  const loadOrganizations = useCallback(async () => {
    // Prevent concurrent requests
    if (isFetchingRef.current) {
      console.log("Request already in progress, skipping...")
      return
    }

    // Cancel previous request if any
    if (abortControllerRef.current) {
      abortControllerRef.current.abort()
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
      })

      setOrganizations(response.organizations)
      setTotalResults(response.pagination.total)
      if (response.filters) {
        setFilterOptions(response.filters)
      }
      setInitialLoad(false)
    } catch (err: unknown) {
      // Don't set error if request was aborted
      if (err instanceof Error && err.name === "AbortError") {
        console.log("Request was aborted")
        return
      }

      const errorMessage =
        err instanceof Error ? err.message : "Failed to load organizations"
      setError(errorMessage)
      console.error("Failed to load organizations:", err)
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
  }, [])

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
    <div className="min-h-screen bg-background">
      {/* Header */}
      <Header />

      {/* Top Banner */}
      <div className="bg-blue-50 dark:bg-blue-900/20 border-b border-blue-200 dark:border-blue-800 py-2 px-4">
        <div className="max-w-7xl mx-auto">
          <p className="text-sm text-blue-800 dark:text-blue-200 text-center">
            🎓 Explore mentorship programs: GSoC, LFX Mentorship, Summer of
            Bitcoin, and ESoC
          </p>
        </div>
      </div>

      {/* Breadcrumb Navigation */}
      <div className="bg-muted/50 border-b border-border py-3 px-4">
        <div className="max-w-7xl mx-auto">
          <nav className="flex items-center gap-2 text-sm">
            <Link
              href="/"
              className="flex items-center gap-1 text-muted-foreground hover:text-foreground transition-colors"
            >
              <Home className="w-4 h-4" />
              <span>Home</span>
            </Link>
            <ChevronRight className="w-4 h-4 text-muted-foreground" />
            <span className="text-foreground font-medium">Organizations</span>
          </nav>
        </div>
      </div>

      {/* Main Layout */}
      <div className="flex flex-col lg:flex-row max-w-7xl mx-auto">
        {/* Left Sidebar */}
        <div className="hidden lg:block">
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
            {...handlers}
          />
        </div>

        {/* Mobile Filter Button */}
        <div className="lg:hidden p-4">
          <button className="w-full px-4 py-2 bg-orange-600 text-white rounded-lg font-medium hover:bg-orange-700 transition-colors">
            Filters
          </button>
        </div>

        {/* Main Content */}
        <div className="flex-1 p-4 lg:p-6">
          {/* Search Bar and Results Count */}
          <div className="mb-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="flex-1 max-w-md">
              <div className="relative">
                <input
                  type="text"
                  placeholder="Search organizations, technologies, categories..."
                  value={searchTerm}
                  onChange={(e) => {
                    setSearchTerm(e.target.value)
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault()
                      loadOrganizations()
                    }
                  }}
                  className="w-full px-4 py-2 pl-10 border border-input bg-background text-foreground rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                />
                <svg
                  className="absolute left-3 top-2.5 w-5 h-5 text-muted-foreground"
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
            <div className="flex items-center gap-4">
              {selectedForCompare.size > 0 && (
                <button
                  onClick={handleCompare}
                  disabled={selectedForCompare.size < 2}
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed text-white rounded-lg font-medium transition-colors flex items-center gap-2"
                  title={
                    selectedForCompare.size < 2
                      ? "Select at least 2 organizations"
                      : `Compare ${selectedForCompare.size} organizations`
                  }
                >
                  🔄 Compare ({selectedForCompare.size})
                </button>
              )}
              {loading && initialLoad ? (
                <span className="px-4 py-2 bg-muted text-muted-foreground rounded-full text-sm font-medium">
                  Loading...
                </span>
              ) : (
                <span className="px-4 py-2 bg-orange-100 dark:bg-orange-900/30 text-orange-800 dark:text-orange-200 rounded-full text-sm font-medium border border-orange-200 dark:border-orange-800">
                  {totalResults} result{totalResults !== 1 ? "s" : ""}
                </span>
              )}
            </div>
          </div>

          {/* Error Message */}
          {error && (
            <div className="mb-4 p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg text-red-800 dark:text-red-200">
              {error}
            </div>
          )}

          {/* Organization Grid */}
          {loading && initialLoad ? (
            <div className="text-center py-12">
              <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-orange-600"></div>
              <p className="mt-4 text-muted-foreground">
                Loading organizations...
              </p>
            </div>
          ) : (
            <>
              <OrganizationGrid
                organizations={organizations}
                onCompareToggle={handleCompareToggle}
                selectedForCompare={selectedForCompare}
              />
              {loading && !initialLoad && (
                <div className="mt-4 text-center opacity-50">
                  <div className="inline-block animate-spin rounded-full h-4 w-4 border-b-2 border-orange-600"></div>
                  <p className="text-xs text-muted-foreground mt-2">
                    Updating results...
                  </p>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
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
