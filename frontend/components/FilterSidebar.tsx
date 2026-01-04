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
        className="w-full flex items-center justify-between p-3 rounded-lg bg-black/40 hover:bg-cyan-500/10 border border-cyan-500/20 hover:border-cyan-500/40 transition-colors group"
      >
        <div className="flex items-center gap-3">
          <div className="text-cyan-500 group-hover:text-cyan-400 transition-colors">
            {icon}
          </div>
          <span className="font-semibold text-white text-sm">{title}</span>
          {hasSelection && (
            <Badge
              variant="secondary"
              className="bg-cyan-500/20 text-cyan-400 border-cyan-500/30 text-xs"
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
                className="pl-9 h-9 bg-black/60 border-cyan-500/20 text-white placeholder:text-white/40 focus:border-cyan-500/50 focus:ring-cyan-500/20"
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
                      className={`flex items-center gap-3 p-2 rounded-lg cursor-pointer transition-colors ${isSelected
                        ? "bg-cyan-500/20 border border-cyan-500/30"
                        : "hover:bg-white/5 border border-transparent"
                        }`}
                    >
                      <Checkbox
                        checked={isSelected}
                        onCheckedChange={() => onToggle(item)}
                        className="border-cyan-500/50 data-[state=checked]:bg-cyan-600 data-[state=checked]:border-cyan-600 flex-shrink-0"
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
                    className={`flex items-center gap-3 p-2 rounded-lg cursor-pointer transition-colors ${isSelected
                      ? "bg-cyan-500/20 border border-cyan-500/30"
                      : "hover:bg-white/5 border border-transparent"
                      }`}
                  >
                    <Checkbox
                      checked={isSelected}
                      onCheckedChange={() => onToggle(item)}
                      className="border-cyan-500/50 data-[state=checked]:bg-cyan-600 data-[state=checked]:border-cyan-600 flex-shrink-0"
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
    <div className="bg-black/40 backdrop-blur-xl rounded-2xl border border-cyan-500/20 p-6 shadow-xl flex flex-col w-full">
      {/* Header */}
      <div className="mb-6 flex-shrink-0">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-2">
            <Filter className="w-5 h-5 text-cyan-500" />
            <h2 className="text-xl font-bold text-white">Filters</h2>
          </div>
          {activeFilterCount > 0 && (
            <Badge
              variant="secondary"
              className="bg-cyan-500/20 text-cyan-400 border-cyan-500/30"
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
          className="w-full mb-6 bg-cyan-950/30 hover:bg-cyan-900/50 border-cyan-500/30 text-cyan-200 hover:text-white flex-shrink-0 transition-colors"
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
