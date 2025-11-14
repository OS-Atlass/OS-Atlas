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
    <div className="group relative bg-card/80 backdrop-blur-sm rounded-2xl p-5 border-2 border-border/50 shadow-sm hover:border-orange-500/50 dark:hover:border-orange-400/50 hover:shadow-2xl transition-all duration-300 h-full overflow-hidden">
      {/* Gradient overlay on hover */}
      <div className="absolute inset-0 bg-gradient-to-br from-orange-500/0 via-purple-500/0 to-blue-500/0 group-hover:from-orange-500/5 group-hover:via-purple-500/5 group-hover:to-blue-500/5 transition-all duration-300 rounded-2xl" />
      
      {/* Shine effect */}
      <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/5 to-transparent translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-1000 rounded-2xl" />
      
      {/* Top-right actions */}
      <div className="absolute top-3 right-3 flex flex-col items-end gap-2 z-20">
        <div className="flex-shrink-0">
          <WishlistButton
            organizationId={organization._id}
            organizationName={organization.name}
            variant="icon"
          />
        </div>
        {onCompareToggle && (
          <label
            className="flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-background/90 backdrop-blur-md border border-border/50 hover:bg-accent/80 cursor-pointer text-xs whitespace-nowrap shadow-md hover:shadow-lg transition-all duration-200 group-hover:scale-105"
            onClick={(e) => e.stopPropagation()}
          >
            <input
              type="checkbox"
              checked={isSelected}
              onChange={handleCompareChange}
              className="w-3.5 h-3.5 text-primary border-gray-300 dark:border-gray-600 rounded focus:ring-2 focus:ring-primary flex-shrink-0"
            />
            <span className="text-foreground text-[10px] font-medium leading-tight">
              Compare
            </span>
          </label>
        )}
      </div>

      <a href={`/organizations/${organization.slug}`} className="block relative z-10">
        {/* Logo and Name */}
        <div className="flex items-start gap-4 mb-4">
          {organization.image_url ? (
            <div className="flex-shrink-0 w-14 h-14 relative rounded-xl overflow-hidden bg-gradient-to-br from-muted to-muted/50 p-1.5 group-hover:scale-110 transition-transform duration-300 shadow-md">
              <div className="w-full h-full relative rounded-lg overflow-hidden">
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
            </div>
          ) : (
            <div className="flex-shrink-0 w-14 h-14 bg-gradient-to-br from-orange-500/20 to-purple-500/20 rounded-xl flex items-center justify-center text-foreground text-sm font-bold shadow-md group-hover:scale-110 transition-transform duration-300">
              {organization.name.substring(0, 2).toUpperCase()}
            </div>
          )}
          <h3 className="font-bold text-lg text-foreground line-clamp-2 flex-1 min-w-0 pr-28 group-hover:text-orange-600 dark:group-hover:text-orange-400 transition-colors">
            {organization.name}
          </h3>
        </div>

        {/* Description */}
        <p className="text-sm text-muted-foreground mb-4 line-clamp-2 leading-relaxed">
          {organization.description}
        </p>

        {/* Community Health Badges */}
        {organization.community_health && (
          <div className="flex flex-wrap gap-2 mb-4">
            {organization.community_health.beginner_friendly_score !==
              undefined && (
              <div
                className="flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold rounded-xl bg-gradient-to-r from-emerald-100 to-emerald-50 dark:from-emerald-900/40 dark:to-emerald-800/30 text-emerald-700 dark:text-emerald-300 border border-emerald-300/50 dark:border-emerald-700/50 shadow-sm hover:shadow-md transition-shadow"
                title={`Beginner Friendliness Score: ${organization.community_health.beginner_friendly_score}/5`}
              >
                <span className="text-sm">🌱</span>
                <span>
                  {organization.community_health.beginner_friendly_score}/5
                </span>
              </div>
            )}
            {organization.community_health.response_time_score !==
              undefined && (
              <div
                className="flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold rounded-xl bg-gradient-to-r from-blue-100 to-blue-50 dark:from-blue-900/40 dark:to-blue-800/30 text-blue-700 dark:text-blue-300 border border-blue-300/50 dark:border-blue-700/50 shadow-sm hover:shadow-md transition-shadow"
                title={`Response Time Score: ${organization.community_health.response_time_score}/100`}
              >
                <span className="text-sm">⚡</span>
                <span>
                  {organization.community_health.response_time_score}/100
                </span>
              </div>
            )}
            {organization.community_health.activity_score !== undefined && (
              <div
                className="flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold rounded-xl bg-gradient-to-r from-purple-100 to-purple-50 dark:from-purple-900/40 dark:to-purple-800/30 text-purple-700 dark:text-purple-300 border border-purple-300/50 dark:border-purple-700/50 shadow-sm hover:shadow-md transition-shadow"
                title={`Activity Score: ${organization.community_health.activity_score}/100`}
              >
                <span className="text-sm">📊</span>
                <span>{organization.community_health.activity_score}/100</span>
              </div>
            )}
            {organization.community_health.good_first_issues_count !==
              undefined &&
              organization.community_health.good_first_issues_count > 0 && (
                <div
                  className="flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold rounded-xl bg-gradient-to-r from-amber-100 to-amber-50 dark:from-amber-900/40 dark:to-amber-800/30 text-amber-700 dark:text-amber-300 border border-amber-300/50 dark:border-amber-700/50 shadow-sm hover:shadow-md transition-shadow"
                  title={`Good First Issues: ${organization.community_health.good_first_issues_count}`}
                >
                  <span className="text-sm">🎯</span>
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
          <div className="flex flex-wrap gap-2 mb-4">
            <span className="px-3 py-1.5 text-xs font-semibold rounded-xl bg-gradient-to-r from-orange-500/10 to-orange-600/10 text-orange-700 dark:text-orange-300 border border-orange-300/50 dark:border-orange-700/50 shadow-sm">
              {organization.category}
            </span>
          </div>
        )}

        {/* Participation Info */}
        <div className="mb-4 space-y-2.5">
          {organization.participation.map((participation, index) => (
            <div key={index} className="flex items-center gap-2 flex-wrap">
              <span
                className={`px-3 py-1.5 text-xs font-semibold rounded-xl border shadow-sm ${getProgramColor(
                  participation.program
                )}`}
              >
                {participation.program}
              </span>
              <div className="flex flex-wrap gap-1.5">
                {participation.years
                  .sort((a, b) => b - a)
                  .slice(0, 5)
                  .map((year) => (
                    <span
                      key={year}
                      className="px-2.5 py-1 text-xs font-medium rounded-lg bg-gradient-to-r from-blue-100 to-blue-50 dark:from-blue-900/30 dark:to-blue-800/20 text-blue-700 dark:text-blue-300 border border-blue-300/50 dark:border-blue-700/50 shadow-sm"
                    >
                      {year}
                    </span>
                  ))}
                {participation.years.length > 5 && (
                  <span className="px-2.5 py-1 text-xs text-muted-foreground font-medium">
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
                className="px-2.5 py-1 text-xs font-medium rounded-lg bg-muted/80 backdrop-blur-sm text-foreground border border-border/50 shadow-sm hover:shadow-md transition-shadow"
              >
                {tech}
              </span>
            ))}
            {organization.technologies.length > 6 && (
              <span className="px-2.5 py-1 text-xs text-muted-foreground font-medium">
                +{organization.technologies.length - 6} more
              </span>
            )}
          </div>
        )}
      </a>
    </div>
  )
})

export default OrganizationCard
