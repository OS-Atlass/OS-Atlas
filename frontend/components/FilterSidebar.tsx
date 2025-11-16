"use client"

import { useState } from "react"

type ProgramName = "GSoC" | "LFX" | "SoB" | "ESoC"

interface FilterSidebarProps {
  filterOptions: {
    programs: string[]
    years: number[]
    categories: string[]
    technologies: string[]
    topics: string[]
    contribution_types?: string[]
    difficulties?: string[]
    eligibility?: string[]
    communication_channels?: string[]
  }
  selectedPrograms: ProgramName[]
  selectedYears: number[]
  selectedCategories: string[]
  selectedTechnologies: string[]
  selectedTopics: string[]
  selectedContributionTypes: string[]
  selectedDifficulties: string[]
  selectedEligibility: string[]
  selectedCommunicationChannels: string[]
  minScore: number | null
  isProgramFromURL?: boolean
  onProgramToggle: (program: ProgramName) => void
  onYearToggle: (year: number) => void
  onCategoryToggle: (category: string) => void
  onTechnologyToggle: (technology: string) => void
  onTopicToggle: (topic: string) => void
  onContributionTypeToggle: (type: string) => void
  onDifficultyToggle: (difficulty: string) => void
  onEligibilityToggle: (eligibility: string) => void
  onCommunicationChannelToggle: (channel: string) => void
  onMinScoreChange: (score: number | null) => void
  onClearAll: () => void
}

