"use client"

import Image from "next/image"
import { memo } from "react"
import { usePathname, useRouter } from "next/navigation"
import { GitCompare, ExternalLink } from "lucide-react"
import { Organization } from "@/lib/api"
import WishlistButton from "./WishlistButton"
import { useAuth } from "@/contexts/AuthContext"
import { normalizeCategoryName } from "@/lib/categoryUtils"
import { normalizeTechnologyName } from "@/lib/technologyUtils"
import { getTechnologyLogo } from "@/lib/technologyLogos"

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
      return "bg-blue-500/10 text-blue-400 border-blue-500/20"
    case "LFX":
      return "bg-purple-500/10 text-purple-400 border-purple-500/20"
    case "SoB":
      return "bg-orange-500/10 text-orange-400 border-orange-500/20"
    case "ESoC":
      return "bg-green-500/10 text-green-400 border-green-500/20"
    default:
      return "bg-zinc-800/50 text-zinc-400 border-zinc-700/50"
  }
}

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
      router.push("/login")
      return
    }
    onCompareToggle?.(organization._id, !isSelected)
  }

  return (
    <div className="group relative bg-zinc-900/60 backdrop-blur-xl rounded-2xl p-5 border border-zinc-800 shadow-lg hover:shadow-[0_0_30px_rgba(168,85,247,0.15)] hover:border-purple-500/30 transition-all duration-300 h-full flex flex-col overflow-hidden">
      {/* Top-right actions */}
      <div className="absolute top-3 right-3 flex flex-col items-end gap-2 z-20">
        {showWishlist && (
          <div className="bg-zinc-900/80 backdrop-blur-sm rounded-full p-1 border border-zinc-800 group-hover:border-zinc-700 transition-colors">
            <WishlistButton
              organizationId={organization._id}
              organizationName={organization.name || "Unnamed Organization"}
              variant="icon"
            />
          </div>
        )}
        {onCompareToggle && (
          <button
            onClick={handleCompareClick}
            className={`p-2 rounded-full bg-zinc-900/80 backdrop-blur-sm border transition-all duration-200 ${isSelected
                ? "text-purple-400 border-purple-500/50 bg-purple-500/10"
                : "text-zinc-500 border-zinc-800 hover:text-white hover:border-zinc-700"
              }`}
            title={
              isSelected
                ? "Remove from compare"
                : isAuthenticated
                  ? "Add to compare"
                  : "Login to compare"
            }
          >
            <GitCompare className="h-4 w-4" />
          </button>
        )}
      </div>

      <a
        href={getOrganizationHref(organization.slug)}
        className="block relative z-10 flex-1 flex flex-col"
      >
        {/* Logo and Name */}
        <div className="flex items-start gap-4 mb-4 pr-12">
          {organization.image_url ? (
            <div className="flex-shrink-0 w-16 h-16 relative rounded-xl overflow-hidden bg-white/5 border border-white/10 p-2 group-hover:scale-105 transition-transform duration-300">
              <Image
                src={organization.image_url}
                alt={`${organization.name || "Organization"} logo`}
                fill
                className="object-contain"
                loading={priority ? "eager" : "lazy"}
                priority={priority}
                quality={75}
                sizes="(max-width: 640px) 64px, 64px"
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
            <div className="flex-shrink-0 w-16 h-16 bg-gradient-to-br from-zinc-800 to-zinc-900 rounded-xl flex items-center justify-center text-white text-lg font-bold border border-zinc-700 group-hover:border-zinc-600 transition-colors">
              {(organization.name || "UN").substring(0, 2).toUpperCase()}
            </div>
          )}
          <div className="flex-1 min-w-0 pt-1">
            <h3 className="font-bold text-lg text-white line-clamp-2 mb-1 group-hover:text-purple-400 transition-colors leading-tight">
              {organization.name || "Unnamed Organization"}
            </h3>
            {organization.category && (
              <span
                className="inline-flex items-center px-2 py-0.5 text-[10px] font-medium text-purple-300 bg-purple-500/10 border border-purple-500/20 rounded-full"
                title={organization.category}
              >
                {limitCategoryWords(organization.category, 2)}
              </span>
            )}
          </div>
        </div>

        {/* Description */}
        <p className="text-sm text-zinc-400 mb-4 line-clamp-2 leading-relaxed h-10">
          {organization.description}
        </p>

        {/* Community Health Badges */}
        {organization.community_health && (
          <div className="flex flex-wrap gap-2 mb-4 min-w-0">
            {organization.community_health.beginner_friendly_score !==
              undefined && (
                <div
                  className="flex items-center gap-1 px-2 py-1 text-[10px] font-medium rounded-md bg-emerald-500/10 text-emerald-400 border border-emerald-500/20"
                  title={`Beginner Friendliness Score: ${organization.community_health.beginner_friendly_score}/5`}
                >
                  <span>🌱</span>
                  <span>
                    {organization.community_health.beginner_friendly_score}/5
                  </span>
                </div>
              )}
            {organization.community_health.activity_score !== undefined && (
              <div
                className="flex items-center gap-1 px-2 py-1 text-[10px] font-medium rounded-md bg-blue-500/10 text-blue-400 border border-blue-500/20"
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
                  className="flex items-center gap-1 px-2 py-1 text-[10px] font-medium rounded-md bg-amber-500/10 text-amber-400 border border-amber-500/20"
                  title={`Good First Issues: ${organization.community_health.good_first_issues_count}`}
                >
                  <span>🎯</span>
                  <span>
                    {organization.community_health.good_first_issues_count}
                  </span>
                </div>
              )}
          </div>
        )}

        {/* Technologies */}
        <div className="mt-auto pt-4 border-t border-zinc-800/50">
          {organization.technologies && organization.technologies.length > 0 ? (
            <div className="flex flex-wrap gap-1.5">
              {organization.technologies.slice(0, 4).map((tech, index) => {
                const normalizedTech = normalizeTechnologyName(tech)
                if (!normalizedTech) return null
                const logoUrl = getTechnologyLogo(normalizedTech)
                return (
                  <span
                    key={index}
                    className="px-2 py-1 text-[10px] font-medium rounded-md bg-zinc-800/50 text-zinc-400 border border-zinc-700/50 flex items-center gap-1.5 hover:bg-zinc-800 hover:text-zinc-300 transition-colors"
                    title={tech}
                  >
                    {logoUrl && (
                      <Image
                        src={logoUrl}
                        alt={normalizedTech}
                        width={12}
                        height={12}
                        className="w-3 h-3 object-contain opacity-70"
                        loading="lazy"
                        unoptimized
                        onError={(e) => {
                          e.currentTarget.style.display = "none"
                        }}
                      />
                    )}
                    <span>{limitCategoryWords(normalizedTech, 1)}</span>
                  </span>
                )
              })}
              {organization.technologies.length > 4 && (
                <span className="px-2 py-1 text-[10px] text-zinc-500 bg-zinc-900/50 rounded-md border border-zinc-800">
                  +{organization.technologies.length - 4}
                </span>
              )}
            </div>
          ) : (
            <div className="h-6"></div> // Spacer if no technologies
          )}
        </div>
      </a>
    </div>
  )
})

export default OrganizationCard
