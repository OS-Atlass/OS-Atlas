"use client"

import { memo } from "react"
import { Organization } from "@/lib/api"
import OrganizationCard from "./OrganizationCard"

interface OrganizationGridProps {
  organizations: Organization[]
  onCompareToggle?: (orgId: string, checked: boolean) => void
  selectedForCompare?: Set<string>
  sidebarCollapsed?: boolean
  showWishlist?: boolean
}

const OrganizationGrid = memo(function OrganizationGrid({
  organizations,
  onCompareToggle,
  selectedForCompare,
  sidebarCollapsed = false,
  showWishlist = true,
}: OrganizationGridProps) {
  if (organizations.length === 0) {
    return (
      <div className="text-center py-12">
        <p className="text-gray-500 text-lg">
          No organizations found matching your filters.
        </p>
        <p className="text-gray-400 text-sm mt-2">
          Try adjusting your search or filter criteria.
        </p>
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
          isSelected={selectedForCompare?.has(org._id)}
          showWishlist={showWishlist}
          priority={index < 6} // Prioritize first 6 cards (above the fold)
        />
      ))}
    </div>
  )
})

export default OrganizationGrid
