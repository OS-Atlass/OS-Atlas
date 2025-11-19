"use client"

import { useState, useEffect, useCallback, useMemo, Suspense } from "react"
import { useSearchParams, useRouter } from "next/navigation"
import { ArrowRight, GitCompare, X } from "lucide-react"
import { fetchOrganizations, Organization } from "@/lib/api"
import OrganizationGrid from "@/components/OrganizationGrid"
import Image from "next/image"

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

function CompareProgramsPageContent() {
  const searchParams = useSearchParams()
  const router = useRouter()
  const [organizations, setOrganizations] = useState<Organization[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [totalResults, setTotalResults] = useState(0)
  const [searchTerm, setSearchTerm] = useState("")
  const debouncedSearchTerm = useDebounce(searchTerm, 300)

  // Get initial program from URL
  const initialProgram = useMemo(() => {
    const programParam = searchParams.get("program")
    if (programParam && ["GSoC", "LFX", "SoB", "ESoC"].includes(programParam)) {
      return programParam as ProgramName
    }
    return null
  }, [searchParams])

  const [selectedProgram, setSelectedProgram] = useState<ProgramName | null>(
    initialProgram
  )
  const [selectedForCompare, setSelectedForCompare] = useState<Set<string>>(
    new Set()
  )

  // Helper function to get valid selected IDs from current organizations
  const getValidSelectedIds = useCallback(
    (orgs: Organization[], selected: Set<string>) => {
      const validIds = new Set(orgs.map((org) => org._id))
      return new Set(Array.from(selected).filter((id) => validIds.has(id)))
    },
    []
  )

  // Load organizations
  const loadOrganizations = useCallback(async () => {
    setLoading(true)
    setError(null)

    try {
      const response = await fetchOrganizations({
        search: debouncedSearchTerm.trim() || undefined,
        program: selectedProgram ? [selectedProgram] : undefined,
        page: 1,
        limit: 1000,
      })

      setOrganizations(response.organizations)
      setTotalResults(response.pagination.total)

      // Prune selectedForCompare to only include IDs that exist in the new organizations
      setSelectedForCompare((prev) => {
        const validIds = getValidSelectedIds(response.organizations, prev)
        return validIds
      })
    } catch (err: unknown) {
      const errorMessage =
        err instanceof Error ? err.message : "Failed to load organizations"
      setError(errorMessage)
      console.error("Failed to load organizations:", err)
    } finally {
      setLoading(false)
    }
  }, [debouncedSearchTerm, selectedProgram, getValidSelectedIds])

  useEffect(() => {
    loadOrganizations()
  }, [loadOrganizations])

  const handleProgramChange = (program: ProgramName | null) => {
    setSelectedProgram(program)
    // Update URL
    if (program) {
      router.replace(`/programs/compare?program=${program}`)
    } else {
      router.replace("/programs/compare")
    }
  }

  const handleCompareToggle = useCallback(
    (orgId: string, checked: boolean) => {
      // Only allow toggling if the organization exists in the current list
      const orgExists = organizations.some((org) => org._id === orgId)
      if (!orgExists && checked) {
        return
      }

      setSelectedForCompare((prev) => {
        const newSet = new Set(prev)
        if (checked && newSet.size < 5) {
          newSet.add(orgId)
        } else if (!checked) {
          newSet.delete(orgId)
        }
        return newSet
      })
    },
    [organizations]
  )

  const handleCompare = useCallback(() => {
    // Resolve slugs from current organizations array
    const slugs = Array.from(selectedForCompare)
      .map((id) => {
        const org = organizations.find((org) => org._id === id)
        return org?.slug
      })
      .filter(
        (slug): slug is string => typeof slug === "string" && slug.trim() !== ""
      )

    // Require at least 2 valid slugs before navigating
    if (slugs.length < 2) {
      setError(
        "Please select at least 2 valid organizations to compare. Some selected organizations may no longer be available."
      )
      // Clear error after 5 seconds
      setTimeout(() => setError(null), 5000)
      return
    }

    router.push(`/compare?orgs=${slugs.join(",")}`)
  }, [selectedForCompare, organizations, router])

  const handleRemoveFromCompare = (orgId: string) => {
    setSelectedForCompare((prev) => {
      const newSet = new Set(prev)
      newSet.delete(orgId)
      return newSet
    })
  }

  const getProgramColor = (program: ProgramName) => {
    switch (program) {
      case "GSoC":
        return {
          bg: "bg-yellow-500/20",
          text: "text-yellow-300",
          border: "border-yellow-500/50",
          solid: "bg-yellow-600",
        }
      case "LFX":
        return {
          bg: "bg-blue-500/20",
          text: "text-blue-300",
          border: "border-blue-500/50",
          solid: "bg-blue-600",
        }
      case "SoB":
        return {
          bg: "bg-orange-500/20",
          text: "text-orange-300",
          border: "border-orange-500/50",
          solid: "bg-orange-600",
        }
      case "ESoC":
        return {
          bg: "bg-blue-700/20",
          text: "text-blue-300",
          border: "border-blue-700/50",
          solid: "bg-blue-800",
        }
      default:
        return {
          bg: "bg-gray-500/20",
          text: "text-gray-300",
          border: "border-gray-500/50",
          solid: "bg-gray-600",
        }
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#0F0B18] via-[#1A1528] to-[#271E37]">
      <div className="relative w-full max-w-[95%] mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="mb-8 relative border-b border-[#8A6FA0]/30 pb-8">
          <h1 className="text-3xl md:text-4xl font-bold mb-3">
            <span className="bg-gradient-to-r from-white via-[#B899D6] to-white bg-clip-text text-transparent">
              Compare Organizations
            </span>
          </h1>
          <p className="text-white/70 text-base md:text-lg">
            Select organizations to compare side by side. Choose up to 5
            organizations.
          </p>
        </div>

        {/* Program Filter */}
        <div className="mb-6 bg-[#271E37]/40 backdrop-blur-md border border-[#8A6FA0]/30 rounded-xl p-6">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div>
              <label className="text-sm font-medium text-white/70 mb-2 block">
                Filter by Program (Optional)
              </label>
              <div className="flex flex-wrap items-center gap-3">
                <button
                  onClick={() => handleProgramChange(null)}
                  className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                    selectedProgram === null
                      ? "bg-[#8A6FA0] text-white shadow-lg"
                      : "bg-[#533F67]/50 text-white/70 hover:bg-[#533F67]/70 border border-[#8A6FA0]/30"
                  }`}
                >
                  All Programs
                </button>
                {(["GSoC", "LFX", "SoB", "ESoC"] as ProgramName[]).map(
                  (program) => {
                    const colors = getProgramColor(program)
                    const isSelected = selectedProgram === program
                    return (
                      <button
                        key={program}
                        onClick={() => handleProgramChange(program)}
                        className={`px-4 py-2 rounded-lg text-sm font-medium transition-all border ${
                          isSelected
                            ? `${colors.solid} text-white shadow-lg border-transparent`
                            : `${colors.bg} ${colors.text} ${colors.border} hover:opacity-80`
                        }`}
                      >
                        {program}
                      </button>
                    )
                  }
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Search Bar */}
        <div className="mb-6">
          <div className="relative">
            <input
              type="text"
              placeholder="Search organizations..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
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

        {/* Selected Organizations Bar */}
        {(() => {
          // Get valid selected organizations (only those that exist in current list)
          const validSelectedOrgs = Array.from(selectedForCompare)
            .map((id) => organizations.find((org) => org._id === id))
            .filter((org): org is Organization => org !== undefined)

          const validSelectedCount = validSelectedOrgs.length
          const validSlugs = validSelectedOrgs
            .map((org) => org.slug)
            .filter(
              (slug): slug is string =>
                typeof slug === "string" && slug.trim() !== ""
            )
          const canCompare = validSlugs.length >= 2

          if (validSelectedCount === 0) return null

          return (
            <div className="mb-6 bg-[#271E37]/40 backdrop-blur-md border border-[#8A6FA0]/30 rounded-xl p-4">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <GitCompare className="w-5 h-5 text-[#B899D6]" />
                  <span className="text-white font-semibold">
                    {validSelectedCount} organization
                    {validSelectedCount !== 1 ? "s" : ""} selected
                  </span>
                </div>
                <button
                  onClick={handleCompare}
                  disabled={!canCompare}
                  className="px-6 py-2.5 bg-gradient-to-r from-[#533F67] to-[#8A6FA0] hover:from-[#8A6FA0] hover:to-[#533F67] disabled:from-gray-600 disabled:to-gray-700 disabled:cursor-not-allowed text-white rounded-lg font-semibold transition-all flex items-center gap-2 shadow-lg hover:shadow-xl disabled:hover:shadow-lg"
                >
                  Compare Selected
                  <ArrowRight className="w-5 h-5" />
                </button>
              </div>
              <div className="flex flex-wrap gap-2">
                {validSelectedOrgs.map((org) => (
                  <div
                    key={org._id}
                    className="flex items-center gap-2 px-3 py-1.5 bg-[#8A6FA0]/20 border border-[#8A6FA0]/40 rounded-lg"
                  >
                    {org.image_url && (
                      <Image
                        src={org.image_url}
                        alt={org.name}
                        width={20}
                        height={20}
                        className="w-5 h-5 object-contain rounded"
                        unoptimized
                      />
                    )}
                    <span className="text-white text-sm font-medium">
                      {org.name}
                    </span>
                    <button
                      onClick={() => handleRemoveFromCompare(org._id)}
                      className="text-white/70 hover:text-white transition-colors"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
              {!canCompare && (
                <p className="text-white/60 text-sm mt-2">
                  Select at least 2 organizations to compare
                  {validSelectedCount > 0 &&
                    validSlugs.length < validSelectedCount && (
                      <span className="block mt-1 text-white/50">
                        ({validSelectedCount - validSlugs.length}{" "}
                        organization(s) missing slug)
                      </span>
                    )}
                </p>
              )}
            </div>
          )
        })()}

        {/* Results Count */}
        <div className="mb-6 flex items-center justify-between">
          <div className="px-5 py-3 bg-[#533F67]/50 border border-[#8A6FA0]/30 rounded-xl text-white text-sm font-semibold shadow-lg">
            {loading ? (
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 border-2 border-white/50 border-t-white rounded-full animate-spin"></div>
                <span>Loading...</span>
              </div>
            ) : (
              `${totalResults} organization${totalResults !== 1 ? "s" : ""} found`
            )}
          </div>
        </div>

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

        {/* Organizations Grid */}
        {loading && organizations.length === 0 ? (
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
          <OrganizationGrid
            organizations={organizations}
            onCompareToggle={handleCompareToggle}
            selectedForCompare={selectedForCompare}
          />
        )}
      </div>
    </div>
  )
}

export default function CompareProgramsPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-gradient-to-b from-[#0F0B18] via-[#1A1528] to-[#271E37] flex items-center justify-center">
          <div className="text-center">
            <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-[#8A6FA0]"></div>
            <p className="mt-4 text-white/70">Loading...</p>
          </div>
        </div>
      }
    >
      <CompareProgramsPageContent />
    </Suspense>
  )
}
