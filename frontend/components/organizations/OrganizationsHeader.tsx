"use client"

import { Search, Grid, List, SlidersHorizontal } from "lucide-react"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"

interface OrganizationsHeaderProps {
    searchQuery: string
    onSearchChange: (value: string) => void
    totalResults: number
    loading: boolean
    viewMode: "grid" | "list"
    onViewModeChange: (mode: "grid" | "list") => void
    onMobileFilterOpen: () => void
    activeFilterCount: number
}

export default function OrganizationsHeader({
    searchQuery,
    onSearchChange,
    totalResults,
    loading,
    viewMode,
    onViewModeChange,
    onMobileFilterOpen,
    activeFilterCount,
}: OrganizationsHeaderProps) {
    return (
        <div className="sticky top-16 z-40 -mx-4 sm:-mx-6 lg:-mx-8 px-4 sm:px-6 lg:px-8 py-3 bg-black/80 backdrop-blur-xl border-b border-zinc-800 mb-6 transition-all duration-200">
            <div className="max-w-7xl mx-auto">
                <div className="flex items-center gap-4">
                    <div className="flex-1 relative group">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500 group-focus-within:text-purple-400 transition-colors" />
                        <Input
                            type="text"
                            placeholder="Search organizations, technologies..."
                            value={searchQuery}
                            onChange={(e) => onSearchChange(e.target.value)}
                            className="pl-10 pr-10 bg-zinc-900/50 border-zinc-800 text-white placeholder:text-zinc-500 focus:border-purple-500/50 focus:bg-zinc-900/80 focus:ring-1 focus:ring-purple-500/20 h-11 rounded-xl w-full transition-all"
                        />
                    </div>

                    <div className="flex items-center gap-2">
                        <Button
                            variant="outline"
                            size="icon"
                            onClick={onMobileFilterOpen}
                            className="md:hidden bg-zinc-900/50 border-zinc-800 text-zinc-400 hover:text-white hover:bg-zinc-800 hover:border-zinc-700 relative h-11 w-11 rounded-xl"
                        >
                            <SlidersHorizontal className="w-4 h-4" />
                            {activeFilterCount > 0 && (
                                <span className="absolute -top-1 -right-1 w-3 h-3 bg-purple-500 rounded-full border-2 border-zinc-950" />
                            )}
                        </Button>
                        <div className="hidden md:flex bg-zinc-900/50 border border-zinc-800 rounded-xl p-1">
                            <button
                                onClick={() => onViewModeChange("grid")}
                                className={`p-2 rounded-lg transition-all ${viewMode === "grid"
                                    ? "bg-zinc-800 text-white shadow-sm"
                                    : "text-zinc-500 hover:text-zinc-300"
                                    }`}
                                title="Grid view"
                            >
                                <Grid className="w-4 h-4" />
                            </button>
                            <button
                                onClick={() => onViewModeChange("list")}
                                className={`p-2 rounded-lg transition-all ${viewMode === "list"
                                    ? "bg-zinc-800 text-white shadow-sm"
                                    : "text-zinc-500 hover:text-zinc-300"
                                    }`}
                                title="List view"
                            >
                                <List className="w-4 h-4" />
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    )
}
