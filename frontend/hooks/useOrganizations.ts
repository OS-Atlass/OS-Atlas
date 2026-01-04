"use client"

import { useState, useCallback, useEffect, useRef } from "react"
import { useSearchParams, useRouter } from "next/navigation"
import { toast } from "sonner"
import { fetchOrganizations, Organization } from "@/lib/api"
import {
    getCachedOrganizations,
    saveOrganizationsCache,
    loadOrganizationsCache,
    loadFilterOptionsCache,
    generateCacheKey,
} from "@/lib/organizationsPrefetch"

export type ProgramName = "GSoC" | "LFX" | "SoB" | "ESoC"

export interface FilterOptions {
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

const CACHE_DURATION = 5 * 60 * 1000 // 5 minutes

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

// Helper to sanitize filter options
const sanitizeFilters = (filters: FilterOptions): FilterOptions => {
    return {
        ...filters,
        programs: (filters.programs || []).filter((p) => p && p.trim() !== ""),
        years: (filters.years || []).filter((y) => y !== null && y !== undefined),
        categories: (filters.categories || []).filter((c) => c && c.trim() !== ""),
        technologies: (filters.technologies || []).filter((t) => t && t.trim() !== ""),
        topics: (filters.topics || []).filter((t) => t && t.trim() !== ""),
        contribution_types: (filters.contribution_types || []).filter((c) => c && c.trim() !== ""),
        difficulties: (filters.difficulties || []).filter((d) => d && d.trim() !== ""),
        eligibility: (filters.eligibility || []).filter((e) => e && e.trim() !== ""),
        communication_channels: (filters.communication_channels || []).filter((c) => c && c.trim() !== ""),
    }
}

// Helper to filter valid organizations
const filterValidOrganizations = (orgs: Organization[]) => {
    return orgs.filter((org) => org.name && org.name.trim() !== "")
}

export function useOrganizations() {
    const router = useRouter()
    const searchParams = useSearchParams()

    // URL State
    const programFromURL = searchParams?.get("program") as ProgramName | null
    const searchFromURL = searchParams?.get("search") || ""

    // Data State
    const [organizations, setOrganizations] = useState<Organization[]>([])
    const [loading, setLoading] = useState(true)
    const [totalResults, setTotalResults] = useState(0)
    const [filterOptions, setFilterOptions] = useState<FilterOptions>({
        programs: ["GSoC", "LFX", "SoB", "ESoC"],
        years: [],
        categories: [],
        technologies: [],
        topics: [],
        contribution_types: [],
        difficulties: [],
        eligibility: [],
        communication_channels: [],
    })

    // Filter State
    const [selectedPrograms, setSelectedPrograms] = useState<ProgramName[]>(
        programFromURL ? [programFromURL] : []
    )
    const [selectedYears, setSelectedYears] = useState<number[]>([])
    const [selectedCategories, setSelectedCategories] = useState<string[]>([])
    const [selectedTechnologies, setSelectedTechnologies] = useState<string[]>([])
    const [selectedTopics, setSelectedTopics] = useState<string[]>([])
    const [selectedContributionTypes, setSelectedContributionTypes] = useState<
        string[]
    >([])
    const [selectedDifficulties, setSelectedDifficulties] = useState<string[]>([])
    const [selectedEligibility, setSelectedEligibility] = useState<string[]>([])
    const [selectedCommunicationChannels, setSelectedCommunicationChannels] =
        useState<string[]>([])
    const [minScore, setMinScore] = useState<number | null>(null)
    const [searchQuery, setSearchQuery] = useState(searchFromURL)
    const debouncedSearch = useDebounce(searchQuery, 500)

    // Pagination State
    const [page, setPage] = useState(1)
    const [hasMore, setHasMore] = useState(true)
    const limit = 20

    // Comparison State
    const [selectedForCompare, setSelectedForCompare] = useState<Set<string>>(
        new Set()
    )
    const [showCompare, setShowCompare] = useState(false)

    // Refs for request cancellation
    const abortControllerRef = useRef<AbortController | null>(null)

    // Load initial cache
    useEffect(() => {
        loadOrganizationsCache()
        const cachedOptions = loadFilterOptionsCache()
        if (cachedOptions) {
            setFilterOptions(sanitizeFilters(cachedOptions as FilterOptions))
        }
    }, [])

    // Sync URL params
    useEffect(() => {
        if (programFromURL && !selectedPrograms.includes(programFromURL)) {
            setSelectedPrograms([programFromURL])
        }
    }, [programFromURL])

    // Fetch Data
    const loadOrganizations = useCallback(
        async (isLoadMore = false, pageOverride?: number) => {
            if (abortControllerRef.current) {
                abortControllerRef.current.abort()
            }
            abortControllerRef.current = new AbortController()

            const currentPage = pageOverride ?? page

            try {
                if (!isLoadMore) setLoading(true)

                const queryParams = {
                    search: debouncedSearch,
                    program: selectedPrograms,
                    year: selectedYears,
                    category: selectedCategories,
                    technology: selectedTechnologies,
                    topic: selectedTopics,
                    contribution_type: selectedContributionTypes,
                    difficulty: selectedDifficulties,
                    eligibility: selectedEligibility,
                    communication_channel: selectedCommunicationChannels,
                    min_score: minScore ?? undefined,
                }

                // Check cache first for initial load
                if (!isLoadMore && currentPage === 1 && !debouncedSearch) {
                    const cached = getCachedOrganizations(queryParams)
                    if (cached && Date.now() - cached.timestamp < CACHE_DURATION) {
                        setOrganizations(filterValidOrganizations(cached.organizations))
                        setTotalResults(cached.totalResults)
                        if (cached.filterOptions) {
                            setFilterOptions(sanitizeFilters(cached.filterOptions as FilterOptions))
                        }
                        setLoading(false)
                        setHasMore(cached.organizations.length < cached.totalResults)
                        return
                    }
                }

                const data = await fetchOrganizations({
                    page: isLoadMore ? currentPage : 1,
                    limit,
                    ...queryParams,
                })

                if (isLoadMore) {
                    setOrganizations((prev) => {
                        const newOrgs = data.organizations.filter(
                            (newOrg) =>
                                newOrg.name &&
                                newOrg.name.trim() !== "" &&
                                !prev.some((existing) => existing._id === newOrg._id)
                        )
                        return [...prev, ...newOrgs]
                    })
                } else {
                    setOrganizations(filterValidOrganizations(data.organizations))
                    setTotalResults(data.pagination.total)
                }

                setHasMore(data.pagination.page < data.pagination.pages)

                if (data.filters) {
                    setFilterOptions(sanitizeFilters(data.filters as unknown as FilterOptions))
                }

                // Save to cache if it's the first page
                if (!isLoadMore && currentPage === 1 && !debouncedSearch) {
                    const cacheKey = generateCacheKey(queryParams)
                    saveOrganizationsCache(
                        cacheKey,
                        data.organizations,
                        data.filters as unknown as FilterOptions,
                        data.pagination.total
                    )
                }
            } catch (error) {
                if (error instanceof Error && error.name === "AbortError") return
                console.error("Failed to fetch organizations:", error)
                toast.error("Failed to load organizations")
            } finally {
                setLoading(false)
            }
        },
        [
            page,
            debouncedSearch,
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
        ]
    )

    // Trigger fetch on filter changes
    useEffect(() => {
        setPage(1)
        loadOrganizations(false, 1)
    }, [
        debouncedSearch,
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

    // Load more handler
    const handleLoadMore = () => {
        if (!loading && hasMore) {
            const nextPage = page + 1
            setPage(nextPage)
            loadOrganizations(true, nextPage)
        }
    }

    // Toggle handlers
    const toggleSelection = <T,>(
        item: T,
        current: T[],
        setter: (val: T[]) => void
    ) => {
        setter(
            current.includes(item)
                ? current.filter((i) => i !== item)
                : [...current, item]
        )
    }

    const handleProgramToggle = (program: ProgramName) => {
        if (programFromURL) {
            router.push("/dashboard/organizations")
        }
        toggleSelection(program, selectedPrograms, setSelectedPrograms)
    }

    const handleClearAll = () => {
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
        setSearchQuery("")
        if (programFromURL) {
            router.push("/dashboard/organizations")
        }
    }

    const handleCompareToggle = (orgId: string, checked: boolean) => {
        const newSelected = new Set(selectedForCompare)
        if (checked) {
            if (newSelected.size >= 3) {
                toast.error("You can compare up to 3 organizations")
                return
            }
            newSelected.add(orgId)
        } else {
            newSelected.delete(orgId)
        }
        setSelectedForCompare(newSelected)
    }

    return {
        // Data
        organizations,
        loading,
        totalResults,
        filterOptions,
        hasMore,

        // Filter State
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
        searchQuery,

        // Actions
        setSearchQuery,
        handleLoadMore,
        handleProgramToggle,
        onYearToggle: (year: number) =>
            toggleSelection(year, selectedYears, setSelectedYears),
        onCategoryToggle: (cat: string) =>
            toggleSelection(cat, selectedCategories, setSelectedCategories),
        onTechnologyToggle: (tech: string) =>
            toggleSelection(tech, selectedTechnologies, setSelectedTechnologies),
        onTopicToggle: (topic: string) =>
            toggleSelection(topic, selectedTopics, setSelectedTopics),
        onContributionTypeToggle: (type: string) =>
            toggleSelection(
                type,
                selectedContributionTypes,
                setSelectedContributionTypes
            ),
        onDifficultyToggle: (diff: string) =>
            toggleSelection(diff, selectedDifficulties, setSelectedDifficulties),
        onEligibilityToggle: (elig: string) =>
            toggleSelection(elig, selectedEligibility, setSelectedEligibility),
        onCommunicationChannelToggle: (chan: string) =>
            toggleSelection(
                chan,
                selectedCommunicationChannels,
                setSelectedCommunicationChannels
            ),
        onMinScoreChange: setMinScore,
        handleClearAll,

        // Compare
        selectedForCompare,
        showCompare,
        setShowCompare,
        handleCompareToggle,

        // Misc
        isProgramFromURL: !!programFromURL,
    }
}
