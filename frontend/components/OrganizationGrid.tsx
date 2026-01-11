"use client"

import { memo } from "react"
import { motion } from "framer-motion"
import { Organization } from "@/lib/api"
import OrganizationListItem from "./OrganizationListItem"
import OrganizationCard from "./OrganizationCard"

interface OrganizationGridProps {
  organizations: Organization[]
  onCompareToggle?: (orgId: string, checked: boolean) => void
  onOrgClick?: (slug: string) => void
  selectedForCompare?: Set<string>
  sidebarCollapsed?: boolean
  showWishlist?: boolean
  viewMode?: "grid" | "list"
}

const OrganizationGrid = memo(function OrganizationGrid({
  organizations,
  onCompareToggle,
  onOrgClick,
  selectedForCompare,
  sidebarCollapsed = false,
  showWishlist = true,
  viewMode = "grid",
}: OrganizationGridProps) {
  if (viewMode === "list") {
    return (
      <div className="flex flex-col gap-3">
        {organizations.map((org, index) => (
          <motion.div
            key={org._id}
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.4, delay: index * 0.05 }}
          >
            <OrganizationListItem
              organization={org}
              onCompareToggle={onCompareToggle}
              onOrgClick={onOrgClick}
              isSelected={selectedForCompare?.has(org.slug)}
              showWishlist={showWishlist}
            />
          </motion.div>
        ))}
      </div>
    )
  }

  // Show 3 columns when sidebar is expanded, 4 when collapsed
  // Show 3 columns when sidebar is expanded, 4 when collapsed
  const gridCols = sidebarCollapsed
    ? "grid-cols-1 md:grid-cols-2 lg:grid-cols-4 xl:grid-cols-5"
    : "grid-cols-1 md:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4"

  return (
    <div className={`grid ${gridCols} gap-3 sm:gap-4`}>
      {organizations.map((org, index) => (
        <motion.div
          key={org._id}
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: index * 0.05 }}
        >
          <OrganizationCard
            organization={org}
            onCompareToggle={onCompareToggle}
            onOrgClick={onOrgClick}
            isSelected={selectedForCompare?.has(org.slug)}
            showWishlist={showWishlist}
            priority={index < 6} // Prioritize first 6 cards (above the fold)
          />
        </motion.div>
      ))}
    </div>
  )
})

export default OrganizationGrid
