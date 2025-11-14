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
  onProgramToggle,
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
  const [programSearch, setProgramSearch] = useState("")
  const [yearSearch, setYearSearch] = useState("")
  const [categorySearch, setCategorySearch] = useState("")
  const [technologySearch, setTechnologySearch] = useState("")
  const [topicSearch, setTopicSearch] = useState("")
  const [contributionTypeSearch, setContributionTypeSearch] = useState("")
  const [communicationChannelSearch, setCommunicationChannelSearch] =
    useState("")

  // Sections expand/collapse state
  const [expandedSections, setExpandedSections] = useState({
    programs: true,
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
  const allPrograms: ProgramName[] = ["GSoC", "LFX", "SoB", "ESoC"]
  const allYears = filterOptions.years || []
  const allCategories = filterOptions.categories || []
  const allTechnologies = filterOptions.technologies || []
  const allTopics = filterOptions.topics || []
  const allContributionTypes = filterOptions.contribution_types || []
  const allDifficulties = filterOptions.difficulties || []
  const allEligibility = filterOptions.eligibility || []
  const allCommunicationChannels = filterOptions.communication_channels || []

  const filteredPrograms = allPrograms.filter((p) =>
    p.toLowerCase().includes(programSearch.toLowerCase())
  )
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

  const hasActiveFilters =
    selectedPrograms.length > 0 ||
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
    emptyMessage = "No options available"
  ) => (
    <div className="mb-5 border-b border-border/50 pb-5 last:border-0">
      <button
        onClick={() => toggleSection(sectionKey)}
        className="w-full flex items-center justify-between text-sm font-bold text-foreground mb-3 hover:text-orange-600 dark:hover:text-orange-400 transition-colors group"
      >
        <span className="flex items-center gap-2">
          <span>{title}</span>
          {selectedItems.length > 0 && (
            <span className="px-2 py-0.5 text-xs font-semibold bg-orange-500/20 text-orange-700 dark:text-orange-300 rounded-full">
              {selectedItems.length}
            </span>
          )}
        </span>
        <span className="text-xs group-hover:scale-110 transition-transform">
          {expandedSections[sectionKey] ? "▼" : "▶"}
        </span>
      </button>

      {expandedSections[sectionKey] && (
        <>
          {items.length > 5 && (
            <div className="relative mb-3">
              <input
                type="text"
                value={searchValue}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder="Search..."
                className="w-full px-3 py-2 text-xs border-2 border-border/50 rounded-xl bg-background/80 backdrop-blur-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-orange-500/50 focus:border-orange-500/50 transition-all"
              />
            </div>
          )}

          <div className="space-y-1.5 max-h-48 overflow-y-auto custom-scrollbar">
            {items.length === 0 ? (
              <p className="text-xs text-muted-foreground italic px-2">
                {emptyMessage}
              </p>
            ) : (
              items.map((item) => (
                <label
                  key={item}
                  className="flex items-center space-x-2.5 cursor-pointer hover:bg-accent/50 rounded-lg px-2.5 py-1.5 transition-colors group/item"
                >
                  <input
                    type="checkbox"
                    checked={selectedItems.includes(item)}
                    onChange={() => onToggle(item)}
                    className="w-4 h-4 text-primary border-2 border-border rounded focus:ring-2 focus:ring-orange-500/50 transition-all group-hover/item:border-orange-500/50"
                  />
                  <span className="text-xs text-foreground font-medium group-hover/item:text-orange-600 dark:group-hover/item:text-orange-400 transition-colors">
                    {item}
                  </span>
                </label>
              ))
            )}
          </div>
        </>
      )}
    </div>
  )

  return (
    <div className="w-72 bg-background/80 backdrop-blur-sm p-5 h-screen overflow-y-auto sticky top-0 border-r border-border/50 shadow-sm">
      {/* Title */}
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-foreground mb-1">
          Filters
        </h2>
        <p className="text-xs text-muted-foreground">
          Refine your search
        </p>
      </div>

      {/* Clear all filters button */}
      {hasActiveFilters && (
        <button
          onClick={onClearAll}
          className="w-full mb-5 px-4 py-2.5 text-sm font-semibold text-orange-600 dark:text-orange-400 border-2 border-orange-600/50 dark:border-orange-400/50 rounded-xl hover:bg-gradient-to-r hover:from-orange-50 hover:to-orange-100 dark:hover:from-orange-900/20 dark:hover:to-orange-800/20 transition-all duration-200 shadow-sm hover:shadow-md"
        >
          Clear all filters
        </button>
      )}

      {/* Programs Section */}
      {renderFilterSection(
        "Programs",
        "programs",
        filteredPrograms,
        selectedPrograms,
        onProgramToggle,
        programSearch,
        setProgramSearch
      )}

      {/* Years Section */}
      {renderFilterSection(
        "Years",
        "years",
        filteredYears,
        selectedYears,
        onYearToggle,
        yearSearch,
        setYearSearch,
        "No years available"
      )}

      {/* Contribution Type Section */}
      {allContributionTypes.length > 0 && (
        <div className="mb-5 border-b border-border/50 pb-5">
          <button
            onClick={() => toggleSection("contributionTypes")}
            className="w-full flex items-center justify-between text-sm font-bold text-foreground mb-3 hover:text-orange-600 dark:hover:text-orange-400 transition-colors group"
          >
            <span className="flex items-center gap-2">
              <span>Contribution Type</span>
              {selectedContributionTypes.length > 0 && (
                <span className="px-2 py-0.5 text-xs font-semibold bg-orange-500/20 text-orange-700 dark:text-orange-300 rounded-full">
                  {selectedContributionTypes.length}
                </span>
              )}
            </span>
            <span className="text-xs group-hover:scale-110 transition-transform">
              {expandedSections.contributionTypes ? "▼" : "▶"}
            </span>
          </button>

          {expandedSections.contributionTypes && (
            <>
              {allContributionTypes.length > 5 && (
                <div className="relative mb-3">
                  <input
                    type="text"
                    value={contributionTypeSearch}
                    onChange={(e) => setContributionTypeSearch(e.target.value)}
                    placeholder="Search..."
                    className="w-full px-3 py-2 text-xs border-2 border-border/50 rounded-xl bg-background/80 backdrop-blur-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-orange-500/50 focus:border-orange-500/50 transition-all"
                  />
                </div>
              )}

              <div className="space-y-1.5 max-h-48 overflow-y-auto custom-scrollbar">
                {filteredContributionTypes.map((type) => (
                  <label
                    key={type}
                    className="flex items-center space-x-2.5 cursor-pointer hover:bg-accent/50 rounded-lg px-2.5 py-1.5 transition-colors group/item"
                  >
                    <input
                      type="checkbox"
                      checked={selectedContributionTypes.includes(type)}
                      onChange={() => onContributionTypeToggle(type)}
                      className="w-4 h-4 text-primary border-2 border-border rounded focus:ring-2 focus:ring-orange-500/50 transition-all group-hover/item:border-orange-500/50"
                    />
                    <span className="text-xs text-foreground font-medium group-hover/item:text-orange-600 dark:group-hover/item:text-orange-400 transition-colors">
                      {type}
                    </span>
                  </label>
                ))}
              </div>
            </>
          )}
        </div>
      )}

      {/* Difficulty Section */}
      {allDifficulties.length > 0 && (
        <div className="mb-5 border-b border-border/50 pb-5">
          <button
            onClick={() => toggleSection("difficulty")}
            className="w-full flex items-center justify-between text-sm font-bold text-foreground mb-3 hover:text-orange-600 dark:hover:text-orange-400 transition-colors group"
          >
            <span className="flex items-center gap-2">
              <span>Difficulty Level</span>
              {selectedDifficulties.length > 0 && (
                <span className="px-2 py-0.5 text-xs font-semibold bg-orange-500/20 text-orange-700 dark:text-orange-300 rounded-full">
                  {selectedDifficulties.length}
                </span>
              )}
            </span>
            <span className="text-xs group-hover:scale-110 transition-transform">
              {expandedSections.difficulty ? "▼" : "▶"}
            </span>
          </button>

          {expandedSections.difficulty && (
            <div className="space-y-1.5">
              {allDifficulties.map((difficulty) => (
                <label
                  key={difficulty}
                  className="flex items-center space-x-2.5 cursor-pointer hover:bg-accent/50 rounded-lg px-2.5 py-1.5 transition-colors group/item"
                >
                  <input
                    type="checkbox"
                    checked={selectedDifficulties.includes(difficulty)}
                    onChange={() => onDifficultyToggle(difficulty)}
                    className="w-4 h-4 text-primary border-2 border-border rounded focus:ring-2 focus:ring-orange-500/50 transition-all group-hover/item:border-orange-500/50"
                  />
                  <span className="text-xs text-foreground font-medium group-hover/item:text-orange-600 dark:group-hover/item:text-orange-400 transition-colors">
                    {difficulty}
                  </span>
                </label>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Eligibility Section */}
      {allEligibility.length > 0 && (
        <div className="mb-5 border-b border-border/50 pb-5">
          <button
            onClick={() => toggleSection("eligibility")}
            className="w-full flex items-center justify-between text-sm font-bold text-foreground mb-3 hover:text-orange-600 dark:hover:text-orange-400 transition-colors group"
          >
            <span className="flex items-center gap-2">
              <span>Eligibility</span>
              {selectedEligibility.length > 0 && (
                <span className="px-2 py-0.5 text-xs font-semibold bg-orange-500/20 text-orange-700 dark:text-orange-300 rounded-full">
                  {selectedEligibility.length}
                </span>
              )}
            </span>
            <span className="text-xs group-hover:scale-110 transition-transform">
              {expandedSections.eligibility ? "▼" : "▶"}
            </span>
          </button>

          {expandedSections.eligibility && (
            <div className="space-y-1.5">
              {allEligibility.map((option) => (
                <label
                  key={option}
                  className="flex items-center space-x-2.5 cursor-pointer hover:bg-accent/50 rounded-lg px-2.5 py-1.5 transition-colors group/item"
                >
                  <input
                    type="checkbox"
                    checked={selectedEligibility.includes(option)}
                    onChange={() => onEligibilityToggle(option)}
                    className="w-4 h-4 text-primary border-2 border-border rounded focus:ring-2 focus:ring-orange-500/50 transition-all group-hover/item:border-orange-500/50"
                  />
                  <span className="text-xs text-foreground font-medium group-hover/item:text-orange-600 dark:group-hover/item:text-orange-400 transition-colors">
                    {option}
                  </span>
                </label>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Communication Channels Section */}
      {allCommunicationChannels.length > 0 && (
        <div className="mb-5 border-b border-border/50 pb-5">
          <button
            onClick={() => toggleSection("communicationChannels")}
            className="w-full flex items-center justify-between text-sm font-bold text-foreground mb-3 hover:text-orange-600 dark:hover:text-orange-400 transition-colors group"
          >
            <span className="flex items-center gap-2">
              <span>Communication Channels</span>
              {selectedCommunicationChannels.length > 0 && (
                <span className="px-2 py-0.5 text-xs font-semibold bg-orange-500/20 text-orange-700 dark:text-orange-300 rounded-full">
                  {selectedCommunicationChannels.length}
                </span>
              )}
            </span>
            <span className="text-xs group-hover:scale-110 transition-transform">
              {expandedSections.communicationChannels ? "▼" : "▶"}
            </span>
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
                    className="w-full px-3 py-2 text-xs border-2 border-border/50 rounded-xl bg-background/80 backdrop-blur-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-orange-500/50 focus:border-orange-500/50 transition-all"
                  />
                </div>
              )}

              <div className="space-y-1.5 max-h-48 overflow-y-auto custom-scrollbar">
                {filteredCommunicationChannels.map((channel) => (
                  <label
                    key={channel}
                    className="flex items-center space-x-2.5 cursor-pointer hover:bg-accent/50 rounded-lg px-2.5 py-1.5 transition-colors group/item"
                  >
                    <input
                      type="checkbox"
                      checked={selectedCommunicationChannels.includes(channel)}
                      onChange={() => onCommunicationChannelToggle(channel)}
                      className="w-4 h-4 text-primary border-2 border-border rounded focus:ring-2 focus:ring-orange-500/50 transition-all group-hover/item:border-orange-500/50"
                    />
                    <span className="text-xs text-foreground font-medium group-hover/item:text-orange-600 dark:group-hover/item:text-orange-400 transition-colors">
                      {channel}
                    </span>
                  </label>
                ))}
              </div>
            </>
          )}
        </div>
      )}

      {/* Beginner-Friendly Score Section */}
      <div className="mb-5 border-b border-border/50 pb-5">
        <button
          onClick={() => toggleSection("beginnerScore")}
          className="w-full flex items-center justify-between text-sm font-bold text-foreground mb-3 hover:text-orange-600 dark:hover:text-orange-400 transition-colors group"
        >
          <span className="flex items-center gap-2">
            <span>Minimum Beginner Score</span>
            {minScore !== null && (
              <span className="px-2 py-0.5 text-xs font-semibold bg-orange-500/20 text-orange-700 dark:text-orange-300 rounded-full">
                {minScore}+
              </span>
            )}
          </span>
          <span className="text-xs group-hover:scale-110 transition-transform">
            {expandedSections.beginnerScore ? "▼" : "▶"}
          </span>
        </button>

        {expandedSections.beginnerScore && (
          <div className="space-y-3">
            <div className="flex items-center justify-between text-xs text-muted-foreground font-medium">
              <span>1 (Any)</span>
              <span>5 (Best)</span>
            </div>
            <input
              type="range"
              min="1"
              max="5"
              value={minScore || 1}
              onChange={(e) => onMinScoreChange(parseInt(e.target.value))}
              className="w-full h-2 bg-accent rounded-lg appearance-none cursor-pointer accent-orange-500"
            />
            <div className="text-center">
              <span className="text-sm font-bold text-foreground">
                {minScore ? `${minScore}+ ⭐` : "Any"}
              </span>
            </div>
            {minScore && (
              <button
                onClick={() => onMinScoreChange(null)}
                className="w-full text-xs text-orange-600 dark:text-orange-400 hover:text-orange-700 dark:hover:text-orange-300 font-medium hover:underline transition-colors"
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
        "No categories available"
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
        "No technologies available"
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
        "No topics available"
      )}
    </div>
  )
}
