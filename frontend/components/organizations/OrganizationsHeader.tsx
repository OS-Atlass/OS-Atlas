"use client"

import { Search, Grid, List, SlidersHorizontal } from "lucide-react"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { useAuth } from "@/contexts/AuthContext"
import { useRouter } from "next/navigation"

interface OrganizationsHeaderProps {
  searchQuery: string
  onSearchChange: (value: string) => void

  viewMode: "grid" | "list"
  onViewModeChange: (mode: "grid" | "list") => void
  onMobileFilterOpen: () => void
  activeFilterCount: number
  className?: string
}

export default function OrganizationsHeader({
  searchQuery,
  onSearchChange,

  viewMode,
  onViewModeChange,
  onMobileFilterOpen,
  activeFilterCount,
  selectedPrograms = [],
  onProgramToggle,
  selectedForCompare = new Set(),
  totalResults = 0,
  className,
}: OrganizationsHeaderProps & {
  selectedPrograms?: string[]
  onProgramToggle?: (program: "GSoC" | "LFX" | "SoB" | "ESoC") => void
  selectedForCompare?: Set<string>
  totalResults?: number
}) {
  const programs = ["GSoC", "LFX", "SoB", "ESoC"] as const
  const { isAuthenticated } = useAuth()
  const router = useRouter()

  const handleCompareClick = () => {
    const compareUrl = `/dashboard/compare?orgs=${Array.from(selectedForCompare).join(",")}`
    const token =
      typeof window !== "undefined" ? localStorage.getItem("auth_token") : null
    if (!isAuthenticated && !token) {
      router.push("/login")
    } else {
      router.push(compareUrl)
    }
  }

  return (
    <div className={cn("w-full transition-all duration-200", className)}>
      <div className="w-full max-w-none">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          {/* Left: Program Tabs */}
          <div className="flex items-center gap-2 overflow-x-auto pb-2 md:pb-0 scrollbar-hide">
            <button
              onClick={() => {
                if (selectedPrograms.length > 0) {
                  // Since handleProgramToggle currently only supports single selection or clearing,
                  // Toggling the first selected item will clear the array in useOrganizations.
                  onProgramToggle?.(
                    selectedPrograms[0] as "GSoC" | "LFX" | "SoB" | "ESoC"
                  )
                }
              }}
              className={`px-4 py-2 rounded-xl text-sm font-bold transition-all whitespace-nowrap border ${
                selectedPrograms.length === 0
                  ? "bg-cyan-500/10 border-cyan-500/50 text-cyan-400 shadow-[0_0_10px_-5px_rgba(6,182,212,0.3)]"
                  : "bg-zinc-900/50 border-white/5 text-zinc-400 hover:text-white hover:bg-zinc-900 hover:border-white/10"
              }`}
            >
              All
            </button>
            {programs.map((program) => {
              const isSelected = selectedPrograms.includes(program)
              return (
                <button
                  key={program}
                  onClick={() => onProgramToggle?.(program)}
                  className={`px-4 py-2 rounded-xl text-sm font-bold transition-all whitespace-nowrap border ${
                    isSelected
                      ? "bg-cyan-500/10 border-cyan-500/50 text-cyan-400 shadow-[0_0_10px_-5px_rgba(6,182,212,0.3)]"
                      : "bg-zinc-900/50 border-white/5 text-zinc-400 hover:text-white hover:bg-zinc-900 hover:border-white/10"
                  }`}
                >
                  {program}
                </button>
              )
            })}
          </div>

          {/* Right: Search & View Toggle */}
          <div className="flex items-center gap-3 flex-1 md:flex-none w-full md:w-auto">
            {selectedForCompare.size > 0 && (
              <Button
                disabled={selectedForCompare.size < 2}
                title={
                  selectedForCompare.size < 2
                    ? "Select at least 2 organizations to compare"
                    : ""
                }
                onClick={handleCompareClick}
                className="bg-cyan-500 text-black hover:bg-cyan-400 font-bold rounded-xl animate-in fade-in slide-in-from-right-4 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Compare ({selectedForCompare.size})
              </Button>
            )}
            <div className="relative group flex-1 md:w-64 lg:w-80">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500 group-focus-within:text-cyan-400 transition-colors z-10" />
              <Input
                type="text"
                placeholder="Search organizations..."
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                className="pl-10 pr-4 bg-zinc-900/20 border-white/5 text-white placeholder:text-zinc-600 focus:border-cyan-500/30 focus:bg-zinc-900/40 focus:ring-1 focus:ring-cyan-500/10 h-11 rounded-xl w-full transition-all backdrop-blur-md text-sm"
              />
            </div>

            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="icon"
                onClick={onMobileFilterOpen}
                className="md:hidden bg-zinc-900/50 border-zinc-800 text-zinc-400 hover:text-cyan-400 hover:bg-zinc-900 hover:border-cyan-500/30 relative h-10 w-10 rounded-xl"
              >
                <SlidersHorizontal className="w-4 h-4" />
                {activeFilterCount > 0 && (
                  <span className="absolute -top-1 -right-1 w-2.5 h-2.5 bg-cyan-500 rounded-full border-2 border-black shadow-[0_0_10px_rgba(6,182,212,0.5)]" />
                )}
              </Button>
              <div className="hidden md:flex bg-zinc-900/50 border border-zinc-800 rounded-xl p-1 gap-1">
                <button
                  onClick={() => onViewModeChange("grid")}
                  className={`p-2 rounded-lg transition-all ${
                    viewMode === "grid"
                      ? "bg-zinc-800 text-cyan-400 shadow-sm"
                      : "text-zinc-500 hover:text-zinc-300 hover:bg-zinc-800/50"
                  }`}
                  title="Grid view"
                >
                  <Grid className="w-4 h-4" />
                </button>
                <button
                  onClick={() => onViewModeChange("list")}
                  className={`p-2 rounded-lg transition-all ${
                    viewMode === "list"
                      ? "bg-zinc-800 text-cyan-400 shadow-sm"
                      : "text-zinc-500 hover:text-zinc-300 hover:bg-zinc-800/50"
                  }`}
                  title="List view"
                >
                  <List className="w-4 h-4" />
                </button>
              </div>

              {/* Divider */}
              <div className="hidden lg:block w-px h-8 bg-zinc-800 mx-1" />

              {/* Total Results - Desktop */}
              <div className="hidden lg:flex px-4 py-2 rounded-xl bg-zinc-900/80 border border-white/10 text-white font-bold text-sm shadow-lg whitespace-nowrap min-w-[120px] items-center justify-center backdrop-blur-md">
                {totalResults} results
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
