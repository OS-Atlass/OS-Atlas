"use client"

import Image from "next/image"
import { memo, useState } from "react"
import { usePathname, useRouter } from "next/navigation"
import { GitCompare } from "lucide-react"
import { Organization } from "@/lib/api"
import WishlistButton from "./WishlistButton"
import { useAuth } from "@/contexts/AuthContext"

interface OrganizationCardProps {
  organization: Organization
  onCompareToggle?: (orgId: string, checked: boolean) => void
  onOrgClick?: (slug: string) => void
  isSelected?: boolean
  showWishlist?: boolean
  priority?: boolean // For above-the-fold images
  initialWishlistState?: boolean
  onWishlistChange?: (isInWishlist: boolean) => void
}

// Memoize program color function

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
  onOrgClick,
  isSelected = false,
  showWishlist = true,
  priority = false,
  initialWishlistState,
  onWishlistChange,
}: OrganizationCardProps) {
  const [imgError, setImgError] = useState(false)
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
    const token =
      typeof window !== "undefined" ? localStorage.getItem("auth_token") : null
    if (!isAuthenticated && !token) {
      router.push("/login")
      return
    }
    onCompareToggle?.(organization.slug, !isSelected)
  }

  const handleMainClick = (e: React.MouseEvent) => {
    if (onOrgClick) {
      e.preventDefault()
      onOrgClick(organization.slug)
    }
  }

  return (
    <div className="group relative h-full flex flex-col">
      {/* Glow Effect Background */}
      <div className="absolute -inset-0.5 bg-gradient-to-b from-cyan-500/20 to-purple-500/20 rounded-[2rem] opacity-0 group-hover:opacity-100 transition duration-500 blur-xl" />

      {/* Main Card Content */}
      <div className="relative flex flex-col h-full bg-zinc-950/90 backdrop-blur-2xl rounded-[1.75rem] border border-white/10 p-6 shadow-2xl transition-all duration-500 group-hover:border-cyan-500/50 overflow-hidden">
        {/* Subtle Cyan Gradient */}
        <div className="absolute top-0 right-0 w-full h-full bg-[radial-gradient(circle_at_top_right,rgba(6,182,212,0.1),transparent_50%)] pointer-events-none" />

        {/* Top-right actions */}
        <div className="absolute top-4 right-4 flex flex-col items-end gap-2 z-20">
          {showWishlist && (
            <WishlistButton
              organizationId={organization._id}
              organizationName={organization.name || "Unnamed Organization"}
              variant="icon"
              initialState={initialWishlistState}
              onWishlistChange={onWishlistChange}
            />
          )}
          {onCompareToggle && (
            <button
              onClick={handleCompareClick}
              className={`p-2.5 rounded-full backdrop-blur-md border transition-all duration-300 ${isSelected
                  ? "bg-cyan-500/20 border-cyan-500/50 text-cyan-400"
                  : "bg-black/20 border-white/5 text-zinc-500 hover:text-cyan-400 hover:border-cyan-500/30"
                }`}
              title={isSelected ? "Remove from compare" : "Add to compare"}
            >
              <GitCompare className="h-4 w-4" />
            </button>
          )}
        </div>

        <a
          href={getOrganizationHref(organization.slug)}
          target="_blank"
          rel="noopener noreferrer"
          className="flex-1 flex flex-col relative z-10"
        >
          {/* Header Section */}
          <div className="flex items-start gap-5 mb-5 pr-12">
            <div className="flex-shrink-0 relative group/logo">
              <div className="absolute inset-0 bg-cyan-500/20 blur-xl rounded-full opacity-0 group-hover/logo:opacity-100 transition-opacity duration-500" />
              {organization.image_url && !imgError ? (
                <div className="w-16 h-16 relative rounded-2xl overflow-hidden bg-white border border-white/10 group-hover:border-cyan-500/50 transition-colors shadow-lg">
                  <Image
                    src={organization.image_url}
                    alt={`${organization.name || "Organization"} logo`}
                    fill
                    className="object-contain p-2.5"
                    loading={priority ? "eager" : "lazy"}
                    priority={priority}
                    onError={() => setImgError(true)}
                    unoptimized
                  />
                </div>
              ) : (
                <div className="w-16 h-16 rounded-2xl bg-zinc-900 flex items-center justify-center border border-white/10 group-hover:border-cyan-500/50 transition-colors shadow-lg">
                  <span className="text-xl font-bold text-white">
                    {(organization.name || "UN").substring(0, 2).toUpperCase()}
                  </span>
                </div>
              )}
            </div>

            <div className="flex-1 min-w-0 pt-1">
              <h3 className="font-bold text-xl text-white leading-tight mb-2 line-clamp-2 group-hover:text-cyan-400 transition-colors tracking-tight">
                {organization.name || "Unnamed Organization"}
              </h3>
              {organization.category && (
                <span className="inline-flex items-center px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-cyan-300 bg-cyan-950/30 border border-cyan-500/20 rounded-lg shadow-[0_0_10px_-5px_rgba(6,182,212,0.3)]">
                  {limitCategoryWords(organization.category, 2)}
                </span>
              )}
            </div>
          </div>

          {/* Description */}
          <p className="text-sm text-zinc-400 mb-6 line-clamp-2 leading-relaxed font-medium">
            {organization.description}
          </p>

          {/* Stats Grid */}
          {organization.community_health && (
            <div className="grid grid-cols-2 gap-2 mb-6">
              {organization.community_health.activity_score !== undefined && (
                <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-zinc-900/50 border border-white/5">
                  <span className="text-sm">📊</span>
                  <div className="flex flex-col">
                    <span className="text-[10px] text-zinc-500 font-bold uppercase tracking-wider">
                      Activity
                    </span>
                    <span className="text-xs font-bold text-white">
                      {organization.community_health.activity_score}/100
                    </span>
                  </div>
                </div>
              )}
              {organization.community_health.good_first_issues_count !==
                undefined && (
                  <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-zinc-900/50 border border-white/5">
                    <span className="text-sm">🎯</span>
                    <div className="flex flex-col">
                      <span className="text-[10px] text-zinc-500 font-bold uppercase tracking-wider">
                        Issues
                      </span>
                      <span className="text-xs font-bold text-white">
                        {organization.community_health.good_first_issues_count}
                      </span>
                    </div>
                  </div>
                )}
            </div>
          )}

          {/* Footer Info */}
          <div className="mt-auto pt-4 border-t border-white/5 flex flex-wrap gap-2">
            {organization.technologies?.slice(0, 4).map((tech, index) => {
              const normalizedTech = normalizeTechnologyName(tech)
              if (!normalizedTech) return null
              const logoUrl = getTechnologyLogo(normalizedTech)
              return (
                <div
                  key={index}
                  className="flex items-center gap-1.5 px-2 py-1 rounded-lg bg-zinc-900/50 border border-white/5 text-[10px] font-medium text-zinc-300"
                >
                  {logoUrl && (
                    <Image
                      src={logoUrl}
                      alt={normalizedTech}
                      width={12}
                      height={12}
                      className="w-3 h-3 object-contain opacity-70"
                      unoptimized
                    />
                  )}
                  <span>{normalizedTech}</span>
                </div>
              )
            })}
            {organization.technologies &&
              organization.technologies.length > 4 && (
                <span className="px-2 py-1 rounded-lg bg-zinc-900/50 border border-white/5 text-[10px] font-medium text-zinc-500">
                  +{organization.technologies.length - 4}
                </span>
              )}
          </div>
        </a>
      </div>
    </div>
  )
})

export default OrganizationCard