export default function FilterSidebar({
  filterOptions,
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
  isProgramFromURL = false,
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  onProgramToggle: _,
  onYearToggle,
  onCategoryToggle,
  onTechnologyToggle,
  onTopicToggle,
  onContributionTypeToggle,
  onDifficultyToggle,
  onEligibilityToggle,
  onCommunicationChannelToggle,
  onMinScoreChange,
  onClearAll,
}: FilterSidebarProps) {
  const [yearSearch, setYearSearch] = useState("")
  const [categorySearch, setCategorySearch] = useState("")
  const [technologySearch, setTechnologySearch] = useState("")
  const [topicSearch, setTopicSearch] = useState("")
  const [contributionTypeSearch, setContributionTypeSearch] = useState("")
  const [communicationChannelSearch, setCommunicationChannelSearch] =
    useState("")

  const allContributionTypes = filterOptions.contribution_types || []

  // Sections expand/collapse state
  const [expandedSections, setExpandedSections] = useState({
    years: false,
    categories: false,
    technologies: false,
    topics: false,
    contributionTypes: false,
    difficulty: false,
    eligibility: false,
    communicationChannels: false,
    beginnerScore: false,
  })

  const toggleSection = (section: keyof typeof expandedSections) => {
    setExpandedSections((prev) => ({ ...prev, [section]: !prev[section] }))
  }

  // Get unique values from filterOptions
  const allYears = filterOptions.years || []
  const allCategories = filterOptions.categories || []
  const allTechnologies = filterOptions.technologies || []
  const allTopics = filterOptions.topics || []
  const allDifficulties = filterOptions.difficulties || []
  const allEligibility = filterOptions.eligibility || []
  const allCommunicationChannels = filterOptions.communication_channels || []

  const filteredYears = allYears.filter((y) =>
    y.toString().includes(yearSearch)
  )
  const filteredCategories = allCategories.filter((c) =>
    c.toLowerCase().includes(categorySearch.toLowerCase())
  )
  const filteredTechnologies = allTechnologies.filter((t) =>
    t.toLowerCase().includes(technologySearch.toLowerCase())
  )
  const filteredTopics = allTopics.filter((t) =>
    t.toLowerCase().includes(topicSearch.toLowerCase())
  )
  const filteredContributionTypes = allContributionTypes.filter((t) =>
    t.toLowerCase().includes(contributionTypeSearch.toLowerCase())
  )
  const filteredCommunicationChannels = allCommunicationChannels.filter((c) =>
    c.toLowerCase().includes(communicationChannelSearch.toLowerCase())
  )

  // Don't count program filter if it came from URL
  const hasActiveFilters =
    (!isProgramFromURL && selectedPrograms.length > 0) ||
    selectedYears.length > 0 ||
    selectedCategories.length > 0 ||
    selectedTechnologies.length > 0 ||
    selectedTopics.length > 0 ||
    selectedContributionTypes.length > 0 ||
    selectedDifficulties.length > 0 ||
    selectedEligibility.length > 0 ||
    selectedCommunicationChannels.length > 0 ||
    minScore !== null

  const renderFilterSection = <T extends string | number>(
    title: string,
    sectionKey: keyof typeof expandedSections,
    items: T[],
    selectedItems: T[],
    onToggle: (item: T) => void,
    searchValue: string,
    onSearchChange: (value: string) => void,
    emptyMessage = "No options available",
    originalItemsLength?: number
  ) => {
    // Use originalItemsLength if provided, otherwise fall back to items.length
    // This ensures the search bar doesn't disappear when filtering reduces results
    const shouldShowSearch =
      originalItemsLength !== undefined
        ? originalItemsLength > 5
        : items.length > 5

    return (
      <div className="mb-6 pb-6 border-b border-[#8A6FA0]/20 last:border-0 last:pb-0 last:mb-0">
        <button
          onClick={() => toggleSection(sectionKey)}
          className="w-full flex items-center justify-between text-sm font-semibold text-white mb-3 hover:text-[#B899D6] transition-colors"
        >
          <span className="flex items-center gap-2">
            <span>{title}</span>
            {selectedItems.length > 0 && (
              <span className="px-2 py-0.5 text-xs font-medium bg-[#8A6FA0]/30 text-[#B899D6] border border-[#8A6FA0]/50 rounded-full">
                {selectedItems.length}
              </span>
            )}
          </span>
          <svg
            className={`w-4 h-4 transition-transform ${expandedSections[sectionKey] ? "rotate-180" : ""}`}
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M19 9l-7 7-7-7"
            />
          </svg>
        </button>

        {expandedSections[sectionKey] && (
          <>
            {shouldShowSearch && (
              <div className="relative mb-3">
                <input
                  type="text"
                  value={searchValue}
                  onChange={(e) => onSearchChange(e.target.value)}
                  placeholder="Search..."
                  className="w-full px-3 py-2 text-sm border border-[#8A6FA0]/30 rounded-lg bg-[#271E37]/40 backdrop-blur-sm text-white placeholder:text-white/50 focus:outline-none focus:ring-2 focus:ring-[#8A6FA0]/50 focus:border-[#8A6FA0]/50 transition-all"
                  autoComplete="off"
                />
              </div>
            )}

            <div className="space-y-1 max-h-64 overflow-y-auto">
              {items.length === 0 ? (
                <p className="text-sm text-white/50 italic">{emptyMessage}</p>
              ) : (
                items.map((item) => (
                  <label
                    key={item}
                    className="flex items-center space-x-2 cursor-pointer hover:bg-[#271E37]/60 rounded-lg px-2 py-1.5 transition-colors"
                  >
                    <input
                      type="checkbox"
                      checked={selectedItems.includes(item)}
                      onChange={() => onToggle(item)}
                      className="w-4 h-4 text-[#8A6FA0] border-[#8A6FA0]/50 rounded focus:ring-2 focus:ring-[#8A6FA0]/50 transition-all"
                    />
                    <span className="text-sm text-white/90">{item}</span>
                  </label>
                ))
              )}
            </div>
          </>
        )}
      </div>
    )
  }

  return (
    <div className="bg-[#271E37]/40 backdrop-blur-md rounded-2xl border border-[#8A6FA0]/30 p-6 shadow-lg max-h-[calc(100vh-5rem)] overflow-hidden flex flex-col w-full">
      {/* Title - Fixed */}
      <div className="mb-6 flex-shrink-0">
        <h2 className="text-xl font-bold text-white mb-1">Filters</h2>
        <p className="text-sm text-white/70">Refine your search</p>
      </div>

      {/* Clear all filters button - Fixed */}
      {hasActiveFilters && (
        <button
          onClick={onClearAll}
          className="w-full mb-6 px-4 py-2.5 text-sm font-medium text-white bg-[#533F67]/50 hover:bg-[#533F67]/70 border border-[#8A6FA0]/30 rounded-lg transition-colors flex-shrink-0"
        >
          Clear all filters
        </button>
      )}

      {/* Scrollable Content */}
      <div
        className="flex-1 overflow-y-auto pr-2 -mr-2 custom-scrollbar"
        style={{ scrollbarWidth: "thin", scrollbarColor: "#8A6FA0 #271E37" }}
      >
        {/* Years Section */}
        {renderFilterSection(
          "Years",
          "years",
          filteredYears,
          selectedYears,
          onYearToggle,
          yearSearch,
          setYearSearch,
          "No years available",
          allYears.length
        )}

        {/* Contribution Type Section */}
        {allContributionTypes.length > 0 && (
          <div className="mb-6 pb-6 border-b border-[#8A6FA0]/20">
            <button
              onClick={() => toggleSection("contributionTypes")}
              className="w-full flex items-center justify-between text-sm font-semibold text-white mb-3 hover:text-[#B899D6] transition-colors"
            >
              <span className="flex items-center gap-2">
                <span>Contribution Type</span>
                {selectedContributionTypes.length > 0 && (
                  <span className="px-2 py-0.5 text-xs font-medium bg-[#8A6FA0]/30 text-[#B899D6] border border-[#8A6FA0]/50 rounded-full">
                    {selectedContributionTypes.length}
                  </span>
                )}
              </span>
              <svg
                className={`w-4 h-4 transition-transform ${expandedSections.contributionTypes ? "rotate-180" : ""}`}
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M19 9l-7 7-7-7"
                />
              </svg>
            </button>

            {expandedSections.contributionTypes && (
              <>
                {allContributionTypes.length > 5 && (
                  <div className="relative mb-3">
                    <input
                      type="text"
                      value={contributionTypeSearch}
                      onChange={(e) =>
                        setContributionTypeSearch(e.target.value)
                      }
                      placeholder="Search..."
                      className="w-full px-3 py-2 text-sm border border-[#8A6FA0]/30 rounded-lg bg-[#271E37]/40 backdrop-blur-sm text-white placeholder:text-white/50 focus:outline-none focus:ring-2 focus:ring-[#8A6FA0]/50 focus:border-[#8A6FA0]/50 transition-all"
                      autoComplete="off"
                    />
                  </div>
                )}

                <div className="space-y-1 max-h-64 overflow-y-auto">
                  {filteredContributionTypes.map((type) => (
                    <label
                      key={type}
                      className="flex items-center space-x-2 cursor-pointer hover:bg-[#271E37]/60 rounded-lg px-2 py-1.5 transition-colors"
                    >
                      <input
                        type="checkbox"
                        checked={selectedContributionTypes.includes(type)}
                        onChange={() => onContributionTypeToggle(type)}
                        className="w-4 h-4 text-[#8A6FA0] border-[#8A6FA0]/50 rounded focus:ring-2 focus:ring-[#8A6FA0]/50 transition-all"
                      />
                      <span className="text-sm text-white/90">{type}</span>
                    </label>
                  ))}
                </div>
              </>
            )}
          </div>
        )}

        {/* Difficulty Section */}
        {allDifficulties.length > 0 && (
          <div className="mb-6 pb-6 border-b border-[#8A6FA0]/20">
            <button
              onClick={() => toggleSection("difficulty")}
              className="w-full flex items-center justify-between text-sm font-semibold text-white mb-3 hover:text-[#B899D6] transition-colors"
            >
              <span className="flex items-center gap-2">
                <span>Difficulty Level</span>
                {selectedDifficulties.length > 0 && (
                  <span className="px-2 py-0.5 text-xs font-medium bg-[#8A6FA0]/30 text-[#B899D6] border border-[#8A6FA0]/50 rounded-full">
                    {selectedDifficulties.length}
                  </span>
                )}
              </span>
              <svg
                className={`w-4 h-4 transition-transform ${expandedSections.difficulty ? "rotate-180" : ""}`}
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M19 9l-7 7-7-7"
                />
              </svg>
            </button>

            {expandedSections.difficulty && (
              <div className="space-y-1">
                {allDifficulties.map((difficulty) => (
                  <label
                    key={difficulty}
                    className="flex items-center space-x-2 cursor-pointer hover:bg-[#271E37]/60 rounded-lg px-2 py-1.5 transition-colors"
                  >
                    <input
                      type="checkbox"
                      checked={selectedDifficulties.includes(difficulty)}
                      onChange={() => onDifficultyToggle(difficulty)}
                      className="w-4 h-4 text-[#8A6FA0] border-[#8A6FA0]/50 rounded focus:ring-2 focus:ring-[#8A6FA0]/50 transition-all"
                    />
                    <span className="text-sm text-white/90">{difficulty}</span>
                  </label>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Eligibility Section */}
        {allEligibility.length > 0 && (
          <div className="mb-6 pb-6 border-b border-[#8A6FA0]/20">
            <button
              onClick={() => toggleSection("eligibility")}
              className="w-full flex items-center justify-between text-sm font-semibold text-white mb-3 hover:text-[#B899D6] transition-colors"
            >
              <span className="flex items-center gap-2">
                <span>Eligibility</span>
                {selectedEligibility.length > 0 && (
                  <span className="px-2 py-0.5 text-xs font-medium bg-[#8A6FA0]/30 text-[#B899D6] border border-[#8A6FA0]/50 rounded-full">
                    {selectedEligibility.length}
                  </span>
                )}
              </span>
              <svg
                className={`w-4 h-4 transition-transform ${expandedSections.eligibility ? "rotate-180" : ""}`}
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M19 9l-7 7-7-7"
                />
              </svg>
            </button>

            {expandedSections.eligibility && (
              <div className="space-y-1">
                {allEligibility.map((option) => (
                  <label
                    key={option}
                    className="flex items-center space-x-2 cursor-pointer hover:bg-[#271E37]/60 rounded-lg px-2 py-1.5 transition-colors"
                  >
                    <input
                      type="checkbox"
                      checked={selectedEligibility.includes(option)}
                      onChange={() => onEligibilityToggle(option)}
                      className="w-4 h-4 text-[#8A6FA0] border-[#8A6FA0]/50 rounded focus:ring-2 focus:ring-[#8A6FA0]/50 transition-all"
                    />
                    <span className="text-sm text-white/90">{option}</span>
                  </label>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Communication Channels Section */}
        {allCommunicationChannels.length > 0 && (
          <div className="mb-6 pb-6 border-b border-[#8A6FA0]/20">
            <button
              onClick={() => toggleSection("communicationChannels")}
              className="w-full flex items-center justify-between text-sm font-semibold text-white mb-3 hover:text-[#B899D6] transition-colors"
            >
              <span className="flex items-center gap-2">
                <span>Communication Channels</span>
                {selectedCommunicationChannels.length > 0 && (
                  <span className="px-2 py-0.5 text-xs font-medium bg-[#8A6FA0]/30 text-[#B899D6] border border-[#8A6FA0]/50 rounded-full">
                    {selectedCommunicationChannels.length}
                  </span>
                )}
              </span>
              <svg
                className={`w-4 h-4 transition-transform ${expandedSections.communicationChannels ? "rotate-180" : ""}`}
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M19 9l-7 7-7-7"
                />
              </svg>
            </button>

            {expandedSections.communicationChannels && (
              <>
                {allCommunicationChannels.length > 5 && (
                  <div className="relative mb-3">
                    <input
                      type="text"
                      value={communicationChannelSearch}
                      onChange={(e) =>
                        setCommunicationChannelSearch(e.target.value)
                      }
                      placeholder="Search..."
                      className="w-full px-3 py-2 text-sm border border-[#8A6FA0]/30 rounded-lg bg-[#271E37]/40 backdrop-blur-sm text-white placeholder:text-white/50 focus:outline-none focus:ring-2 focus:ring-[#8A6FA0]/50 focus:border-[#8A6FA0]/50 transition-all"
                      autoComplete="off"
                    />
                  </div>
                )}

                <div className="space-y-1 max-h-64 overflow-y-auto">
                  {filteredCommunicationChannels.map((channel) => (
                    <label
                      key={channel}
                      className="flex items-center space-x-2 cursor-pointer hover:bg-[#271E37]/60 rounded-lg px-2 py-1.5 transition-colors"
                    >
                      <input
                        type="checkbox"
                        checked={selectedCommunicationChannels.includes(
                          channel
                        )}
                        onChange={() => onCommunicationChannelToggle(channel)}
                        className="w-4 h-4 text-[#8A6FA0] border-[#8A6FA0]/50 rounded focus:ring-2 focus:ring-[#8A6FA0]/50 transition-all"
                      />
                      <span className="text-sm text-white/90">{channel}</span>
                    </label>
                  ))}
                </div>
              </>
            )}
          </div>
        )}

        {/* Beginner-Friendly Score Section */}
        <div className="mb-6 pb-6 border-b border-[#8A6FA0]/20 last:border-0 last:pb-0 last:mb-0">
          <button
            onClick={() => toggleSection("beginnerScore")}
            className="w-full flex items-center justify-between text-sm font-semibold text-white mb-3 hover:text-[#B899D6] transition-colors"
          >
            <span className="flex items-center gap-2">
              <span>Minimum Beginner Score</span>
              {minScore !== null && (
                <span className="px-2 py-0.5 text-xs font-medium bg-[#8A6FA0]/30 text-[#B899D6] border border-[#8A6FA0]/50 rounded-full">
                  {minScore}+
                </span>
              )}
            </span>
            <svg
              className={`w-4 h-4 transition-transform ${expandedSections.beginnerScore ? "rotate-180" : ""}`}
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M19 9l-7 7-7-7"
              />
            </svg>
          </button>

          {expandedSections.beginnerScore && (
            <div className="space-y-3">
              <div className="flex items-center justify-between text-xs text-white/60">
                <span>1 (Any)</span>
                <span>5 (Best)</span>
              </div>
              <input
                type="range"
                min="1"
                max="5"
                value={minScore || 1}
                onChange={(e) => onMinScoreChange(parseInt(e.target.value))}
                className="w-full h-2 bg-[#271E37]/60 rounded-lg appearance-none cursor-pointer accent-[#8A6FA0]"
              />
              <div className="text-center">
                <span className="text-sm font-semibold text-white">
                  {minScore ? `${minScore}+ ⭐` : "Any"}
                </span>
              </div>
              {minScore && (
                <button
                  onClick={() => onMinScoreChange(null)}
                  className="w-full text-xs text-[#B899D6] hover:text-white font-medium hover:underline transition-colors"
                >
                  Clear
                </button>
              )}
            </div>
          )}
        </div>

        {/* Categories Section */}
        {renderFilterSection(
          "Categories",
          "categories",
          filteredCategories,
          selectedCategories,
          onCategoryToggle,
          categorySearch,
          setCategorySearch,
          "No categories available",
          allCategories.length
        )}

        {/* Technologies Section */}
        {renderFilterSection(
          "Technologies",
          "technologies",
          filteredTechnologies,
          selectedTechnologies,
          onTechnologyToggle,
          technologySearch,
          setTechnologySearch,
          "No technologies available",
          allTechnologies.length
        )}

        {/* Topics Section */}
        {renderFilterSection(
          "Topics",
          "topics",
          filteredTopics,
          selectedTopics,
          onTopicToggle,
          topicSearch,
          setTopicSearch,
          "No topics available",
          allTopics.length
        )}
      </div>
    </div>
  )
}
