"use client"

import { X } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"

type ProgramName = "GSoC" | "LFX" | "SoB" | "ESoC"

interface ActiveFilterChipsProps {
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

export default function ActiveFilterChips({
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
}: ActiveFilterChipsProps) {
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

  if (!hasActiveFilters) return null

  return (
    <div className="flex flex-wrap items-center gap-2 mb-4">
      {!isProgramFromURL &&
        selectedPrograms.map((program) => (
          <Badge
            key={program}
            variant="secondary"
            className="bg-accent/20 dark:bg-[#8A6FA0]/30 text-accent dark:text-[#B899D6] border-accent/50 dark:border-[#8A6FA0]/50 px-3 py-1.5 flex items-center gap-2 font-medium"
          >
            <span>{program}</span>
            <button
              onClick={() => onProgramToggle(program)}
              className="hover:bg-accent/30 dark:hover:bg-[#8A6FA0]/40 rounded-full p-0.5 transition-colors"
            >
              <X className="w-3 h-3" />
            </button>
          </Badge>
        ))}

      {selectedYears.map((year) => (
        <Badge
          key={year}
          variant="secondary"
          className="bg-[#8A6FA0]/30 text-[#B899D6] border-[#8A6FA0]/50 px-3 py-1.5 flex items-center gap-2"
        >
          <span>{year}</span>
          <button
            onClick={() => onYearToggle(year)}
            className="hover:bg-accent/30 dark:hover:bg-[#8A6FA0]/40 rounded-full p-0.5 transition-colors"
          >
            <X className="w-3 h-3" />
          </button>
        </Badge>
      ))}

      {selectedCategories.map((category) => (
        <Badge
          key={category}
          variant="secondary"
          className="bg-[#8A6FA0]/30 text-[#B899D6] border-[#8A6FA0]/50 px-3 py-1.5 flex items-center gap-2"
        >
          <span>{category}</span>
          <button
            onClick={() => onCategoryToggle(category)}
            className="hover:bg-accent/30 dark:hover:bg-[#8A6FA0]/40 rounded-full p-0.5 transition-colors"
          >
            <X className="w-3 h-3" />
          </button>
        </Badge>
      ))}

      {selectedTechnologies.slice(0, 3).map((tech) => (
        <Badge
          key={tech}
          variant="secondary"
          className="bg-[#8A6FA0]/30 text-[#B899D6] border-[#8A6FA0]/50 px-3 py-1.5 flex items-center gap-2"
        >
          <span>{tech}</span>
          <button
            onClick={() => onTechnologyToggle(tech)}
            className="hover:bg-accent/30 dark:hover:bg-[#8A6FA0]/40 rounded-full p-0.5 transition-colors"
          >
            <X className="w-3 h-3" />
          </button>
        </Badge>
      ))}

      {selectedTechnologies.length > 3 && (
        <Badge
          variant="secondary"
          className="bg-[#8A6FA0]/30 text-[#B899D6] border-[#8A6FA0]/50 px-3 py-1.5"
        >
          +{selectedTechnologies.length - 3} more
        </Badge>
      )}

      {selectedTopics.slice(0, 2).map((topic) => (
        <Badge
          key={topic}
          variant="secondary"
          className="bg-[#8A6FA0]/30 text-[#B899D6] border-[#8A6FA0]/50 px-3 py-1.5 flex items-center gap-2"
        >
          <span>{topic}</span>
          <button
            onClick={() => onTopicToggle(topic)}
            className="hover:bg-accent/30 dark:hover:bg-[#8A6FA0]/40 rounded-full p-0.5 transition-colors"
          >
            <X className="w-3 h-3" />
          </button>
        </Badge>
      ))}

      {selectedTopics.length > 2 && (
        <Badge
          variant="secondary"
          className="bg-[#8A6FA0]/30 text-[#B899D6] border-[#8A6FA0]/50 px-3 py-1.5"
        >
          +{selectedTopics.length - 2} more
        </Badge>
      )}

      {selectedContributionTypes.map((type) => (
        <Badge
          key={type}
          variant="secondary"
          className="bg-[#8A6FA0]/30 text-[#B899D6] border-[#8A6FA0]/50 px-3 py-1.5 flex items-center gap-2"
        >
          <span>{type}</span>
          <button
            onClick={() => onContributionTypeToggle(type)}
            className="hover:bg-accent/30 dark:hover:bg-[#8A6FA0]/40 rounded-full p-0.5 transition-colors"
          >
            <X className="w-3 h-3" />
          </button>
        </Badge>
      ))}

      {selectedDifficulties.map((difficulty) => (
        <Badge
          key={difficulty}
          variant="secondary"
          className="bg-[#8A6FA0]/30 text-[#B899D6] border-[#8A6FA0]/50 px-3 py-1.5 flex items-center gap-2"
        >
          <span>{difficulty}</span>
          <button
            onClick={() => onDifficultyToggle(difficulty)}
            className="hover:bg-accent/30 dark:hover:bg-[#8A6FA0]/40 rounded-full p-0.5 transition-colors"
          >
            <X className="w-3 h-3" />
          </button>
        </Badge>
      ))}

      {selectedEligibility.map((eligibility) => (
        <Badge
          key={eligibility}
          variant="secondary"
          className="bg-[#8A6FA0]/30 text-[#B899D6] border-[#8A6FA0]/50 px-3 py-1.5 flex items-center gap-2"
        >
          <span>{eligibility}</span>
          <button
            onClick={() => onEligibilityToggle(eligibility)}
            className="hover:bg-accent/30 dark:hover:bg-[#8A6FA0]/40 rounded-full p-0.5 transition-colors"
          >
            <X className="w-3 h-3" />
          </button>
        </Badge>
      ))}

      {selectedCommunicationChannels.map((channel) => (
        <Badge
          key={channel}
          variant="secondary"
          className="bg-[#8A6FA0]/30 text-[#B899D6] border-[#8A6FA0]/50 px-3 py-1.5 flex items-center gap-2"
        >
          <span>{channel}</span>
          <button
            onClick={() => onCommunicationChannelToggle(channel)}
            className="hover:bg-accent/30 dark:hover:bg-[#8A6FA0]/40 rounded-full p-0.5 transition-colors"
          >
            <X className="w-3 h-3" />
          </button>
        </Badge>
      ))}

      {minScore !== null && (
        <Badge
          variant="secondary"
          className="bg-accent/20 dark:bg-[#8A6FA0]/30 text-accent dark:text-[#B899D6] border-accent/50 dark:border-[#8A6FA0]/50 px-3 py-1.5 flex items-center gap-2 font-medium"
        >
          <span>Score: {minScore}+</span>
          <button
            onClick={() => onMinScoreChange(null)}
            className="hover:bg-accent/30 dark:hover:bg-[#8A6FA0]/40 rounded-full p-0.5 transition-colors"
          >
            <X className="w-3 h-3" />
          </button>
        </Badge>
      )}

      <Button
        onClick={onClearAll}
        variant="ghost"
        size="sm"
        className="text-accent dark:text-[#B899D6] hover:text-foreground dark:hover:text-white hover:bg-muted dark:hover:bg-[#271E37]/40 h-8 px-3 font-medium"
      >
        <X className="w-3 h-3 mr-1" />
        Clear all
      </Button>
    </div>
  )
}
