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
      item.toString().toLowerCase().includes(searchLower)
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
    <div className="space-y-3">
      <button
        onClick={handleToggle}
        className="w-full flex items-center justify-between p-3 rounded-xl bg-zinc-900/30 hover:bg-zinc-900/50 border border-zinc-800 hover:border-cyan-500/30 transition-all duration-200 group"
      >
        <div className="flex items-center gap-3">
          <div className="text-zinc-500 group-hover:text-cyan-400 transition-colors">
            {icon}
          </div>
          <span className="font-semibold text-white text-sm">{title}</span>
          {hasSelection && (
            <Badge
              variant="secondary"
              className="bg-cyan-950/30 text-cyan-400 border-cyan-500/20 text-xs rounded-full"
            >
              {selectedItems.length}
            </Badge>
          )}
        </div>
        <ChevronDown
          className={`w-4 h-4 text-white/60 transition-transform duration-200 ${isExpanded ? "rotate-180" : ""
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
                className="pl-9 h-9 bg-zinc-900/50 border-zinc-800 text-white placeholder:text-zinc-500 focus:border-cyan-500/50 focus:ring-cyan-500/20"
              />
            </div>
          )}

          <div className="space-y-1.5 max-h-64 overflow-y-auto pr-2 scrollbar-hide">
            {filteredItems.length === 0 ? (
              <p className="text-sm text-white/50 italic py-2">
                {emptyMessage}
              </p>
            ) : filteredItems.length > 200 ? (
              <>
                {visibleItems.map((item) => {
                  const isSelected = selectedItems.includes(item)
                  return (
                    <label
                      key={item}
                      className={`flex items-center gap-3 p-2 rounded-lg cursor-pointer ${isSelected
                        ? "bg-cyan-950/20 border border-cyan-500/30"
                        : "hover:bg-zinc-900/30 border border-transparent"
                        }`}
                    >
                      <Checkbox
                        checked={isSelected}
                        onCheckedChange={() => onToggle(item)}
                        className="border-zinc-700 data-[state=checked]:bg-cyan-500 data-[state=checked]:border-cyan-500 flex-shrink-0"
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
                })}
                {hasMore && (
                  <button
                    onClick={loadMore}
                    className="w-full text-xs text-white/60 hover:text-white/80 py-2 text-center"
                  >
                    Load more ({filteredItems.length - visibleCount} remaining)
                  </button>
                )}
              </>
            ) : (
              filteredItems.map((item) => {
                const isSelected = selectedItems.includes(item)
                return (
                  <label
                    key={item}
                    className={`flex items-center gap-3 p-2 rounded-lg cursor-pointer ${isSelected
                      ? "bg-cyan-950/20 border border-cyan-500/30"
                      : "hover:bg-zinc-900/30 border border-transparent"
                      }`}
                  >
                    <Checkbox
                      checked={isSelected}
                      onCheckedChange={() => onToggle(item)}
                      className="border-zinc-700 data-[state=checked]:bg-cyan-500 data-[state=checked]:border-cyan-500 flex-shrink-0"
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
  totalResults,
}: FilterSidebarProps) {
  const [yearSearch, setYearSearch] = useState("")
  const [categorySearch, setCategorySearch] = useState("")
  const [technologySearch, setTechnologySearch] = useState("")
  const [topicSearch, setTopicSearch] = useState("")

  const hasActiveFilters =
    selectedYears.length > 0 ||
    selectedCategories.length > 0 ||
    selectedTechnologies.length > 0 ||
    selectedTopics.length > 0

  const activeFilterCount = useMemo(() => {
    let count = 0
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
    <div className="bg-zinc-950/90 backdrop-blur-2xl rounded-[1.75rem] border border-white/10 p-6 shadow-2xl flex flex-col w-full h-full relative overflow-hidden">
      {/* Subtle Cyan Gradient */}
      <div className="absolute top-0 right-0 w-full h-full bg-[radial-gradient(circle_at_top_right,rgba(6,182,212,0.08),transparent_50%)] pointer-events-none" />
      {/* Header */}
      <div className="mb-4 flex-shrink-0">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-cyan-500/10 border border-cyan-500/20 shadow-[0_0_15px_-5px_rgba(6,182,212,0.3)]">
              <Filter className="w-5 h-5 text-cyan-400" />
            </div>
            <h2 className="text-xl font-bold text-white tracking-tight">FILTERS</h2>
          </div>
          {activeFilterCount > 0 && (
            <Badge
              variant="secondary"
              className="bg-cyan-500 text-black border-none font-bold rounded-lg px-2.5 shadow-[0_0_10px_rgba(6,182,212,0.4)]"
            >
              {activeFilterCount}
            </Badge>
          )}
        </div>
        <div className="h-px w-full bg-gradient-to-r from-white/10 to-transparent" />
      </div>

      {/* Result Count */}
      <div className="mb-4 px-1 flex justify-end">
        <span className="text-sm font-medium text-zinc-400">
          Found <span className="text-cyan-400 font-bold">{totalResults}</span> results
        </span>
      </div>

      {/* Clear all button */}
      {hasActiveFilters && (
        <Button
          onClick={onClearAll}
          variant="outline"
          className="w-full mb-6 bg-zinc-900/50 hover:bg-red-950/30 border-zinc-800 hover:border-red-500/30 text-zinc-400 hover:text-red-400 flex-shrink-0 rounded-xl h-10 transition-all duration-300"
        >
          <X className="w-4 h-4 mr-2" />
          Clear all filters
        </Button>
      )}

      {/* Scrollable Content */}
      <div className="flex-1 overflow-y-auto pr-2 -mr-2 space-y-4 scrollbar-hide">
        {/* Years */}
        <FilterSection
          title="YEARS"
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
          title="CATEGORIES"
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
          title="TECHNOLOGIES"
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
          title="TOPICS"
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
