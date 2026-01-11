"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { useOrganizations } from "@/hooks/useOrganizations"
import FilterSidebar from "@/components/FilterSidebar"
import OrganizationGrid from "@/components/OrganizationGrid"
import OrganizationsHeader from "@/components/organizations/OrganizationsHeader"
import MobileFilterDrawer from "@/components/MobileFilterDrawer"
import { Navbar } from "../components/Navbar"
import { Footer } from "../components/Footer"
import { CompassLoader } from "@/components/ui/compass-loader"
import { AnimatePresence, motion } from "framer-motion"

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

  const router = useRouter()
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid")
  const [isMobileFiltersOpen, setIsMobileFiltersOpen] = useState(false)
  const [isNavigating, setIsNavigating] = useState(false)

  // Handle navigation to organization
  const handleOrgClick = (slug: string) => {
    setIsNavigating(true)
    router.push(`/landing/organizations/${slug}`)
  }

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
    <div className="min-h-screen bg-black relative selection:bg-cyan-500/30 font-sans">
      {/* Loading Overlay */}
      <AnimatePresence mode="wait">
        {(loading || isNavigating) && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-black/60 backdrop-blur-md"
          >
            <CompassLoader size={100} />
            <motion.p
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              className="mt-6 text-cyan-400 font-bold tracking-widest uppercase text-sm"
            >
              {isNavigating
                ? "Loading Organization..."
                : "Searching OS Atlas..."}
            </motion.p>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Background Elements */}
      <div className="fixed inset-0 z-0 pointer-events-none">
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#80808012_1px,transparent_1px),linear-gradient(to_bottom,#80808012_1px,transparent_1px)] bg-[size:40px_40px]" />
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[1000px] h-[600px] bg-cyan-500/10 blur-[120px] rounded-full opacity-50" />
        <div className="absolute bottom-0 right-0 w-[500px] h-[500px] bg-purple-500/5 blur-[100px] rounded-full opacity-30" />
      </div>

      {/* Content */}
      <div className="relative z-10 flex flex-col min-h-screen">
        <Navbar />

        <main className="flex-1 w-full px-4 md:px-6 lg:px-8 pt-32 pb-20">
          {/* Page Header */}
          <div className="mb-12 text-center max-w-3xl mx-auto">
            <h1 className="text-4xl md:text-5xl font-black text-white tracking-tight mb-4 uppercase">
              Explore <span className="text-cyan-400">Organizations</span>
            </h1>
            <p className="text-zinc-400 text-lg md:text-xl leading-relaxed">
              Discover and compare open source programs that match your skills
              and interests. Filter by technology, difficulty, and more.
            </p>
          </div>

          {/* Controls & Layout */}
          <div className="flex flex-col gap-6">
            <OrganizationsHeader
              searchQuery={searchQuery}
              onSearchChange={setSearchQuery}
              viewMode={viewMode}
              onViewModeChange={setViewMode}
              onMobileFilterOpen={() => setIsMobileFiltersOpen(true)}
              activeFilterCount={activeFilterCount}
              selectedPrograms={selectedPrograms}
              onProgramToggle={handleProgramToggle}
              totalResults={totalResults}
              className="mb-10"
            />

            <div className="flex flex-col lg:flex-row gap-8 items-start">
              {/* Desktop Sidebar */}
              <div className="hidden lg:block w-80 flex-shrink-0">
                <div className="sticky top-48 h-[calc(100vh-14rem)] overflow-y-auto scrollbar-thin scrollbar-thumb-zinc-800 scrollbar-track-transparent rounded-2xl border border-zinc-800/50 bg-zinc-900/30 backdrop-blur-xl">
                  <div className="p-4">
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
                      selectedCommunicationChannels={
                        selectedCommunicationChannels
                      }
                      minScore={minScore}
                      onProgramToggle={handleProgramToggle}
                      onYearToggle={onYearToggle}
                      onCategoryToggle={onCategoryToggle}
                      onTechnologyToggle={onTechnologyToggle}
                      onTopicToggle={onTopicToggle}
                      onContributionTypeToggle={onContributionTypeToggle}
                      onDifficultyToggle={onDifficultyToggle}
                      onEligibilityToggle={onEligibilityToggle}
                      onCommunicationChannelToggle={
                        onCommunicationChannelToggle
                      }
                      onMinScoreChange={onMinScoreChange}
                      onClearAll={handleClearAll}
                      totalResults={totalResults}
                    />
                  </div>
                </div>
              </div>

              {/* Main Grid */}
              <div className="flex-1 w-full min-w-0">
                <MobileFilterDrawer
                  open={isMobileFiltersOpen}
                  onOpenChange={setIsMobileFiltersOpen}
                  showTrigger={false}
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

                {loading && organizations.length === 0 ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {[...Array(6)].map((_, i) => (
                      <div
                        key={i}
                        className="h-64 bg-zinc-900/30 rounded-2xl animate-pulse border border-zinc-800/50"
                      />
                    ))}
                  </div>
                ) : (
                  <>
                    <OrganizationGrid
                      organizations={organizations.filter(
                        (org) => org.name && org.name !== "Unnamed Organization"
                      )}
                      onOrgClick={handleOrgClick}
                      sidebarCollapsed={false}
                      viewMode={viewMode}
                    />

                    {hasMore && (
                      <div className="mt-12 flex justify-center">
                        <button
                          onClick={handleLoadMore}
                          disabled={loading}
                          className="px-8 py-4 bg-zinc-900 border border-zinc-800 rounded-xl font-bold text-white hover:bg-zinc-800 transition-all hover:scale-105 active:scale-95 disabled:opacity-50 disabled:hover:scale-100 hover:border-cyan-500/30 shadow-lg hover:shadow-cyan-500/20"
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
        </main>

        <Footer />
      </div>
    </div>
  )
}
