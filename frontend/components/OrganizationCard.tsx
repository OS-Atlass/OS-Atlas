"use client"

import Image from "next/image"
import { memo } from "react"
import { Organization } from "@/lib/api"
import WishlistButton from "./WishlistButton"

interface OrganizationCardProps {
  organization: Organization
  onCompareToggle?: (orgId: string, checked: boolean) => void
  isSelected?: boolean
}

// Memoize program color function
const getProgramColor = (program: string) => {
  switch (program) {
    case "GSoC":
      return "bg-blue-100 dark:bg-blue-900/30 text-blue-800 dark:text-blue-200 border-blue-200 dark:border-blue-800"
    case "LFX":
      return "bg-purple-100 dark:bg-purple-900/30 text-purple-800 dark:text-purple-200 border-purple-200 dark:border-purple-800"
    case "SoB":
      return "bg-orange-100 dark:bg-orange-900/30 text-orange-800 dark:text-orange-200 border-orange-200 dark:border-orange-800"
    case "ESoC":
      return "bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-200 border-green-200 dark:border-green-800"
    default:
      return "bg-muted text-muted-foreground border-border"
  }
}

const OrganizationCard = memo(function OrganizationCard({
  organization,
  onCompareToggle,
  isSelected = false,
}: OrganizationCardProps) {
  const handleCompareChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    e.stopPropagation()
    onCompareToggle?.(organization._id, e.target.checked)
  }

  return (
    <div className="relative bg-card rounded-lg p-4 border border-border shadow-md hover:border-blue-500 dark:hover:border-blue-400 hover:shadow-lg transition-all duration-200 h-full">
      {/* Top-right actions */}
      <div className="absolute top-2 right-2 flex flex-col items-end gap-1.5 z-20">
        <div className="flex-shrink-0">
          <WishlistButton
            organizationId={organization._id}
            organizationName={organization.name}
            variant="icon"
          />
        </div>
        {onCompareToggle && (
          <label
            className="flex items-center gap-1 px-1.5 py-0.5 rounded bg-background/95 backdrop-blur-sm border border-border hover:bg-accent cursor-pointer text-xs whitespace-nowrap shadow-sm"
            onClick={(e) => e.stopPropagation()}
          >
            <input
              type="checkbox"
              checked={isSelected}
              onChange={handleCompareChange}
              className="w-3 h-3 text-primary border-gray-300 dark:border-gray-600 rounded focus:ring-primary flex-shrink-0"
            />
            <span className="text-foreground text-[10px] leading-tight">
              Compare
            </span>
          </label>
        )}
      </div>

      <a href={`/organizations/${organization.slug}`} className="block">
        {/* Logo and Name */}
        <div className="flex items-start gap-3 mb-3">
          {organization.image_url ? (
            <div className="flex-shrink-0 w-12 h-12 relative">
              <Image
                src={organization.image_url}
                alt={`${organization.name} logo`}
                fill
                className="object-contain"
                loading="lazy"
                style={{
                  backgroundColor:
                    organization.image_background_color || "transparent",
                }}
                onError={(e) => {
                  e.currentTarget.style.display = "none"
                }}
              />
            </div>
          ) : (
            <div className="flex-shrink-0 w-12 h-12 bg-muted rounded flex items-center justify-center text-muted-foreground text-xs font-semibold">
              {organization.name.substring(0, 2).toUpperCase()}
            </div>
          )}
          <h3 className="font-semibold text-lg text-foreground line-clamp-2 flex-1 min-w-0 pr-28">
            {organization.name}
          </h3>
        </div>

        {/* Description */}
        <p className="text-sm text-muted-foreground mb-3 line-clamp-2">
          {organization.description}
        </p>

        {/* Community Health Badges */}
        {organization.community_health && (
          <div className="flex flex-wrap gap-2 mb-3">
            {organization.community_health.beginner_friendly_score !==
              undefined && (
              <div
                className="flex items-center gap-1 px-2 py-1 text-xs font-medium rounded-full bg-emerald-100 dark:bg-emerald-900/30 text-emerald-800 dark:text-emerald-200 border border-emerald-200 dark:border-emerald-800"
                title={`Beginner Friendliness Score: ${organization.community_health.beginner_friendly_score}/5`}
              >
                <span>🌱</span>
                <span>
                  {organization.community_health.beginner_friendly_score}/5
                </span>
              </div>
            )}
            {organization.community_health.response_time_score !==
              undefined && (
              <div
                className="flex items-center gap-1 px-2 py-1 text-xs font-medium rounded-full bg-blue-100 dark:bg-blue-900/30 text-blue-800 dark:text-blue-200 border border-blue-200 dark:border-blue-800"
                title={`Response Time Score: ${organization.community_health.response_time_score}/100`}
              >
                <span>⚡</span>
                <span>
                  {organization.community_health.response_time_score}/100
                </span>
              </div>
            )}
            {organization.community_health.activity_score !== undefined && (
              <div
                className="flex items-center gap-1 px-2 py-1 text-xs font-medium rounded-full bg-purple-100 dark:bg-purple-900/30 text-purple-800 dark:text-purple-200 border border-purple-200 dark:border-purple-800"
                title={`Activity Score: ${organization.community_health.activity_score}/100`}
              >
                <span>📊</span>
                <span>{organization.community_health.activity_score}/100</span>
              </div>
            )}
            {organization.community_health.good_first_issues_count !==
              undefined &&
              organization.community_health.good_first_issues_count > 0 && (
                <div
                  className="flex items-center gap-1 px-2 py-1 text-xs font-medium rounded-full bg-amber-100 dark:bg-amber-900/30 text-amber-800 dark:text-amber-200 border border-amber-200 dark:border-amber-800"
                  title={`Good First Issues: ${organization.community_health.good_first_issues_count}`}
                >
                  <span>🎯</span>
                  <span>
                    {organization.community_health.good_first_issues_count}{" "}
                    issues
                  </span>
                </div>
              )}
          </div>
        )}

        {/* Category Tags */}
        {organization.category && (
          <div className="flex flex-wrap gap-2 mb-3">
            <span className="px-2 py-1 text-xs font-medium rounded-full bg-orange-100 dark:bg-orange-900/30 text-orange-800 dark:text-orange-200 border border-orange-200 dark:border-orange-800">
              {organization.category}
            </span>
          </div>
        )}

        {/* Participation Info */}
        <div className="mb-3 space-y-2">
          {organization.participation.map((participation, index) => (
            <div key={index} className="flex items-center gap-2 flex-wrap">
              <span
                className={`px-2 py-1 text-xs font-medium rounded-full border ${getProgramColor(
                  participation.program
                )}`}
              >
                {participation.program}
              </span>
              <div className="flex flex-wrap gap-1">
                {participation.years
                  .sort((a, b) => b - a)
                  .slice(0, 5)
                  .map((year) => (
                    <span
                      key={year}
                      className="px-2 py-1 text-xs font-medium rounded-full bg-blue-100 dark:bg-blue-900/30 text-blue-800 dark:text-blue-200 border border-blue-200 dark:border-blue-800"
                    >
                      {year}
                    </span>
                  ))}
                {participation.years.length > 5 && (
                  <span className="px-2 py-1 text-xs text-muted-foreground">
                    +{participation.years.length - 5} more
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>

        {/* Technologies */}
        {organization.technologies && organization.technologies.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {organization.technologies.slice(0, 6).map((tech, index) => (
              <span
                key={index}
                className="px-2 py-1 text-xs font-medium rounded-full bg-muted text-foreground border border-border"
              >
                {tech}
              </span>
            ))}
            {organization.technologies.length > 6 && (
              <span className="px-2 py-1 text-xs text-muted-foreground">
                {organization.technologies.length - 6} more
              </span>
            )}
          </div>
        )}
      </a>
    </div>
  )
})

export default OrganizationCard
