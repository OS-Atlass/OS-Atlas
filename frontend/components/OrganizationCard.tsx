"use client"

import Image from "next/image"
import { memo } from "react"
import { usePathname, useRouter } from "next/navigation"
import { GitCompare } from "lucide-react"
import { Organization } from "@/lib/api"
import WishlistButton from "./WishlistButton"
import { useAuth } from "@/contexts/AuthContext"

interface OrganizationCardProps {
  organization: Organization
  onCompareToggle?: (orgId: string, checked: boolean) => void
  isSelected?: boolean
  showWishlist?: boolean
  priority?: boolean // For above-the-fold images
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

import { normalizeCategoryName } from "@/lib/categoryUtils"
import { normalizeTechnologyName } from "@/lib/technologyUtils"
import { getTechnologyLogo } from "@/lib/technologyLogos"

// Function to limit category text to 2 words for display
const limitCategoryWords = (text: string, maxWords: number = 2): string => {
  if (!text) return ""
  const normalized = normalizeCategoryName(text)
  const words = normalized.trim().split(/\s+/)
  if (words.length <= maxWords) {
    return normalized
  }
  return words.slice(0, maxWords).join(" ") + "..."
}

const OrganizationCard = memo(function OrganizationCard({
  organization,
  onCompareToggle,
  isSelected = false,
  showWishlist = true,
  priority = false,
}: OrganizationCardProps) {
  const pathname = usePathname()
  const router = useRouter()
  const { isAuthenticated } = useAuth()
  const isDashboardRoute = pathname?.startsWith("/dashboard") ?? false

  const getOrganizationHref = (slug: string) => {
    if (isDashboardRoute) {
      return `/dashboard/organizations/${slug}`
    }
    return `/organizations/${slug}`
  }

  const handleCompareClick = (e: React.MouseEvent) => {
    e.stopPropagation()
    e.preventDefault()
    if (!isAuthenticated) {
      // Redirect to login page
      router.push("/login")
      return
    }
    onCompareToggle?.(organization._id, !isSelected)
  }

  return (
    <div className="group relative bg-card/50 dark:bg-[#271E37]/40 backdrop-blur-md rounded-xl p-4 sm:p-5 border border-border dark:border-[#8A6FA0]/30 shadow-lg hover:shadow-xl hover:border-accent dark:hover:border-[#8A6FA0]/50 transition-all duration-200 h-full flex flex-col overflow-hidden">
      {/* Top-right actions - Fixed positioning to prevent overlap */}
      <div className="absolute top-2 right-2 sm:top-3 sm:right-3 flex flex-col items-end gap-1.5 z-20">
        {showWishlist && (
          <WishlistButton
            organizationId={organization._id}
            organizationName={organization.name || "Unnamed Organization"}
            variant="icon"
          />
        )}
        {onCompareToggle && (
          <button
            onClick={handleCompareClick}
            className={`p-2 rounded-full hover:bg-accent/20 dark:hover:bg-accent transition-colors ${
              isSelected
                ? "text-accent dark:text-[#8A6FA0]"
                : "text-muted-foreground dark:text-white/70 hover:text-foreground dark:hover:text-white"
            }`}
            title={
              isSelected
                ? "Remove from compare"
                : isAuthenticated
                  ? "Add to compare"
                  : "Login to compare"
            }
            aria-label={
              isSelected
                ? `Remove ${organization.name || "organization"} from compare`
                : isAuthenticated
                  ? `Add ${organization.name || "organization"} to compare`
                  : `Login to compare ${organization.name || "organization"}`
            }
          >
            <GitCompare className="h-5 w-5" />
          </button>
        )}
      </div>

      <a
        href={getOrganizationHref(organization.slug)}
        className="block relative z-10 flex-1 flex flex-col"
      >
        {/* Logo and Name - Fixed to prevent overlap */}
        <div className="flex items-start gap-2 sm:gap-3 mb-3 pr-12 sm:pr-14">
          {organization.image_url ? (
            <div className="flex-shrink-0 w-14 h-14 sm:w-16 sm:h-16 relative rounded-lg overflow-hidden bg-muted/50 dark:bg-[#271E37]/60">
              <Image
                src={organization.image_url}
                alt={`${organization.name || "Organization"} logo`}
                fill
                className="object-contain"
                loading={priority ? "eager" : "lazy"}
                priority={priority}
                quality={75}
                sizes="(max-width: 640px) 56px, 64px"
                style={{
                  backgroundColor:
                    organization.image_background_color || "transparent",
                }}
                onError={(e) => {
                  e.currentTarget.style.display = "none"
                }}
                fetchPriority={priority ? "high" : "low"}
              />
            </div>
          ) : (
            <div className="flex-shrink-0 w-14 h-14 sm:w-16 sm:h-16 bg-gradient-to-br from-accent/20 to-primary/20 dark:from-[#533F67]/30 dark:to-[#8A6FA0]/30 rounded-lg flex items-center justify-center text-foreground dark:text-white text-sm sm:text-base font-bold border border-border dark:border-[#8A6FA0]/30">
              {(organization.name || "UN").substring(0, 2).toUpperCase()}
            </div>
          )}
          <div className="flex-1 min-w-0">
            <h3 className="font-bold text-sm sm:text-base text-foreground dark:text-white line-clamp-2 mb-1 group-hover:text-accent dark:group-hover:text-[#B899D6] transition-colors leading-tight">
              {organization.name || "Unnamed Organization"}
            </h3>
            {organization.category && (
              <span
                className="inline-block px-1.5 py-0.5 text-[10px] font-medium text-accent dark:text-[#B899D6] bg-accent/20 dark:bg-[#8A6FA0]/20 border border-accent/30 dark:border-[#8A6FA0]/30 rounded"
                title={organization.category}
              >
                {limitCategoryWords(organization.category, 2)}
              </span>
            )}
          </div>
        </div>

        {/* Description */}
        <p className="text-xs text-muted-foreground dark:text-white/70 mb-3 line-clamp-2 leading-relaxed">
          {organization.description}
        </p>

        {/* Community Health Badges */}
        {organization.community_health && (
          <div className="flex flex-wrap gap-1.5 mb-3 min-w-0">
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
        <div className="mb-3 space-y-1.5 min-w-0">
          {organization.participation &&
            Array.isArray(organization.participation) &&
            organization.participation.map((participation, index) => (
              <div
                key={index}
                className="flex items-center gap-1.5 flex-wrap min-w-0"
              >
                <span
                  className={`px-1.5 sm:px-2 py-0.5 text-[10px] font-semibold rounded-md border flex-shrink-0 ${getProgramColor(
                    participation.program
                  )}`}
                >
                  {participation.program}
                </span>
                <div className="flex flex-wrap gap-1">
                  {participation.years &&
                    Array.isArray(participation.years) &&
                    participation.years
                      .sort((a, b) => b - a)
                      .slice(0, 4)
                      .map((year) => (
                        <span
                          key={year}
                          className="px-1.5 py-0.5 text-[10px] font-medium rounded bg-muted/50 dark:bg-[#271E37]/60 text-muted-foreground dark:text-white/80 border border-border dark:border-[#8A6FA0]/30 flex-shrink-0"
                        >
                          {year}
                        </span>
                      ))}
                  {participation.years &&
                    Array.isArray(participation.years) &&
                    participation.years.length > 4 && (
                      <span className="px-1.5 py-0.5 text-[10px] text-muted-foreground dark:text-white/50">
                        +{participation.years.length - 4}
                      </span>
                    )}
                </div>
              </div>
            ))}
        </div>

        {/* Technologies */}
        {organization.technologies && organization.technologies.length > 0 && (
          <div className="flex flex-wrap gap-1 pt-3 border-t border-border dark:border-[#8A6FA0]/20 mt-auto min-w-0">
            {organization.technologies.slice(0, 5).map((tech, index) => {
              const normalizedTech = normalizeTechnologyName(tech)
              if (!normalizedTech) return null
              const logoUrl = getTechnologyLogo(normalizedTech)
              return (
                <span
                  key={index}
                  className="px-1.5 py-0.5 text-[10px] font-medium rounded bg-muted/50 dark:bg-[#271E37]/60 text-muted-foreground dark:text-white/80 border border-border dark:border-[#8A6FA0]/30 flex-shrink-0 flex items-center gap-1"
                  title={tech}
                >
                  {logoUrl && (
                    <Image
                      src={logoUrl}
                      alt={normalizedTech}
                      width={12}
                      height={12}
                      className="w-3 h-3 object-contain"
                      loading="lazy"
                      unoptimized
                      onError={(e) => {
                        // Hide image if it fails to load
                        e.currentTarget.style.display = "none"
                      }}
                    />
                  )}
                  <span>{limitCategoryWords(normalizedTech, 2)}</span>
                </span>
              )
            })}
            {organization.technologies.length > 5 && (
              <span className="px-1.5 py-0.5 text-[10px] text-muted-foreground dark:text-white/50 flex-shrink-0">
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
