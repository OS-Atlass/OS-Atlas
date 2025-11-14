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
  
  const allContributionTypes = filterOptions.contribution_types || []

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
    emptyMessage = "No options available",
    originalItemsLength?: number
  ) => {
    // Use originalItemsLength if provided, otherwise fall back to items.length
    // This ensures the search bar doesn't disappear when filtering reduces results
    const shouldShowSearch = originalItemsLength !== undefined 
      ? originalItemsLength > 5 
      : items.length > 5
    
    return (
      <div className="mb-4 border-b border-border pb-4">
        <button
          onClick={() => toggleSection(sectionKey)}
          className="w-full flex items-center justify-between text-sm font-semibold text-foreground mb-2 hover:text-primary transition-colors"
        >
          <span>{title}</span>
          <span className="text-xs">
            {expandedSections[sectionKey] ? "▼" : "▶"}
          </span>
        </button>

        {expandedSections[sectionKey] && (
          <>
            {shouldShowSearch && (
              <div className="relative mb-2">
                  <input
                    type="text"
                    value={searchValue}
                    onChange={(e) => onSearchChange(e.target.value)}
                    placeholder="Search..."
                    className="w-full px-2 py-1 text-xs border border-input rounded bg-background text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring"
                    autoComplete="off"
                  />
              </div>
            )}

            <div className="space-y-1 max-h-40 overflow-y-auto">
              {items.length === 0 ? (
                <p className="text-xs text-muted-foreground italic">
                  {emptyMessage}
                </p>
              ) : (
                items.map((item) => (
                  <label
                    key={item}
                    className="flex items-center space-x-2 cursor-pointer hover:bg-accent rounded px-2 py-1"
                  >
                    <input
                      type="checkbox"
                      checked={selectedItems.includes(item)}
                      onChange={() => onToggle(item)}
                      className="w-3 h-3 text-primary border-gray-300 dark:border-gray-600 rounded focus:ring-primary"
                    />
                    <span className="text-xs text-foreground">{item}</span>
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
    <div className="w-64 bg-muted p-4 h-screen overflow-y-auto sticky top-0 border-r border-border">
      {/* Title */}
      <h2 className="text-xl font-bold text-foreground mb-4">
        Filter Organizations
      </h2>

      {/* Clear all filters button */}
      {hasActiveFilters && (
        <button
          onClick={onClearAll}
          className="w-full mb-4 px-4 py-2 text-sm font-medium text-orange-600 dark:text-orange-400 border border-orange-600 dark:border-orange-400 rounded-md hover:bg-orange-50 dark:hover:bg-orange-900/20 transition-colors"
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
        setProgramSearch,
        "No programs available",
        allPrograms.length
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
        "No years available",
        allYears.length
      )}

      {/* Contribution Type Section */}
      {allContributionTypes.length > 0 && (
        <div className="mb-4 border-b border-border pb-4">
          <button
            onClick={() => toggleSection("contributionTypes")}
            className="w-full flex items-center justify-between text-sm font-semibold text-foreground mb-2 hover:text-primary transition-colors"
          >
            <span>Contribution Type</span>
            <span className="text-xs">
              {expandedSections.contributionTypes ? "▼" : "▶"}
            </span>
          </button>

          {expandedSections.contributionTypes && (
            <>
              {allContributionTypes.length > 5 && (
                <div className="relative mb-2">
                  <input
                    type="text"
                    value={contributionTypeSearch}
                    onChange={(e) => setContributionTypeSearch(e.target.value)}
                    placeholder="Search..."
                    className="w-full px-2 py-1 text-xs border border-input rounded bg-background text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring"
                    autoComplete="off"
                  />
                </div>
              )}

              <div className="space-y-1 max-h-40 overflow-y-auto">
                {filteredContributionTypes.map((type) => (
                  <label
                    key={type}
                    className="flex items-center space-x-2 cursor-pointer hover:bg-accent rounded px-2 py-1"
                  >
                    <input
                      type="checkbox"
                      checked={selectedContributionTypes.includes(type)}
                      onChange={() => onContributionTypeToggle(type)}
                      className="w-3 h-3 text-primary border-gray-300 dark:border-gray-600 rounded focus:ring-primary"
                    />
                    <span className="text-xs text-foreground">{type}</span>
                  </label>
                ))}
              </div>
            </>
          )}
        </div>
      )}

      {/* Difficulty Section */}
      {allDifficulties.length > 0 && (
        <div className="mb-4 border-b border-border pb-4">
          <button
            onClick={() => toggleSection("difficulty")}
            className="w-full flex items-center justify-between text-sm font-semibold text-foreground mb-2 hover:text-primary transition-colors"
          >
            <span>Difficulty Level</span>
            <span className="text-xs">
              {expandedSections.difficulty ? "▼" : "▶"}
            </span>
          </button>

          {expandedSections.difficulty && (
            <div className="space-y-1">
              {allDifficulties.map((difficulty) => (
                <label
                  key={difficulty}
                  className="flex items-center space-x-2 cursor-pointer hover:bg-accent rounded px-2 py-1"
                >
                  <input
                    type="checkbox"
                    checked={selectedDifficulties.includes(difficulty)}
                    onChange={() => onDifficultyToggle(difficulty)}
                    className="w-3 h-3 text-primary border-gray-300 dark:border-gray-600 rounded focus:ring-primary"
                  />
                  <span className="text-xs text-foreground">{difficulty}</span>
                </label>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Eligibility Section */}
      {allEligibility.length > 0 && (
        <div className="mb-4 border-b border-border pb-4">
          <button
            onClick={() => toggleSection("eligibility")}
            className="w-full flex items-center justify-between text-sm font-semibold text-foreground mb-2 hover:text-primary transition-colors"
          >
            <span>Eligibility</span>
            <span className="text-xs">
              {expandedSections.eligibility ? "▼" : "▶"}
            </span>
          </button>

          {expandedSections.eligibility && (
            <div className="space-y-1">
              {allEligibility.map((option) => (
                <label
                  key={option}
                  className="flex items-center space-x-2 cursor-pointer hover:bg-accent rounded px-2 py-1"
                >
                  <input
                    type="checkbox"
                    checked={selectedEligibility.includes(option)}
                    onChange={() => onEligibilityToggle(option)}
                    className="w-3 h-3 text-primary border-gray-300 dark:border-gray-600 rounded focus:ring-primary"
                  />
                  <span className="text-xs text-foreground">{option}</span>
                </label>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Communication Channels Section */}
      {allCommunicationChannels.length > 0 && (
        <div className="mb-4 border-b border-border pb-4">
          <button
            onClick={() => toggleSection("communicationChannels")}
            className="w-full flex items-center justify-between text-sm font-semibold text-foreground mb-2 hover:text-primary transition-colors"
          >
            <span>Communication Channels</span>
            <span className="text-xs">
              {expandedSections.communicationChannels ? "▼" : "▶"}
            </span>
          </button>

          {expandedSections.communicationChannels && (
            <>
              {allCommunicationChannels.length > 5 && (
                <div className="relative mb-2">
                  <input
                    type="text"
                    value={communicationChannelSearch}
                    onChange={(e) =>
                      setCommunicationChannelSearch(e.target.value)
                    }
                    placeholder="Search..."
                    className="w-full px-2 py-1 text-xs border border-input rounded bg-background text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring"
                    autoComplete="off"
                  />
                </div>
              )}

              <div className="space-y-1 max-h-40 overflow-y-auto">
                {filteredCommunicationChannels.map((channel) => (
                  <label
                    key={channel}
                    className="flex items-center space-x-2 cursor-pointer hover:bg-accent rounded px-2 py-1"
                  >
                    <input
                      type="checkbox"
                      checked={selectedCommunicationChannels.includes(channel)}
                      onChange={() => onCommunicationChannelToggle(channel)}
                      className="w-3 h-3 text-primary border-gray-300 dark:border-gray-600 rounded focus:ring-primary"
                    />
                    <span className="text-xs text-foreground">{channel}</span>
                  </label>
                ))}
              </div>
            </>
          )}
        </div>
      )}

      {/* Beginner-Friendly Score Section */}
      <div className="mb-4 border-b border-border pb-4">
        <button
          onClick={() => toggleSection("beginnerScore")}
          className="w-full flex items-center justify-between text-sm font-semibold text-foreground mb-2 hover:text-primary transition-colors"
        >
          <span>Minimum Beginner Score</span>
          <span className="text-xs">
            {expandedSections.beginnerScore ? "▼" : "▶"}
          </span>
        </button>

        {expandedSections.beginnerScore && (
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>1 (Any)</span>
              <span>5 (Best)</span>
            </div>
            <input
              type="range"
              min="1"
              max="5"
              value={minScore || 1}
              onChange={(e) => onMinScoreChange(parseInt(e.target.value))}
              className="w-full h-2 bg-accent rounded-lg appearance-none cursor-pointer"
            />
            <div className="text-center">
              <span className="text-sm font-medium text-foreground">
                {minScore ? `${minScore}+ ⭐` : "Any"}
              </span>
            </div>
            {minScore && (
              <button
                onClick={() => onMinScoreChange(null)}
                className="w-full text-xs text-orange-600 dark:text-orange-400 hover:underline"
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
  )
}
