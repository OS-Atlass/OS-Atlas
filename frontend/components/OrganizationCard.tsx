"use client"

import Image from "next/image"
import { memo } from "react"
import { usePathname } from "next/navigation"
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

// Function to limit category text to 3 words
const limitCategoryWords = (text: string, maxWords: number = 3): string => {
  if (!text) return ""
  const words = text.trim().split(/\s+/)
  if (words.length <= maxWords) {
    return text
  }
  return words.slice(0, maxWords).join(" ") + "..."
}

const OrganizationCard = memo(function OrganizationCard({
  organization,
  onCompareToggle,
  isSelected = false,
}: OrganizationCardProps) {
  const pathname = usePathname()
  const isDashboardRoute = pathname?.startsWith("/dashboard") ?? false

  const getOrganizationHref = (slug: string) => {
    if (isDashboardRoute) {
      return `/dashboard/organizations/${slug}`
    }
    return `/organizations/${slug}`
  }

  const handleCompareChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    e.stopPropagation()
    onCompareToggle?.(organization._id, e.target.checked)
  }

  return (
    <div className="group relative bg-[#271E37]/40 backdrop-blur-md rounded-xl p-5 border border-[#8A6FA0]/30 shadow-lg hover:shadow-xl hover:border-[#8A6FA0]/50 transition-all duration-200 h-full flex flex-col">
      {/* Top-right actions - Fixed positioning to prevent overlap */}
      <div className="absolute top-3 right-3 flex items-center gap-1.5 z-20">
        {onCompareToggle && (
          <label
            className="flex items-center gap-1 px-1.5 py-0.5 bg-[#271E37]/60 backdrop-blur-sm border border-[#8A6FA0]/40 rounded-md hover:bg-[#271E37]/80 cursor-pointer text-[10px] whitespace-nowrap shadow-sm transition-colors"
            onClick={(e) => e.stopPropagation()}
          >
            <input
              type="checkbox"
              checked={isSelected}
              onChange={handleCompareChange}
              className="w-3 h-3 text-[#8A6FA0] border-[#8A6FA0]/50 rounded focus:ring-1 focus:ring-[#8A6FA0]/50 flex-shrink-0"
            />
            <span className="text-white font-medium">Compare</span>
          </label>
        )}
        <div className="flex-shrink-0">
          <WishlistButton
            organizationId={organization._id}
            organizationName={organization.name || "Unnamed Organization"}
            variant="icon"
          />
        </div>
      </div>

      <a
        href={getOrganizationHref(organization.slug)}
        className="block relative z-10 flex-1 flex flex-col"
      >
        {/* Logo and Name - Fixed to prevent overlap */}
        <div className="flex items-start gap-3 mb-3 pr-24">
          {organization.image_url ? (
            <div className="flex-shrink-0 w-12 h-12 relative rounded-lg overflow-hidden bg-[#271E37]/60 p-1.5 border border-[#8A6FA0]/30">
              <Image
                src={organization.image_url}
                alt={`${organization.name || "Organization"} logo`}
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
            <div className="flex-shrink-0 w-12 h-12 bg-gradient-to-br from-[#533F67]/30 to-[#8A6FA0]/30 rounded-lg flex items-center justify-center text-white text-sm font-bold border border-[#8A6FA0]/30">
              {organization.name ? organization.name.substring(0, 2).toUpperCase() : "??"}
            </div>
          )}
          <div className="flex-1 min-w-0">
            <h3 className="font-bold text-base text-white line-clamp-2 mb-1 group-hover:text-[#B899D6] transition-colors leading-tight">
              {organization.name || "Unnamed Organization"}
            </h3>
            {organization.category && (
              <span
                className="inline-block px-1.5 py-0.5 text-[10px] font-medium text-[#B899D6] bg-[#8A6FA0]/20 border border-[#8A6FA0]/30 rounded"
                title={organization.category}
              >
                {limitCategoryWords(organization.category, 2)}
              </span>
            )}
          </div>
        </div>

        {/* Description */}
        <p className="text-xs text-white/70 mb-3 line-clamp-2 leading-relaxed">
          {organization.description}
        </p>

        {/* Community Health Badges */}
        {organization.community_health && (
          <div className="flex flex-wrap gap-1.5 mb-3">
            {organization.community_health.beginner_friendly_score !==
              undefined && (
              <div
                className="flex items-center gap-0.5 px-1.5 py-0.5 text-[10px] font-medium rounded-md bg-emerald-50 dark:bg-emerald-900/20 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800"
                title={`Beginner Friendliness Score: ${organization.community_health.beginner_friendly_score}/5`}
              >
                <span className="text-xs">🌱</span>
                <span>
                  {organization.community_health.beginner_friendly_score}/5
                </span>
              </div>
            )}
            {organization.community_health.response_time_score !==
              undefined && (
              <div
                className="flex items-center gap-0.5 px-1.5 py-0.5 text-[10px] font-medium rounded-md bg-blue-50 dark:bg-blue-900/20 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800"
                title={`Response Time Score: ${organization.community_health.response_time_score}/100`}
              >
                <span className="text-xs">⚡</span>
                <span>
                  {organization.community_health.response_time_score}/100
                </span>
              </div>
            )}
            {organization.community_health.activity_score !== undefined && (
              <div
                className="flex items-center gap-0.5 px-1.5 py-0.5 text-[10px] font-medium rounded-md bg-purple-50 dark:bg-purple-900/20 text-purple-700 dark:text-purple-300 border border-purple-200 dark:border-purple-800"
                title={`Activity Score: ${organization.community_health.activity_score}/100`}
              >
                <span className="text-xs">📊</span>
                <span>{organization.community_health.activity_score}/100</span>
              </div>
            )}
            {organization.community_health.good_first_issues_count !==
              undefined &&
              organization.community_health.good_first_issues_count > 0 && (
                <div
                  className="flex items-center gap-0.5 px-1.5 py-0.5 text-[10px] font-medium rounded-md bg-amber-50 dark:bg-amber-900/20 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800"
                  title={`Good First Issues: ${organization.community_health.good_first_issues_count}`}
                >
                  <span className="text-xs">🎯</span>
                  <span>
                    {organization.community_health.good_first_issues_count}
                  </span>
                </div>
              )}
          </div>
        )}

        {/* Participation Info */}
        <div className="mb-3 space-y-1.5">
          {organization.participation && Array.isArray(organization.participation) && organization.participation.map((participation, index) => (
            <div key={index} className="flex items-center gap-1.5 flex-wrap">
              <span
                className={`px-2 py-0.5 text-[10px] font-semibold rounded-md border ${getProgramColor(
                  participation.program
                )}`}
              >
                {participation.program}
              </span>
              <div className="flex flex-wrap gap-1">
                {participation.years && Array.isArray(participation.years) && participation.years
                  .sort((a, b) => b - a)
                  .slice(0, 4)
                  .map((year) => (
                    <span
                      key={year}
                      className="px-1.5 py-0.5 text-[10px] font-medium rounded bg-[#271E37]/60 text-white/80 border border-[#8A6FA0]/30"
                    >
                      {year}
                    </span>
                  ))}
                {participation.years && Array.isArray(participation.years) && participation.years.length > 4 && (
                  <span className="px-1.5 py-0.5 text-[10px] text-white/50">
                    +{participation.years.length - 4}
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>

        {/* Technologies */}
        {organization.technologies && organization.technologies.length > 0 && (
          <div className="flex flex-wrap gap-1 pt-3 border-t border-[#8A6FA0]/20 mt-auto">
            {organization.technologies.slice(0, 5).map((tech, index) => (
              <span
                key={index}
                className="px-1.5 py-0.5 text-[10px] font-medium rounded bg-[#271E37]/60 text-white/80 border border-[#8A6FA0]/30"
                title={tech}
              >
                {limitCategoryWords(tech, 2)}
              </span>
            ))}
            {organization.technologies.length > 5 && (
              <span className="px-1.5 py-0.5 text-[10px] text-white/50">
                +{organization.technologies.length - 5}
              </span>
            )}
          </div>
        )}
      </a>
    </div>
  )
})

export default OrganizationCard
