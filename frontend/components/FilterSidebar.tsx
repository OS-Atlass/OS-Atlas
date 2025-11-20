"use client"

import { useState, useMemo } from "react"
import {
  Calendar,
  Tag,
  Code,
  BookOpen,
  GitBranch,
  Gauge,
  Users,
  MessageSquare,
  Star,
  X,
  ChevronDown,
  Search,
  Filter,
} from "lucide-react"
import { Checkbox } from "@/components/ui/checkbox"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"

type ProgramName = "GSoC" | "LFX" | "SoB" | "ESoC"

export interface FilterSidebarProps {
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

interface FilterSectionProps<T extends string | number> {
  title: string
  icon: React.ReactNode
  items: T[]
  selectedItems: T[]
  onToggle: (item: T) => void
  searchValue: string
  onSearchChange: (value: string) => void
  emptyMessage?: string
  renderItem?: (item: T) => React.ReactNode
}

function FilterSection<T extends string | number>({
  title,
  icon,
  items,
  selectedItems,
  onToggle,
  searchValue,
  onSearchChange,
  emptyMessage = "No options available",
  renderItem,
}: FilterSectionProps<T>) {
  const [isExpanded, setIsExpanded] = useState(false)
  const hasSelection = selectedItems.length > 0
  const showSearch = items.length > 5

  const filteredItems = useMemo(() => {
    if (!searchValue.trim()) return items
    return items.filter((item) =>
      item.toString().toLowerCase().includes(searchValue.toLowerCase())
    )
  }, [items, searchValue])

  return (
    <div className="space-y-3">
      <button
        onClick={() => setIsExpanded(!isExpanded)}
        className="w-full flex items-center justify-between p-3 rounded-lg bg-[#271E37]/30 hover:bg-[#271E37]/50 border border-[#8A6FA0]/20 hover:border-[#8A6FA0]/40 transition-all group"
      >
        <div className="flex items-center gap-3">
          <div className="text-[#B899D6] group-hover:text-[#B899D6] transition-colors">
            {icon}
          </div>
          <span className="font-semibold text-white text-sm">{title}</span>
          {hasSelection && (
            <Badge
              variant="secondary"
              className="bg-[#8A6FA0]/30 text-[#B899D6] border-[#8A6FA0]/50 text-xs"
            >
              {selectedItems.length}
            </Badge>
          )}
        </div>
        <ChevronDown
          className={`w-4 h-4 text-white/60 transition-transform ${
            isExpanded ? "rotate-180" : ""
          }`}
        />
      </button>

      {isExpanded && (
        <div className="space-y-3 pl-2">
          {showSearch && (
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-white/50" />
              <Input
                type="text"
                value={searchValue}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder="Search..."
                className="pl-9 h-9 bg-[#271E37]/40 border-[#8A6FA0]/30 text-white placeholder:text-white/50 focus:border-[#8A6FA0]/50"
              />
            </div>
          )}

          <div className="space-y-1.5 max-h-64 overflow-y-auto pr-2 scrollbar-hide">
            {filteredItems.length === 0 ? (
              <p className="text-sm text-white/50 italic py-2">
                {emptyMessage}
              </p>
            ) : (
              filteredItems.map((item) => {
                const isSelected = selectedItems.includes(item)
                return (
                  <label
                    key={item}
                    className={`flex items-center gap-3 p-2 rounded-lg cursor-pointer transition-all ${
                      isSelected
                        ? "bg-[#8A6FA0]/20 border border-[#8A6FA0]/40"
                        : "hover:bg-[#271E37]/40 border border-transparent"
                    }`}
                  >
                    <Checkbox
                      checked={isSelected}
                      onCheckedChange={() => onToggle(item)}
                      className="border-[#8A6FA0]/50 data-[state=checked]:bg-[#8A6FA0] data-[state=checked]:border-[#8A6FA0] flex-shrink-0"
                    />
                    <span
                      className="text-sm text-white/90 flex-1 truncate"
                      title={
                        renderItem
                          ? String(renderItem(item) ?? item)
                          : item.toString()
                      }
                    >
                      {renderItem ? renderItem(item) : item.toString()}
                    </span>
                  </label>
                )
              })
            )}
          </div>
        </div>
      )}
    </div>
  )
}

function BeginnerScoreSection({
  minScore,
  onMinScoreChange,
}: {
  minScore: number | null
  onMinScoreChange: (score: number | null) => void
}) {
  const [isExpanded, setIsExpanded] = useState(false)

  return (
    <div className="space-y-3">
      <button
        onClick={() => setIsExpanded(!isExpanded)}
        className="w-full flex items-center justify-between p-3 rounded-lg bg-[#271E37]/30 hover:bg-[#271E37]/50 border border-[#8A6FA0]/20 hover:border-[#8A6FA0]/40 transition-all group"
      >
        <div className="flex items-center gap-3">
          <Star className="w-4 h-4 text-[#B899D6]" />
          <span className="font-semibold text-white text-sm">
            Minimum Beginner Score
          </span>
          {minScore !== null && (
            <Badge
              variant="secondary"
              className="bg-[#8A6FA0]/30 text-[#B899D6] border-[#8A6FA0]/50 text-xs"
            >
              {minScore}+
            </Badge>
          )}
        </div>
        <ChevronDown
          className={`w-4 h-4 text-white/60 transition-transform ${
            isExpanded ? "rotate-180" : ""
          }`}
        />
      </button>

      {isExpanded && (
        <div className="pl-2 space-y-4">
          <div className="space-y-3">
            <div className="flex items-center justify-between text-xs text-white/60 px-2">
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
              style={{
                background: `linear-gradient(to right, #8A6FA0 0%, #8A6FA0 ${
                  ((minScore || 1) - 1) * 25
                }%, #271E37 0%, #271E37 100%)`,
              }}
            />
            <div className="text-center px-2">
              <span className="text-sm font-semibold text-white">
                {minScore ? `${minScore}+ ⭐` : "Any"}
              </span>
            </div>
            {minScore && (
              <Button
                onClick={() => onMinScoreChange(null)}
                variant="ghost"
                size="sm"
                className="w-full text-xs text-[#B899D6] hover:text-white hover:bg-[#271E37]/40"
              >
                <X className="w-3 h-3 mr-1" />
                Clear score filter
              </Button>
            )}
          </div>
        </div>
      )}
    </div>
  )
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
  onProgramToggle: _onProgramToggle,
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
  const allDifficulties = filterOptions.difficulties || []
  const allEligibility = filterOptions.eligibility || []
  const allCommunicationChannels = filterOptions.communication_channels || []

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

  const activeFilterCount = useMemo(() => {
    let count = 0
    if (!isProgramFromURL && selectedPrograms.length > 0) count++
    if (selectedYears.length > 0) count++
    if (selectedCategories.length > 0) count++
    if (selectedTechnologies.length > 0) count++
    if (selectedTopics.length > 0) count++
    if (selectedContributionTypes.length > 0) count++
    if (selectedDifficulties.length > 0) count++
    if (selectedEligibility.length > 0) count++
    if (selectedCommunicationChannels.length > 0) count++
    if (minScore !== null) count++
    return count
  }, [
    isProgramFromURL,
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

  return (
    <div className="bg-[#271E37]/40 backdrop-blur-md rounded-2xl border border-[#8A6FA0]/30 p-6 shadow-lg max-h-[calc(100vh-5rem)] overflow-hidden flex flex-col w-full">
      {/* Header */}
      <div className="mb-6 flex-shrink-0">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-2">
            <Filter className="w-5 h-5 text-[#B899D6]" />
            <h2 className="text-xl font-bold text-white">Filters</h2>
          </div>
          {activeFilterCount > 0 && (
            <Badge
              variant="secondary"
              className="bg-[#8A6FA0]/30 text-[#B899D6] border-[#8A6FA0]/50"
            >
              {activeFilterCount}
            </Badge>
          )}
        </div>
        <p className="text-sm text-white/70">Refine your search</p>
      </div>

      {/* Clear all button */}
      {hasActiveFilters && (
        <Button
          onClick={onClearAll}
          variant="outline"
          className="w-full mb-6 bg-[#533F67]/30 hover:bg-[#533F67]/50 border-[#8A6FA0]/30 text-white hover:text-white flex-shrink-0"
        >
          <X className="w-4 h-4" />
          Clear all filters
        </Button>
      )}

      {/* Scrollable Content */}
      <div className="flex-1 overflow-y-auto pr-2 -mr-2 space-y-4 scrollbar-hide">
        {/* Years */}
        <FilterSection
          title="Years"
          icon={<Calendar className="w-4 h-4" />}
          items={filterOptions.years}
          selectedItems={selectedYears}
          onToggle={onYearToggle}
          searchValue={yearSearch}
          onSearchChange={setYearSearch}
          emptyMessage="No years available"
        />

        {/* Categories */}
        <FilterSection
          title="Categories"
          icon={<Tag className="w-4 h-4" />}
          items={filterOptions.categories}
          selectedItems={selectedCategories}
          onToggle={onCategoryToggle}
          searchValue={categorySearch}
          onSearchChange={setCategorySearch}
          emptyMessage="No categories available"
        />

        {/* Technologies */}
        <FilterSection
          title="Technologies"
          icon={<Code className="w-4 h-4" />}
          items={filterOptions.technologies}
          selectedItems={selectedTechnologies}
          onToggle={onTechnologyToggle}
          searchValue={technologySearch}
          onSearchChange={setTechnologySearch}
          emptyMessage="No technologies available"
        />

        {/* Topics */}
        <FilterSection
          title="Topics"
          icon={<BookOpen className="w-4 h-4" />}
          items={filterOptions.topics}
          selectedItems={selectedTopics}
          onToggle={onTopicToggle}
          searchValue={topicSearch}
          onSearchChange={setTopicSearch}
          emptyMessage="No topics available"
        />

        {/* Contribution Types */}
        {allContributionTypes.length > 0 && (
          <FilterSection
            title="Contribution Type"
            icon={<GitBranch className="w-4 h-4" />}
            items={allContributionTypes}
            selectedItems={selectedContributionTypes}
            onToggle={onContributionTypeToggle}
            searchValue={contributionTypeSearch}
            onSearchChange={setContributionTypeSearch}
            emptyMessage="No contribution types available"
          />
        )}

        {/* Difficulty */}
        {allDifficulties.length > 0 && (
          <FilterSection
            title="Difficulty Level"
            icon={<Gauge className="w-4 h-4" />}
            items={allDifficulties}
            selectedItems={selectedDifficulties}
            onToggle={onDifficultyToggle}
            searchValue=""
            onSearchChange={() => {}}
            emptyMessage="No difficulty levels available"
          />
        )}

        {/* Eligibility */}
        {allEligibility.length > 0 && (
          <FilterSection
            title="Eligibility"
            icon={<Users className="w-4 h-4" />}
            items={allEligibility}
            selectedItems={selectedEligibility}
            onToggle={onEligibilityToggle}
            searchValue=""
            onSearchChange={() => {}}
            emptyMessage="No eligibility options available"
          />
        )}

        {/* Communication Channels */}
        {allCommunicationChannels.length > 0 && (
          <FilterSection
            title="Communication Channels"
            icon={<MessageSquare className="w-4 h-4" />}
            items={allCommunicationChannels}
            selectedItems={selectedCommunicationChannels}
            onToggle={onCommunicationChannelToggle}
            searchValue={communicationChannelSearch}
            onSearchChange={setCommunicationChannelSearch}
            emptyMessage="No communication channels available"
          />
        )}

        {/* Beginner Score */}
        <BeginnerScoreSection
          minScore={minScore}
          onMinScoreChange={onMinScoreChange}
        />
      </div>
    </div>
  )
}
