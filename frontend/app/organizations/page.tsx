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
    <div className="min-h-screen bg-gradient-to-br from-background via-background to-muted/20">
      {/* Header */}
      <Header />

      {/* Top Banner with Gradient */}
      <div className="relative bg-gradient-to-r from-blue-500/10 via-purple-500/10 to-orange-500/10 border-b border-border/50 backdrop-blur-sm">
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#80808012_1px,transparent_1px),linear-gradient(to_bottom,#80808012_1px,transparent_1px)] bg-[size:24px_24px]" />
        <div className="relative max-w-7xl mx-auto py-3 px-4">
          <p className="text-sm text-foreground/80 text-center font-medium">
            🎓 Explore mentorship programs: GSoC, LFX Mentorship, Summer of
            Bitcoin, and ESoC
          </p>
        </div>
      </div>

      {/* Breadcrumb Navigation */}
      <div className="bg-background/80 backdrop-blur-sm border-b border-border/50 py-3 px-4">
        <div className="max-w-7xl mx-auto">
          <nav className="flex items-center gap-2 text-sm">
            <Link
              href="/"
              className="flex items-center gap-1 text-muted-foreground hover:text-foreground transition-colors group"
            >
              <Home className="w-4 h-4 group-hover:scale-110 transition-transform" />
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
          <button className="w-full px-4 py-2.5 bg-gradient-to-r from-orange-500 to-orange-600 text-white rounded-xl font-medium hover:from-orange-600 hover:to-orange-700 transition-all duration-200 shadow-lg hover:shadow-xl">
            Filters
          </button>
        </div>

        {/* Main Content */}
        <div className="flex-1 p-4 lg:p-6">
          {/* Search Bar and Results Count */}
          <div className="mb-8 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="flex-1 max-w-2xl">
              <div className="relative group">
                <div className="absolute inset-0 bg-gradient-to-r from-orange-500/20 via-purple-500/20 to-blue-500/20 rounded-2xl blur opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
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
                    className="w-full px-5 py-3 pl-12 border-2 border-border bg-background/80 backdrop-blur-sm text-foreground rounded-2xl focus:outline-none focus:ring-2 focus:ring-orange-500/50 focus:border-orange-500/50 transition-all duration-200 shadow-sm hover:shadow-md"
                  />
                  <svg
                    className="absolute left-4 top-3.5 w-5 h-5 text-muted-foreground group-hover:text-orange-500 transition-colors"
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
            <div className="flex items-center gap-3">
              {selectedForCompare.size > 0 && (
                <button
                  onClick={handleCompare}
                  disabled={selectedForCompare.size < 2}
                  className="px-5 py-2.5 bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 disabled:from-gray-400 disabled:to-gray-500 disabled:cursor-not-allowed text-white rounded-xl font-medium transition-all duration-200 flex items-center gap-2 shadow-lg hover:shadow-xl hover:scale-105 disabled:hover:scale-100"
                  title={
                    selectedForCompare.size < 2
                      ? "Select at least 2 organizations"
                      : `Compare ${selectedForCompare.size} organizations`
                  }
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 17v-2m3 2v-4m3 4v-6m2 10H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                  </svg>
                  Compare ({selectedForCompare.size})
                </button>
              )}
              {loading && initialLoad ? (
                <div className="px-5 py-2.5 bg-muted/80 backdrop-blur-sm text-muted-foreground rounded-xl text-sm font-medium border border-border flex items-center gap-2">
                  <div className="w-4 h-4 border-2 border-muted-foreground/30 border-t-muted-foreground rounded-full animate-spin" />
                  Loading...
                </div>
              ) : (
                <div className="px-5 py-2.5 bg-gradient-to-r from-orange-500/10 to-orange-600/10 backdrop-blur-sm text-orange-700 dark:text-orange-300 rounded-xl text-sm font-semibold border border-orange-500/20 shadow-sm">
                  {totalResults} result{totalResults !== 1 ? "s" : ""}
                </div>
              )}
            </div>
          </div>

          {/* Error Message */}
          {error && (
            <div className="mb-6 p-4 bg-gradient-to-r from-red-50 to-red-100/50 dark:from-red-900/20 dark:to-red-800/20 border-2 border-red-300 dark:border-red-800 rounded-xl text-red-800 dark:text-red-200 shadow-lg backdrop-blur-sm">
              <div className="flex items-center gap-2">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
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
                  <div className="w-16 h-16 border-4 border-orange-200 dark:border-orange-900/30 rounded-full"></div>
                  <div className="absolute top-0 left-0 w-16 h-16 border-4 border-orange-600 border-t-transparent rounded-full animate-spin"></div>
                </div>
                <p className="text-muted-foreground font-medium">
                  Loading organizations...
                </p>
              </div>
            </div>
          ) : (
            <>
              <OrganizationGrid
                organizations={organizations}
                onCompareToggle={handleCompareToggle}
                selectedForCompare={selectedForCompare}
              />
              {loading && !initialLoad && (
                <div className="mt-6 text-center">
                  <div className="inline-flex items-center gap-2 text-muted-foreground">
                    <div className="w-4 h-4 border-2 border-orange-600/30 border-t-orange-600 rounded-full animate-spin"></div>
                    <p className="text-sm">Updating results...</p>
                  </div>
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
