"use client"

import React, {
  useState,
  useMemo,
  memo,
  useCallback,
  useDeferredValue,
  useEffect,
} from "react"
import {
  Calendar,
  Tag,
  Code,
  BookOpen,
  X,
  ChevronDown,
  Search,
  Filter,
  Layers,
  Zap,
  Globe,
  Award,
} from "lucide-react"
import { Checkbox } from "@/components/ui/checkbox"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { ProgramName } from "@/lib/api"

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
  totalResults: number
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

const FilterSection = memo(function FilterSection<T extends string | number>({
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

  // Use deferred value for search to prevent blocking
  const deferredSearchValue = useDeferredValue(searchValue)

  const filteredItems = useMemo(() => {
    if (!deferredSearchValue.trim()) return items
    const searchLower = deferredSearchValue.toLowerCase()
    return items.filter((item) =>
      item?.toString().toLowerCase().includes(searchLower)
    )
  }, [items, deferredSearchValue])

  // Make expansion instant - synchronous update
  const handleToggle = useCallback(() => {
    setIsExpanded((prev) => !prev)
  }, [])

  // Render items in batches for large lists - start with smaller batch for instant opening
  const ITEMS_PER_BATCH = 50
  const INITIAL_BATCH = 50
  const [visibleCount, setVisibleCount] = useState(INITIAL_BATCH)

  const visibleItems = useMemo(() => {
    // For very large lists, only render first batch initially
    if (filteredItems.length > 200) {
      return filteredItems.slice(0, visibleCount)
    }
    // For smaller lists, render all at once
    return filteredItems
  }, [filteredItems, visibleCount])

  const hasMore =
    filteredItems.length > 200 && filteredItems.length > visibleCount

  // Reset visible count when search changes or section opens
  useEffect(() => {
    if (!isExpanded) return

    // Use setTimeout to avoid synchronous setState in effect
    const timer = setTimeout(() => {
      if (filteredItems.length > 200) {
        setVisibleCount(INITIAL_BATCH)
      } else {
        // For smaller lists, show all immediately
        setVisibleCount(filteredItems.length)
      }
    }, 0)

    return () => clearTimeout(timer)
  }, [isExpanded, deferredSearchValue, filteredItems.length])

  const loadMore = useCallback(() => {
    setVisibleCount((prev) =>
      Math.min(prev + ITEMS_PER_BATCH, filteredItems.length)
    )
  }, [filteredItems.length])

  return (
    <div className="border-b border-zinc-800/50 last:border-0 pb-4 last:pb-0">
      <button
        onClick={handleToggle}
        className="w-full flex items-center justify-between py-2 group"
      >
        <div className="flex items-center gap-3">
          <div className="text-zinc-500 group-hover:text-purple-400 transition-colors">
            {icon}
          </div>
          <span className="font-medium text-zinc-300 group-hover:text-white transition-colors text-sm">
            {title}
          </span>
          {hasSelection && (
            <Badge
              variant="secondary"
              className="bg-purple-500/10 text-purple-400 border-purple-500/20 text-[10px] px-1.5 h-5"
            >
              {selectedItems.length}
            </Badge>
          )}
        </div>
        <ChevronDown
          className={`w-4 h-4 text-zinc-600 group-hover:text-zinc-400 transition-transform duration-200 ${isExpanded ? "rotate-180" : ""
            }`}
        />
      </button>

      {isExpanded && (
        <div className="mt-3 space-y-3 animate-in slide-in-from-top-2 duration-200">
          {showSearch && (
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-zinc-500" />
              <Input
                type="text"
                value={searchValue}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder="Search..."
                className="pl-9 h-8 text-xs bg-zinc-900/50 border-zinc-800 text-white placeholder:text-zinc-600 focus:border-purple-500/30 focus:ring-1 focus:ring-purple-500/20 rounded-lg"
              />
            </div>
          )}

          <div className="space-y-1 max-h-60 overflow-y-auto pr-2 custom-scrollbar">
            {filteredItems.length === 0 ? (
              <p className="text-xs text-zinc-600 italic py-2 text-center">
                {emptyMessage}
              </p>
            ) : (
              <>
                {visibleItems.map((item) => {
                  const isSelected = selectedItems.includes(item)
                  return (
                    <label
                      key={item}
                      className={`flex items-center gap-3 p-2 rounded-lg cursor-pointer transition-all duration-200 ${isSelected
                        ? "bg-purple-500/10 border border-purple-500/20"
                        : "hover:bg-zinc-800/50 border border-transparent"
                        }`}
                    >
                      <Checkbox
                        checked={isSelected}
                        onCheckedChange={() => onToggle(item)}
                        className="border-zinc-700 data-[state=checked]:bg-purple-500 data-[state=checked]:border-purple-500 w-4 h-4 rounded"
                      />
                      <span
                        className={`text-xs flex-1 truncate ${isSelected ? "text-purple-100" : "text-zinc-400"
                          }`}
                        title={
                          renderItem
                            ? String(renderItem(item) ?? item)
                            : String(item ?? "")
                        }
                      >
                        {renderItem ? renderItem(item) : String(item ?? "")}
                      </span>
                    </label>
                  )
                })}
                {hasMore && (
                  <button
                    onClick={loadMore}
                    className="w-full text-xs text-zinc-500 hover:text-zinc-300 py-2 text-center transition-colors"
                  >
                    Load more ({filteredItems.length - visibleCount} remaining)
                  </button>
                )}
              </>
            )}
          </div>
        </div>
      )}
    </div>
  )
}) as <T extends string | number>(
  props: FilterSectionProps<T>
) => React.ReactElement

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
  totalResults,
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
    <div className="bg-zinc-900/60 backdrop-blur-xl rounded-2xl border border-zinc-800 p-5 flex flex-col w-full h-full sticky top-4">
      {/* Header */}
      <div className="mb-6 flex-shrink-0">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-2">
            <Filter className="w-4 h-4 text-purple-400" />
            <h2 className="text-lg font-bold text-white">Filters</h2>
          </div>
          {activeFilterCount > 0 && (
            <Badge
              variant="secondary"
              className="bg-purple-500/10 text-purple-400 border-purple-500/20 text-xs px-2"
            >
              {activeFilterCount} active
            </Badge>
          )}
        </div>
        <div className="flex items-center justify-between">
          <p className="text-xs text-zinc-500">
            Refine your search results
          </p>
          <span className="text-xs text-zinc-400">
            <span className="text-white font-medium">{totalResults}</span> results
          </span>
        </div>
      </div>

      {/* Clear all button */}
      {hasActiveFilters && (
        <Button
          onClick={onClearAll}
          variant="outline"
          size="sm"
          className="w-full mb-6 bg-zinc-800/30 hover:bg-zinc-800/80 border-zinc-700/50 text-zinc-400 hover:text-white flex-shrink-0 text-xs h-8"
        >
          <X className="w-3.5 h-3.5 mr-2" />
          Clear all filters
        </Button>
      )}

      {/* Scrollable Content */}
      <div className="flex-1 overflow-y-auto pr-2 -mr-2 space-y-4 custom-scrollbar">
        {!isProgramFromURL && (
          <FilterSection
            title="Programs"
            icon={<Layers className="w-4 h-4" />}
            items={filterOptions.programs as ProgramName[]}
            selectedItems={selectedPrograms}
            onToggle={onProgramToggle}
            searchValue=""
            onSearchChange={() => { }}
            emptyMessage="No programs available"
          />
        )}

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

        {filterOptions.contribution_types && (
          <FilterSection
            title="Contribution Types"
            icon={<Zap className="w-4 h-4" />}
            items={filterOptions.contribution_types}
            selectedItems={selectedContributionTypes}
            onToggle={onContributionTypeToggle}
            searchValue=""
            onSearchChange={() => { }}
            emptyMessage="No types available"
          />
        )}

        {filterOptions.difficulties && (
          <FilterSection
            title="Difficulty"
            icon={<Layers className="w-4 h-4" />}
            items={filterOptions.difficulties}
            selectedItems={selectedDifficulties}
            onToggle={onDifficultyToggle}
            searchValue=""
            onSearchChange={() => { }}
            emptyMessage="No difficulties available"
          />
        )}

        {filterOptions.eligibility && (
          <FilterSection
            title="Eligibility"
            icon={<Globe className="w-4 h-4" />}
            items={filterOptions.eligibility}
            selectedItems={selectedEligibility}
            onToggle={onEligibilityToggle}
            searchValue=""
            onSearchChange={() => { }}
            emptyMessage="No eligibility options available"
          />
        )}

        {filterOptions.communication_channels && (
          <FilterSection
            title="Communication"
            icon={<Layers className="w-4 h-4" />}
            items={filterOptions.communication_channels}
            selectedItems={selectedCommunicationChannels}
            onToggle={onCommunicationChannelToggle}
            searchValue=""
            onSearchChange={() => { }}
            emptyMessage="No channels available"
          />
        )}

        <div className="border-b border-zinc-800/50 pb-4">
          <div className="flex items-center gap-3 py-2">
            <div className="text-zinc-500">
              <Award className="w-4 h-4" />
            </div>
            <span className="font-medium text-zinc-300 text-sm">Min Score</span>
          </div>
          <div className="px-2 pt-2">
            <Input
              type="number"
              min="0"
              max="100"
              placeholder="Min Score (0-100)"
              value={minScore ?? ""}
              onChange={(e) => {
                const val = e.target.value ? parseInt(e.target.value) : null
                onMinScoreChange(val)
              }}
              className="h-8 text-xs bg-zinc-900/50 border-zinc-800 text-white placeholder:text-zinc-600 focus:border-purple-500/30 focus:ring-1 focus:ring-purple-500/20 rounded-lg"
            />
          </div>
        </div>
      </div>
    </div>
  )
}
