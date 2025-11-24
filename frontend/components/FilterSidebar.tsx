"use client"

import { useState, useMemo } from "react"
import {
  Calendar,
  Tag,
  Code,
  BookOpen,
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
        className="w-full flex items-center justify-between p-3 rounded-lg bg-muted/50 dark:bg-[#271E37]/30 hover:bg-muted dark:hover:bg-[#271E37]/50 border border-border dark:border-[#8A6FA0]/20 hover:border-accent dark:hover:border-[#8A6FA0]/40 transition-all group"
      >
        <div className="flex items-center gap-3">
          <div className="text-accent dark:text-[#B899D6] group-hover:text-accent dark:group-hover:text-[#B899D6] transition-colors">
            {icon}
          </div>
          <span className="font-semibold text-foreground dark:text-white text-sm">
            {title}
          </span>
          {hasSelection && (
            <Badge
              variant="secondary"
              className="bg-accent/20 dark:bg-[#8A6FA0]/30 text-accent dark:text-[#B899D6] border-accent/50 dark:border-[#8A6FA0]/50 text-xs"
            >
              {selectedItems.length}
            </Badge>
          )}
        </div>
        <ChevronDown
          className={`w-4 h-4 text-muted-foreground dark:text-white/60 transition-transform ${
            isExpanded ? "rotate-180" : ""
          }`}
        />
      </button>

      {isExpanded && (
        <div className="space-y-3 pl-2">
          {showSearch && (
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground dark:text-white/50" />
              <Input
                type="text"
                value={searchValue}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder="Search..."
                className="pl-9 h-9 bg-card/50 dark:bg-[#271E37]/40 border-border dark:border-[#8A6FA0]/30 text-foreground dark:text-white placeholder:text-muted-foreground dark:placeholder:text-white/50 focus:border-accent dark:focus:border-[#8A6FA0]/50"
              />
            </div>
          )}

          <div className="space-y-1.5 max-h-64 overflow-y-auto pr-2 scrollbar-hide">
            {filteredItems.length === 0 ? (
              <p className="text-sm text-muted-foreground dark:text-white/50 italic py-2">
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
                        ? "bg-accent/20 dark:bg-[#8A6FA0]/20 border border-accent/50 dark:border-[#8A6FA0]/40"
                        : "hover:bg-muted/50 dark:hover:bg-[#271E37]/40 border border-transparent"
                    }`}
                  >
                    <Checkbox
                      checked={isSelected}
                      onCheckedChange={() => onToggle(item)}
                      className="border-accent/50 dark:border-[#8A6FA0]/50 data-[state=checked]:bg-accent dark:data-[state=checked]:bg-[#8A6FA0] data-[state=checked]:border-accent dark:data-[state=checked]:border-[#8A6FA0] flex-shrink-0"
                    />
                    <span
                      className="text-sm text-foreground dark:text-white/90 flex-1 truncate"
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

export default function FilterSidebar({
  filterOptions,
  selectedPrograms,
  selectedYears,
  selectedCategories,
  selectedTechnologies,
  selectedTopics,
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  selectedContributionTypes: _selectedContributionTypes,
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  selectedDifficulties: _selectedDifficulties,
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  selectedEligibility: _selectedEligibility,
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  selectedCommunicationChannels: _selectedCommunicationChannels,
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  minScore: _minScore,
  isProgramFromURL = false,
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  onProgramToggle: _onProgramToggle,
  onYearToggle,
  onCategoryToggle,
  onTechnologyToggle,
  onTopicToggle,
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  onContributionTypeToggle: _onContributionTypeToggle,
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  onDifficultyToggle: _onDifficultyToggle,
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  onEligibilityToggle: _onEligibilityToggle,
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  onCommunicationChannelToggle: _onCommunicationChannelToggle,
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  onMinScoreChange: _onMinScoreChange,
  onClearAll,
}: FilterSidebarProps) {
  const [yearSearch, setYearSearch] = useState("")
  const [categorySearch, setCategorySearch] = useState("")
  const [technologySearch, setTechnologySearch] = useState("")
  const [topicSearch, setTopicSearch] = useState("")

  const hasActiveFilters =
    (!isProgramFromURL && selectedPrograms.length > 0) ||
    selectedYears.length > 0 ||
    selectedCategories.length > 0 ||
    selectedTechnologies.length > 0 ||
    selectedTopics.length > 0

  const activeFilterCount = useMemo(() => {
    let count = 0
    if (!isProgramFromURL && selectedPrograms.length > 0) count++
    if (selectedYears.length > 0) count++
    if (selectedCategories.length > 0) count++
    if (selectedTechnologies.length > 0) count++
    if (selectedTopics.length > 0) count++
    return count
  }, [
    isProgramFromURL,
    selectedPrograms,
    selectedYears,
    selectedCategories,
    selectedTechnologies,
    selectedTopics,
  ])

  return (
    <div className="bg-card/50 dark:bg-[#271E37]/40 backdrop-blur-md rounded-2xl border border-border dark:border-[#8A6FA0]/30 p-6 shadow-lg flex flex-col w-full">
      {/* Header */}
      <div className="mb-6 flex-shrink-0">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-2">
            <Filter className="w-5 h-5 text-accent dark:text-[#B899D6]" />
            <h2 className="text-xl font-bold text-foreground dark:text-white">
              Filters
            </h2>
          </div>
          {activeFilterCount > 0 && (
            <Badge
              variant="secondary"
              className="bg-accent/20 dark:bg-[#8A6FA0]/30 text-accent dark:text-[#B899D6] border-accent/50 dark:border-[#8A6FA0]/50"
            >
              {activeFilterCount}
            </Badge>
          )}
        </div>
        <p className="text-sm text-muted-foreground dark:text-white/70">
          Refine your search
        </p>
      </div>

      {/* Clear all button */}
      {hasActiveFilters && (
        <Button
          onClick={onClearAll}
          variant="outline"
          className="w-full mb-6 bg-muted/50 dark:bg-[#533F67]/30 hover:bg-muted dark:hover:bg-[#533F67]/50 border-border dark:border-[#8A6FA0]/30 text-foreground dark:text-white hover:text-foreground dark:hover:text-white flex-shrink-0"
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
      </div>
    </div>
  )
}
