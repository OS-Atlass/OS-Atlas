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
  }
  selectedPrograms: ProgramName[]
  selectedYears: number[]
  selectedCategories: string[]
  selectedTechnologies: string[]
  selectedTopics: string[]
  onProgramToggle: (program: ProgramName) => void
  onYearToggle: (year: number) => void
  onCategoryToggle: (category: string) => void
  onTechnologyToggle: (technology: string) => void
  onTopicToggle: (topic: string) => void
  onClearAll: () => void
}

export default function FilterSidebar({
  filterOptions,
  selectedPrograms,
  selectedYears,
  selectedCategories,
  selectedTechnologies,
  selectedTopics,
  onProgramToggle,
  onYearToggle,
  onCategoryToggle,
  onTechnologyToggle,
  onTopicToggle,
  onClearAll,
}: FilterSidebarProps) {
  const [programSearch, setProgramSearch] = useState("")
  const [yearSearch, setYearSearch] = useState("")
  const [categorySearch, setCategorySearch] = useState("")
  const [technologySearch, setTechnologySearch] = useState("")
  const [topicSearch, setTopicSearch] = useState("")

  // Get unique values from filterOptions
  const allPrograms: ProgramName[] = ["GSoC", "LFX", "SoB", "ESoC"]
  const allYears = filterOptions.years || []
  const allCategories = filterOptions.categories || []
  const allTechnologies = filterOptions.technologies || []
  const allTopics = filterOptions.topics || []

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

  const hasActiveFilters =
    selectedPrograms.length > 0 ||
    selectedYears.length > 0 ||
    selectedCategories.length > 0 ||
    selectedTechnologies.length > 0 ||
    selectedTopics.length > 0

  return (
    <div className="w-64 bg-muted p-4 h-screen overflow-y-auto sticky top-0 border-r border-border">
      {/* Title */}
      <h2 className="text-xl font-bold text-foreground mb-4">
        Mentorship Programs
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
      <div className="mb-6">
        <h3 className="text-sm font-semibold text-foreground mb-2">Programs</h3>
        <div className="relative mb-2">
          <input
            type="text"
            placeholder="Search programs"
            value={programSearch}
            onChange={(e) => setProgramSearch(e.target.value)}
            className="w-full px-3 py-2 text-sm border border-input bg-background text-foreground rounded-md focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent"
          />
          <svg
            className="absolute right-2 top-2.5 w-4 h-4 text-muted-foreground"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
            />
          </svg>
        </div>
        <div className="space-y-1 max-h-48 overflow-y-auto">
          {filteredPrograms.map((program) => (
            <label
              key={program}
              className="flex items-center gap-2 text-sm text-foreground cursor-pointer hover:bg-accent hover:text-accent-foreground p-1 rounded"
            >
              <input
                type="checkbox"
                checked={selectedPrograms.includes(program)}
                onChange={() => onProgramToggle(program)}
                className="w-4 h-4 text-orange-600 border-input rounded focus:ring-orange-500"
              />
              <span>{program}</span>
            </label>
          ))}
        </div>
      </div>

      {/* Years Section */}
      <div className="mb-6">
        <h3 className="text-sm font-semibold text-foreground mb-2">Years</h3>
        <div className="relative mb-2">
          <input
            type="text"
            placeholder="Search years"
            value={yearSearch}
            onChange={(e) => setYearSearch(e.target.value)}
            className="w-full px-3 py-2 text-sm border border-input bg-background text-foreground rounded-md focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent"
          />
          <svg
            className="absolute right-2 top-2.5 w-4 h-4 text-muted-foreground"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
            />
          </svg>
        </div>
        <div className="space-y-1 max-h-64 overflow-y-auto">
          {filteredYears.map((year) => (
            <label
              key={year}
              className="flex items-center gap-2 text-sm text-foreground cursor-pointer hover:bg-accent hover:text-accent-foreground p-1 rounded"
            >
              <input
                type="checkbox"
                checked={selectedYears.includes(year)}
                onChange={() => onYearToggle(year)}
                className="w-4 h-4 text-orange-600 border-input rounded focus:ring-orange-500"
              />
              <span>{year}</span>
            </label>
          ))}
        </div>
      </div>

      {/* Categories Section */}
      <div className="mb-6">
        <h3 className="text-sm font-semibold text-foreground mb-2">
          Categories
        </h3>
        <div className="relative mb-2">
          <input
            type="text"
            placeholder="Search categories"
            value={categorySearch}
            onChange={(e) => setCategorySearch(e.target.value)}
            className="w-full px-3 py-2 text-sm border border-input bg-background text-foreground rounded-md focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent"
          />
          <svg
            className="absolute right-2 top-2.5 w-4 h-4 text-muted-foreground"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
            />
          </svg>
        </div>
        <div className="space-y-1 max-h-64 overflow-y-auto">
          {filteredCategories.map((category) => (
            <label
              key={category}
              className="flex items-center gap-2 text-sm text-foreground cursor-pointer hover:bg-accent hover:text-accent-foreground p-1 rounded"
            >
              <input
                type="checkbox"
                checked={selectedCategories.includes(category)}
                onChange={() => onCategoryToggle(category)}
                className="w-4 h-4 text-orange-600 border-input rounded focus:ring-orange-500"
              />
              <span>{category}</span>
            </label>
          ))}
        </div>
      </div>

      {/* Technologies Section */}
      <div className="mb-6">
        <h3 className="text-sm font-semibold text-foreground mb-2">
          Technologies
        </h3>
        <div className="relative mb-2">
          <input
            type="text"
            placeholder="Search technologies"
            value={technologySearch}
            onChange={(e) => setTechnologySearch(e.target.value)}
            className="w-full px-3 py-2 text-sm border border-input bg-background text-foreground rounded-md focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent"
          />
          <svg
            className="absolute right-2 top-2.5 w-4 h-4 text-muted-foreground"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
            />
          </svg>
        </div>
        <div className="space-y-1 max-h-64 overflow-y-auto">
          {filteredTechnologies.slice(0, 50).map((technology) => (
            <label
              key={technology}
              className="flex items-center gap-2 text-sm text-foreground cursor-pointer hover:bg-accent hover:text-accent-foreground p-1 rounded"
            >
              <input
                type="checkbox"
                checked={selectedTechnologies.includes(technology)}
                onChange={() => onTechnologyToggle(technology)}
                className="w-4 h-4 text-orange-600 border-input rounded focus:ring-orange-500"
              />
              <span>{technology}</span>
            </label>
          ))}
        </div>
      </div>

      {/* Topics Section */}
      <div className="mb-6">
        <h3 className="text-sm font-semibold text-foreground mb-2">Topics</h3>
        <div className="relative mb-2">
          <input
            type="text"
            placeholder="Search topics"
            value={topicSearch}
            onChange={(e) => setTopicSearch(e.target.value)}
            className="w-full px-3 py-2 text-sm border border-input bg-background text-foreground rounded-md focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent"
          />
          <svg
            className="absolute right-2 top-2.5 w-4 h-4 text-muted-foreground"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
            />
          </svg>
        </div>
        <div className="space-y-1 max-h-64 overflow-y-auto">
          {filteredTopics.slice(0, 50).map((topic) => (
            <label
              key={topic}
              className="flex items-center gap-2 text-sm text-foreground cursor-pointer hover:bg-accent hover:text-accent-foreground p-1 rounded"
            >
              <input
                type="checkbox"
                checked={selectedTopics.includes(topic)}
                onChange={() => onTopicToggle(topic)}
                className="w-4 h-4 text-orange-600 border-input rounded focus:ring-orange-500"
              />
              <span>{topic}</span>
            </label>
          ))}
        </div>
      </div>

      {/* Footer */}
      <div className="mt-8 pt-4 border-t border-border">
        <p className="text-xs text-muted-foreground text-center">
          Made with ❤️ by open-source-tracker
        </p>
      </div>
    </div>
  )
}
