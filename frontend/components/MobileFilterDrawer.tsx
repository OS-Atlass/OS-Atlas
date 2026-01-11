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
  open?: boolean
  onOpenChange?: (open: boolean) => void
}

export default function MobileFilterDrawer(props: MobileFilterDrawerProps) {
  const {
    activeFilterCount,
    open: controlledOpen,
    onOpenChange: controlledOnOpenChange,
    ...filterProps
  } = props
  const [internalOpen, setInternalOpen] = useState(false)

  const isControlled = controlledOpen !== undefined
  const open = isControlled ? controlledOpen : internalOpen
  const onOpenChange = isControlled ? controlledOnOpenChange : setInternalOpen

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetTrigger asChild>
        <button className="w-full px-4 py-3 bg-[#271E37]/40 backdrop-blur-md border border-[#8A6FA0]/30 rounded-xl font-medium text-white hover:bg-[#271E37]/60 transition-colors shadow-lg flex items-center justify-center gap-2">
          <Filter className="w-5 h-5" />
          <span>Filters</span>
          {activeFilterCount > 0 && (
            <Badge
              variant="secondary"
              className="bg-[#8A6FA0]/30 text-[#B899D6] border-[#8A6FA0]/50 ml-1"
            >
              {activeFilterCount}
            </Badge>
          )}
        </button>
      </SheetTrigger>
      <SheetContent
        side="left"
        className="w-full sm:max-w-md bg-[#1a1325] border-[#8A6FA0]/30 p-0 overflow-hidden"
      >
        <SheetHeader className="p-6 pb-4 border-b border-[#8A6FA0]/20">
          <SheetTitle className="text-white text-xl font-bold flex items-center gap-2">
            <Filter className="w-5 h-5 text-[#B899D6]" />
            Filters
            {activeFilterCount > 0 && (
              <Badge
                variant="secondary"
                className="bg-[#8A6FA0]/30 text-[#B899D6] border-[#8A6FA0]/50 ml-2"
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
