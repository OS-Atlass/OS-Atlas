"use client"

import { memo } from "react"
import { Organization } from "@/lib/api"
import OrganizationListItem from "./OrganizationListItem"
import OrganizationCard from "./OrganizationCard"

interface OrganizationGridProps {
  organizations: Organization[]
  onCompareToggle?: (orgId: string, checked: boolean) => void
  selectedForCompare?: Set<string>
  sidebarCollapsed?: boolean
  showWishlist?: boolean
  viewMode?: "grid" | "list"
}

const OrganizationGrid = memo(function OrganizationGrid({
  organizations,
  onCompareToggle,
  selectedForCompare,
  sidebarCollapsed = false,
  showWishlist = true,
  viewMode = "grid",
}: OrganizationGridProps) {
  if (organizations.length === 0) {
    return (
      <div className="text-center py-12">
        <p className="text-white/60 text-lg">
          No organizations found matching your filters.
        </p>
        <p className="text-white/40 text-sm mt-2">
          Try adjusting your search or filter criteria.
        </p>
      </div>
    )
  }

  if (viewMode === "list") {
    return (
      <div className="flex flex-col gap-3">
        {organizations.map((org) => (
          <OrganizationListItem
            key={org._id}
            organization={org}
            onCompareToggle={onCompareToggle}
            isSelected={selectedForCompare?.has(org.slug)}
            showWishlist={showWishlist}
          />
        ))}
      </div>
    )
  }

  // Show 3 columns when sidebar is expanded, 4 when collapsed
  const gridCols = sidebarCollapsed
    ? "grid-cols-1 md:grid-cols-2 lg:grid-cols-4"
    : "grid-cols-1 md:grid-cols-2 lg:grid-cols-3"

  return (
    <div className={`grid ${gridCols} gap-3 sm:gap-4`}>
      {organizations.map((org, index) => (
        <OrganizationCard
          key={org._id}
          organization={org}
          onCompareToggle={onCompareToggle}
          isSelected={selectedForCompare?.has(org.slug)}
          showWishlist={showWishlist}
          priority={index < 6} // Prioritize first 6 cards (above the fold)
        />
      ))}
    </div>
  )
})

export default OrganizationGrid
