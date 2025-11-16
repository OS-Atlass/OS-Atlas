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
import NavigationSidebar from "@/components/NavigationSidebar"
import ProgramSelectionModal from "@/components/ProgramSelectionModal"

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
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)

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

  // Initialize selectedPrograms directly from URL to prevent flash
  const initialPrograms = useMemo(() => getInitialPrograms(), [getInitialPrograms])
  const [selectedPrograms, setSelectedPrograms] = useState<ProgramName[]>(initialPrograms)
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

  // Check if program is selected from URL (coming from landing page or navbar)
  // Check directly from URL params to avoid flash during state initialization
  const isProgramFromURL = useMemo(() => {
    const programParam = searchParams.get("program")
    return programParam !== null && 
           ["GSoC", "LFX", "SoB", "ESoC"].includes(programParam)
  }, [searchParams])

  // Show modal if no program is selected
  // Initialize based on URL params to prevent flash
  const shouldShowModal = useMemo(() => {
    const programParam = searchParams.get("program")
    return programParam === null || !["GSoC", "LFX", "SoB", "ESoC"].includes(programParam)
  }, [searchParams])
  
  const [showProgramModal, setShowProgramModal] = useState(shouldShowModal)
  
  useEffect(() => {
    // Update modal state when URL changes
    setShowProgramModal(shouldShowModal)
  }, [shouldShowModal])

  // Fetch organizations when filters change
  const loadOrganizations = useCallback(async () => {
    // Don't fetch if no program is selected
    if (selectedPrograms.length === 0) {
      setOrganizations([])
      setTotalResults(0)
      setInitialLoad(false)
      setLoading(false)
      return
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
    <div className="relative min-h-screen">
      {/* Program Selection Modal */}
      <ProgramSelectionModal
        isOpen={showProgramModal}
        onClose={() => setShowProgramModal(false)}
      />

      {/* Background matching landing page */}
      <div className="fixed inset-0 bg-gradient-to-b from-[#0F0B18] via-[#1A1528] to-[#271E37] -z-10" />
      
      {/* Flowing Organic Shapes - Purple */}
      <div className="fixed top-0 left-0 w-full h-1/2 bg-gradient-to-br from-[#533F67]/20 via-[#8A6FA0]/15 to-transparent rounded-b-[50%] blur-3xl -z-10" />
      <div className="fixed bottom-0 right-0 w-full h-1/2 bg-gradient-to-tl from-[#8A6FA0]/20 via-[#533F67]/15 to-transparent rounded-t-[50%] blur-3xl -z-10" />
      
      {/* Radial Gradients for Depth */}
      <div className="fixed inset-0 bg-[radial-gradient(ellipse_at_20%_30%,rgba(138,111,160,0.15),transparent_60%)] -z-10" />
      <div className="fixed inset-0 bg-[radial-gradient(ellipse_at_80%_70%,rgba(83,63,103,0.15),transparent_60%)] -z-10" />

      <div className="relative z-0">
        {/* Header */}
        <Header />
        
        {/* Navigation Sidebar */}
        <NavigationSidebar onCollapseChange={setSidebarCollapsed} />

        {/* Hero Section */}
        <div className={`relative border-b border-[#8A6FA0]/30 transition-all duration-300 pt-16 ${
          sidebarCollapsed ? "lg:ml-16" : "lg:ml-56"
        }`}>
          <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          {/* Breadcrumb */}
          <nav className="flex items-center gap-2 text-sm mb-6">
            <Link
              href="/"
              className="flex items-center gap-1 text-white/70 hover:text-white transition-colors"
            >
              <Home className="w-4 h-4" />
              <span>Home</span>
            </Link>
            <ChevronRight className="w-4 h-4 text-white/50" />
            <span className="text-white font-medium">Organizations</span>
            {isProgramFromURL && selectedPrograms.length > 0 && (
              <>
                <ChevronRight className="w-4 h-4 text-white/50" />
                <span className="text-white font-medium">{selectedPrograms[0]}</span>
                <Link
                  href="/organizations"
                  className="ml-2 text-xs text-[#B899D6] hover:underline"
                >
                  (Show all)
                </Link>
              </>
            )}
          </nav>

          {/* Title and Description */}
          <div className="mb-6">
            {isProgramFromURL && selectedPrograms.length > 0 ? (
              <>
                <h1 className="text-3xl font-bold mb-2">
                  <span className="bg-gradient-to-r from-white via-[#B899D6] to-white bg-clip-text text-transparent">
                    {selectedPrograms[0]} Organizations
                  </span>
                </h1>
                <p className="text-white/70 text-base">
                  Discover and explore organizations participating in {selectedPrograms[0]}
                </p>
              </>
            ) : (
              <>
                <h1 className="text-3xl font-bold mb-2">
                  <span className="bg-gradient-to-r from-white via-[#B899D6] to-white bg-clip-text text-transparent">
                    Explore Organizations
                  </span>
                </h1>
                <p className="text-white/70 text-base">
                  Find the perfect open source organization for your mentorship journey
                </p>
              </>
            )}
          </div>
        </div>
      </div>

        {/* Main Layout */}
        <div className={`max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 transition-all duration-300 ${
          sidebarCollapsed ? "lg:ml-16" : "lg:ml-50"
        }`}>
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
          <div className="lg:hidden">
            <button className="w-full px-4 py-3 bg-[#271E37]/40 backdrop-blur-md border border-[#8A6FA0]/30 rounded-xl font-medium text-white hover:bg-[#271E37]/60 transition-colors shadow-lg">
              <span className="flex items-center justify-center gap-2">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z" />
                </svg>
                Filters
              </span>
            </button>
          </div>

          {/* Main Content */}
          <div className="flex-1 min-w-0">
            {/* Search Bar Section */}
            <div className="mb-6">
              <div className="flex flex-col sm:flex-row items-center gap-4">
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
                      className="w-full px-5 py-3 pl-12 bg-[#271E37]/40 backdrop-blur-md border border-[#8A6FA0]/30 text-white placeholder:text-white/50 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#8A6FA0]/50 focus:border-[#8A6FA0]/50 transition-all shadow-lg"
                    />
                    <svg
                      className="absolute left-4 top-3.5 w-5 h-5 text-white/70"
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
                
                {/* Results Count */}
                {loading && initialLoad ? (
                  <div className="px-5 py-3 bg-[#533F67]/50 border border-[#8A6FA0]/30 rounded-xl text-white/70 text-sm font-medium whitespace-nowrap">
                    Loading...
                  </div>
                ) : (
                  <div className="px-5 py-3 bg-[#533F67]/50 border border-[#8A6FA0]/30 rounded-xl text-white text-sm font-semibold whitespace-nowrap shadow-lg">
                    {totalResults} result{totalResults !== 1 ? "s" : ""}
                  </div>
                )}
              </div>
            </div>

            {/* Compare Button */}
            {selectedForCompare.size > 0 && (
              <div className="mb-6 flex justify-end">
                <button
                  onClick={handleCompare}
                  disabled={selectedForCompare.size < 2}
                  className="px-4 py-2 bg-gradient-to-r from-[#533F67] to-[#8A6FA0] hover:from-[#8A6FA0] hover:to-[#533F67] disabled:from-gray-600 disabled:to-gray-700 disabled:cursor-not-allowed text-white rounded-lg font-medium transition-all flex items-center gap-2 shadow-lg hover:shadow-xl disabled:hover:shadow-lg"
                  title={
                    selectedForCompare.size < 2
                      ? "Select at least 2 organizations"
                      : `Compare ${selectedForCompare.size} organizations`
                  }
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 17v-2m3 2v-4m3 4v-6m2 10H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                  </svg>
                  Compare
                </button>
              </div>
            )}

            {/* Error Message */}
            {error && (
              <div className="mb-6 p-4 bg-red-900/20 backdrop-blur-md border border-red-500/30 rounded-xl text-red-200">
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
                    <div className="w-12 h-12 border-3 border-white/20 rounded-full"></div>
                    <div className="absolute top-0 left-0 w-12 h-12 border-3 border-[#8A6FA0] border-t-transparent rounded-full animate-spin"></div>
                  </div>
                  <p className="text-white/70 font-medium">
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
                    <div className="inline-flex items-center gap-2 text-white/70">
                      <div className="w-4 h-4 border-2 border-[#8A6FA0]/50 border-t-[#8A6FA0] rounded-full animate-spin"></div>
                      <p className="text-sm">Updating results...</p>
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
          </div>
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
