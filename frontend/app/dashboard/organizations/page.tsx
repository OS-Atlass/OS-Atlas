"use client"

import { useState } from "react"
import { useOrganizations } from "@/hooks/useOrganizations"
import FilterSidebar from "@/components/FilterSidebar"
import OrganizationGrid from "@/components/OrganizationGrid"
import OrganizationsHeader from "@/components/organizations/OrganizationsHeader"
import MobileFilterDrawer from "@/components/MobileFilterDrawer"
import { SidebarTrigger, useSidebar } from "@/components/ui/sidebar"

export default function OrganizationsPage() {
  const {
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

    // Compare
    selectedForCompare,
    handleCompareToggle,
  } = useOrganizations()

  const [viewMode, setViewMode] = useState<"grid" | "list">("grid")
  const [isMobileFiltersOpen, setIsMobileFiltersOpen] = useState(false)
  const { state: sidebarState } = useSidebar()


  const activeFilterCount =
    selectedYears.length +
    selectedCategories.length +
    selectedTechnologies.length +
    selectedTopics.length +
    selectedContributionTypes.length +
    selectedDifficulties.length +
    selectedEligibility.length +
    selectedCommunicationChannels.length +
    (minScore !== null ? 1 : 0)

  return (
    <div className="flex h-full bg-black min-h-screen">
      {/* Desktop Sidebar */}
      <div className="hidden lg:block w-80 border-r border-zinc-800 bg-black/50 backdrop-blur-xl h-[calc(100vh-4rem)] sticky top-16 overflow-y-auto scrollbar-thin scrollbar-thumb-zinc-800 scrollbar-track-transparent">
        <div className="p-6">
          <FilterSidebar
            filterOptions={filterOptions || {
              programs: [],
              years: [],
              categories: [],
              technologies: [],
              topics: [],
              contribution_types: [],
              difficulties: [],
              eligibility: [],
              communication_channels: []
            }}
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
            onProgramToggle={handleProgramToggle}
            onYearToggle={onYearToggle}
            onCategoryToggle={onCategoryToggle}
            onTechnologyToggle={onTechnologyToggle}
            onTopicToggle={onTopicToggle}
            onContributionTypeToggle={onContributionTypeToggle}
            onDifficultyToggle={onDifficultyToggle}
            onEligibilityToggle={onEligibilityToggle}
            onCommunicationChannelToggle={onCommunicationChannelToggle}
            onMinScoreChange={onMinScoreChange}
            onClearAll={handleClearAll}
            totalResults={totalResults}

          />
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <div className="flex-1 px-4 sm:px-6 lg:px-8 pb-4 sm:pb-6 lg:pb-8 pt-0">
          <div className="w-full max-w-none">
            <div className="flex items-center gap-4 mb-6 lg:hidden">
              <SidebarTrigger />
              <MobileFilterDrawer
                open={isMobileFiltersOpen}
                onOpenChange={setIsMobileFiltersOpen}
                activeFilterCount={activeFilterCount}
                filterOptions={filterOptions || {
                  programs: [],
                  years: [],
                  categories: [],
                  technologies: [],
                  topics: [],
                  contribution_types: [],
                  difficulties: [],
                  eligibility: [],
                  communication_channels: []
                }}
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
                onProgramToggle={handleProgramToggle}
                onYearToggle={onYearToggle}
                onCategoryToggle={onCategoryToggle}
                onTechnologyToggle={onTechnologyToggle}
                onTopicToggle={onTopicToggle}
                onContributionTypeToggle={onContributionTypeToggle}
                onDifficultyToggle={onDifficultyToggle}
                onEligibilityToggle={onEligibilityToggle}
                onCommunicationChannelToggle={onCommunicationChannelToggle}
                onMinScoreChange={onMinScoreChange}
                onClearAll={handleClearAll}
                totalResults={totalResults}

              />
            </div>

            <OrganizationsHeader
              searchQuery={searchQuery}
              onSearchChange={setSearchQuery}

              viewMode={viewMode}
              onViewModeChange={setViewMode}
              onMobileFilterOpen={() => setIsMobileFiltersOpen(true)}
              activeFilterCount={activeFilterCount}
              selectedPrograms={selectedPrograms}
              onProgramToggle={handleProgramToggle}
              selectedForCompare={selectedForCompare}
              totalResults={totalResults}
            />

            {loading && organizations.length === 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {[...Array(6)].map((_, i) => (
                  <div
                    key={i}
                    className="h-64 bg-zinc-900/50 rounded-2xl animate-pulse border border-zinc-800"
                  />
                ))}
              </div>
            ) : (
              <>
                <OrganizationGrid
                  organizations={organizations.filter(
                    (org) => org.name && org.name !== "Unnamed Organization"
                  )}
                  onCompareToggle={handleCompareToggle}
                  selectedForCompare={selectedForCompare}
                  sidebarCollapsed={sidebarState === "collapsed"}
                  viewMode={viewMode}
                />

                {hasMore && (
                  <div className="mt-12 flex justify-center pb-8">
                    <button
                      onClick={handleLoadMore}
                      disabled={loading}
                      className="px-8 py-3 bg-zinc-900 border border-zinc-800 rounded-xl font-bold text-white hover:bg-zinc-800 transition-all hover:scale-105 active:scale-95 disabled:opacity-50 disabled:hover:scale-100"
                    >
                      {loading ? "Loading..." : "Load More Organizations"}
                    </button>
                  </div>
                )}

                {!loading && organizations.length === 0 && (
                  <div className="text-center py-20">
                    <div className="w-20 h-20 bg-zinc-900/50 rounded-full flex items-center justify-center mx-auto mb-6 border border-zinc-800">
                      <span className="text-4xl">🔍</span>
                    </div>
                    <h3 className="text-2xl font-bold text-white mb-2">
                      No organizations found
                    </h3>
                    <p className="text-zinc-400 max-w-md mx-auto">
                      We couldn&apos;t find any organizations matching your criteria. Try
                      adjusting your filters or search query.
                    </p>
                    <button
                      onClick={handleClearAll}
                      className="mt-6 px-6 py-2 bg-purple-600 hover:bg-purple-500 text-white rounded-lg font-medium transition-colors"
                    >
                      Clear all filters
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
