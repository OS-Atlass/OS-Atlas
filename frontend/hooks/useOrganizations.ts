"use client"

import { useState, useEffect, useCallback, useRef } from "react"
import { useSearchParams, useRouter } from "next/navigation"
import {
    fetchOrganizations,
    Organization,
    FilterOptions,
    fetchFilterOptions,
} from "@/lib/api"
import { toast } from "sonner"
import {
    getCachedOrganizations,
    saveOrganizationsCache,
    loadOrganizationsCache,
    loadFilterOptionsCache,
    saveFilterOptionsCache,
} from "@/lib/organizationsPrefetch"

const CACHE_DURATION = 25 * 60 * 1000 // 25 minutes

type ProgramName = "GSoC" | "LFX" | "SoB" | "ESoC"

interface SavedFilters {
    programs: ProgramName[]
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

export function useOrganizations() {
    const searchParams = useSearchParams()
    const router = useRouter()
    const programFromURL = searchParams.get("program") as ProgramName | null

    // State
    const [organizations, setOrganizations] = useState<Organization[]>([])
    const [loading, setLoading] = useState(true)
    const [totalResults, setTotalResults] = useState(0)
    const [hasMore, setHasMore] = useState(false)
    const [page, setPage] = useState(1)
    const [filterOptions, setFilterOptions] = useState<FilterOptions | undefined>(
        undefined
    )

    // Filter State
    const [selectedPrograms, setSelectedPrograms] = useState<ProgramName[]>(
        programFromURL ? [programFromURL] : ["GSoC"]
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
    const [searchQuery, setSearchQuery] = useState("")
    const [selectedForCompare, setSelectedForCompare] = useState<Set<string>>(
        new Set()
    )

    const filtersRestoredRef = useRef(false)
    const abortControllerRef = useRef<AbortController | null>(null)

    // Load filters from localStorage
    useEffect(() => {
        if (typeof window !== "undefined" && !filtersRestoredRef.current) {
            try {
                const savedFilters = localStorage.getItem("organizations_filters")
                if (savedFilters) {
                    const parsed = JSON.parse(savedFilters) as SavedFilters
                    if (!programFromURL) {
                        setSelectedPrograms(parsed.programs || ["GSoC"])
                    }
                    setSelectedYears(parsed.years || [])
                    setSelectedCategories(parsed.categories || [])
                    setSelectedTechnologies(parsed.technologies || [])
                    setSelectedTopics(parsed.topics || [])
                    setSelectedContributionTypes(parsed.contributionTypes || [])
                    setSelectedDifficulties(parsed.difficulties || [])
                    setSelectedEligibility(parsed.eligibility || [])
                    setSelectedCommunicationChannels(parsed.communicationChannels || [])
                    setMinScore(parsed.minScore)
                    if (!programFromURL && parsed.searchTerm) {
                        setSearchQuery(parsed.searchTerm)
                    }
                }
            } catch (e) {
                console.error("Failed to load filters:", e)
            }
            filtersRestoredRef.current = true
        }
    }, [programFromURL])

    // Save filters to localStorage
    useEffect(() => {
        if (!filtersRestoredRef.current) return
        const filtersToSave: SavedFilters = {
            programs: selectedPrograms,
            years: selectedYears,
            categories: selectedCategories,
            technologies: selectedTechnologies,
            topics: selectedTopics,
            contributionTypes: selectedContributionTypes,
            difficulties: selectedDifficulties,
            eligibility: selectedEligibility,
            communicationChannels: selectedCommunicationChannels,
            minScore: minScore,
            searchTerm: searchQuery,
        }
        localStorage.setItem("organizations_filters", JSON.stringify(filtersToSave))
    }, [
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
    ])

    // Load filter options
    useEffect(() => {
        async function loadOptions() {
            const cached = loadFilterOptionsCache()
            if (cached) {
                setFilterOptions(cached)
                return
            }
            try {
                const options = await fetchFilterOptions()
                setFilterOptions(options)
                saveFilterOptionsCache(options)
            } catch (e) {
                console.error("Failed to load filter options:", e)
            }
        }
        loadOptions()
    }, [])

    // Fetch organizations
    const loadOrganizations = useCallback(
        async (pageNum: number, isNewSearch: boolean = false) => {
            if (abortControllerRef.current) {
                abortControllerRef.current.abort()
            }
            abortControllerRef.current = new AbortController()

            setLoading(true)
            try {
                const params = {
                    program: selectedPrograms,
                    year: selectedYears,
                    category: selectedCategories,
                    technology: selectedTechnologies,
                    topic: selectedTopics,
                    contribution_type: selectedContributionTypes,
                    difficulty: selectedDifficulties,
                    eligibility: selectedEligibility,
                    communication_channel: selectedCommunicationChannels,
                    min_score: minScore || undefined,
                    search: searchQuery,
                    page: pageNum,
                    limit: 20,
                }

                // Check cache for first page
                if (pageNum === 1) {
                    loadOrganizationsCache()
                    const cached = getCachedOrganizations(params)
                    if (cached) {
                        setOrganizations(cached.organizations)
                        setTotalResults(cached.totalResults)
                        setHasMore(cached.organizations.length < cached.totalResults)
                        setLoading(false)
                        return
                    }
                }

                const response = await fetchOrganizations({
                    ...params,
                    signal: abortControllerRef.current.signal,
                })

                if (isNewSearch) {
                    setOrganizations(response.organizations)
                } else {
                    setOrganizations((prev) => [...prev, ...response.organizations])
                }

                setTotalResults(response.pagination.total)
                setHasMore(
                    pageNum * response.pagination.limit < response.pagination.total
                )
                setPage(pageNum)

                // Cache first page results
                if (pageNum === 1) {
                    saveOrganizationsCache(
                        JSON.stringify(params), // Simple cache key generation
                        response.organizations,
                        response.filters || ({} as FilterOptions),
                        response.pagination.total
                    )
                }
            } catch (error) {
                if (
                    error instanceof Error &&
                    (error.name === "AbortError" || error.message === "Request was cancelled")
                )
                    return
                console.error("Failed to fetch organizations:", error)
            } finally {
                setLoading(false)
            }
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
            searchQuery,
        ]
    )

    // Initial load and filter changes
    useEffect(() => {
        setPage(1)
        loadOrganizations(1, true)
    }, [loadOrganizations])

    const handleLoadMore = () => {
        if (!loading && hasMore) {
            loadOrganizations(page + 1)
        }
    }

    // Handlers
    const handleProgramToggle = (program: ProgramName) => {
        setSelectedPrograms((prev) =>
            prev.includes(program)
                ? []
                : [program]
        )
    }

    const onYearToggle = (year: number) => {
        setSelectedYears((prev) =>
            prev.includes(year) ? prev.filter((y) => y !== year) : [...prev, year]
        )
    }

    const onCategoryToggle = (category: string) => {
        setSelectedCategories((prev) =>
            prev.includes(category)
                ? prev.filter((c) => c !== category)
                : [...prev, category]
        )
    }

    const onTechnologyToggle = (technology: string) => {
        setSelectedTechnologies((prev) =>
            prev.includes(technology)
                ? prev.filter((t) => t !== technology)
                : [...prev, technology]
        )
    }

    const onTopicToggle = (topic: string) => {
        setSelectedTopics((prev) =>
            prev.includes(topic) ? prev.filter((t) => t !== topic) : [...prev, topic]
        )
    }

    const onContributionTypeToggle = (type: string) => {
        setSelectedContributionTypes((prev) =>
            prev.includes(type) ? prev.filter((t) => t !== type) : [...prev, type]
        )
    }

    const onDifficultyToggle = (difficulty: string) => {
        setSelectedDifficulties((prev) =>
            prev.includes(difficulty)
                ? prev.filter((d) => d !== difficulty)
                : [...prev, difficulty]
        )
    }

    const onEligibilityToggle = (eligibility: string) => {
        setSelectedEligibility((prev) =>
            prev.includes(eligibility)
                ? prev.filter((e) => e !== eligibility)
                : [...prev, eligibility]
        )
    }

    const onCommunicationChannelToggle = (channel: string) => {
        setSelectedCommunicationChannels((prev) =>
            prev.includes(channel)
                ? prev.filter((c) => c !== channel)
                : [...prev, channel]
        )
    }

    const onMinScoreChange = (score: number | null) => {
        setMinScore(score)
    }

    const handleClearAll = () => {
        setSelectedPrograms(["GSoC"])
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
    }

    const handleCompareToggle = (orgId: string, selected: boolean) => {
        const newSelected = new Set(selectedForCompare)
        if (selected) {
            if (newSelected.size >= 5) {
                toast.error("Max 5 organizations can be compared")
                return
            }
            newSelected.add(orgId)
        } else {
            newSelected.delete(orgId)
        }
        setSelectedForCompare(newSelected)
    }

    return {
        organizations,
        loading,
        totalResults,
        filterOptions,
        hasMore,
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
        setSearchQuery,
        handleLoadMore,
        handleProgramToggle,
        onYearToggle,
        onCategoryToggle,
        onTechnologyToggle,
        onTopicToggle,
        onContributionTypeToggle,
        onDifficultyToggle,
        onEligibilityToggle,
        onCommunicationChannelToggle,
        onMinScoreChange,
        handleClearAll,
        selectedForCompare,
        handleCompareToggle,
    }
}
