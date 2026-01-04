"use client"

import { useState } from "react"
import { Filter } from "lucide-react"
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet"
import { Badge } from "@/components/ui/badge"
import FilterSidebar, { FilterSidebarProps } from "./FilterSidebar"

export type MobileFilterDrawerProps = FilterSidebarProps & {
  activeFilterCount: number
}

export default function MobileFilterDrawer(props: MobileFilterDrawerProps) {
  const { activeFilterCount, ...filterProps } = props
  const [open, setOpen] = useState(false)

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <button className="w-full px-4 py-3 bg-zinc-900/60 backdrop-blur-xl border border-zinc-800 rounded-xl font-bold text-white hover:bg-zinc-800/80 transition-colors shadow-lg flex items-center justify-center gap-2 hover:border-purple-500/30">
          <Filter className="w-5 h-5" />
          <span>Filters</span>
          {activeFilterCount > 0 && (
            <Badge
              variant="secondary"
              className="bg-purple-500/10 text-purple-400 border-purple-500/20 ml-1"
            >
              {activeFilterCount}
            </Badge>
          )}
        </button>
      </SheetTrigger>
      <SheetContent
        side="left"
        className="w-full sm:max-w-md bg-zinc-950 border-zinc-800 p-0 overflow-hidden"
      >
        <SheetHeader className="p-6 pb-4 border-b border-zinc-800">
          <SheetTitle className="text-white text-xl font-bold flex items-center gap-2">
            <Filter className="w-5 h-5 text-purple-400" />
            Filters
            {activeFilterCount > 0 && (
              <Badge
                variant="secondary"
                className="bg-purple-500/10 text-purple-400 border-purple-500/20 ml-2"
              >
                {activeFilterCount}
              </Badge>
            )}
          </SheetTitle>
        </SheetHeader>
        <div className="h-[calc(100vh-80px)] overflow-y-auto scrollbar-hide">
          <div className="p-6">
            <FilterSidebar {...filterProps} />
          </div>
        </div>
      </SheetContent>
    </Sheet>
  )
}
