"use client"

import { useState } from "react"
import { useOrganizations } from "@/hooks/useOrganizations"
import FilterSidebar from "@/components/FilterSidebar"
import OrganizationGrid from "@/components/OrganizationGrid"
import OrganizationsHeader from "@/components/organizations/OrganizationsHeader"
import MobileFilterDrawer from "@/components/MobileFilterDrawer"
import { SidebarTrigger, useSidebar } from "@/components/ui/sidebar"
import { Search } from "lucide-react"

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
            filterOptions={
              filterOptions || {
                programs: [],
                years: [],
                categories: [],
                technologies: [],
                topics: [],
                contribution_types: [],
                difficulties: [],
                eligibility: [],
                communication_channels: [],
              }
            }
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
                filterOptions={
                  filterOptions || {
                    programs: [],
                    years: [],
                    categories: [],
                    technologies: [],
                    topics: [],
                    contribution_types: [],
                    difficulties: [],
                    eligibility: [],
                    communication_channels: [],
                  }
                }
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
            ) : !loading && organizations.length === 0 ? (
              <div className="flex flex-col items-center justify-center min-h-[70vh] text-center">
                <div className="w-20 h-20 rounded-full bg-zinc-900/50 border border-zinc-800 flex items-center justify-center mb-6">
                  <Search className="w-10 h-10 text-zinc-600" />
                </div>
                <h2 className="text-xl font-semibold text-white mb-2">
                  No organizations found
                </h2>
                <p className="text-zinc-500 max-w-sm text-center leading-relaxed">
                  We couldn&apos;t find any organizations matching your filters.
                  Try adjusting your search criteria.
                </p>
                <button
                  onClick={handleClearAll}
                  className="mt-8 px-8 py-2.5 bg-white text-black text-sm font-medium rounded-full hover:bg-zinc-200 transition-colors"
                >
                  Clear All Filters
                </button>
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
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
