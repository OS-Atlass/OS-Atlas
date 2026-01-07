"use client"

import Image from "next/image"
import { memo } from "react"
import { usePathname, useRouter } from "next/navigation"
import { GitCompare } from "lucide-react"
import { Organization } from "@/lib/api"
import WishlistButton from "./WishlistButton"
import { useAuth } from "@/contexts/AuthContext"
import { normalizeCategoryName } from "@/lib/categoryUtils"
import { normalizeTechnologyName } from "@/lib/technologyUtils"
import { getTechnologyLogo } from "@/lib/technologyLogos"

interface OrganizationListItemProps {
    organization: Organization
    onCompareToggle?: (orgId: string, checked: boolean) => void
    isSelected?: boolean
    showWishlist?: boolean
    initialWishlistState?: boolean
    onWishlistChange?: (isInWishlist: boolean) => void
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

const OrganizationListItem = memo(function OrganizationListItem({
    organization,
    onCompareToggle,
    isSelected = false,
    showWishlist = true,
    initialWishlistState,
    onWishlistChange,
}: OrganizationListItemProps) {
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
        onCompareToggle?.(organization.slug, !isSelected)
    }

    return (
        <div className="group relative">
            {/* Glow Effect Background */}
            <div className="absolute -inset-0.5 bg-gradient-to-r from-cyan-500/20 to-purple-500/20 rounded-2xl opacity-0 group-hover:opacity-100 transition duration-500 blur-lg" />

            {/* Main Card Content */}
            <div className="relative flex items-center gap-6 bg-zinc-950/90 backdrop-blur-2xl rounded-xl border border-white/10 p-4 shadow-lg transition-all duration-500 group-hover:border-cyan-500/50 overflow-hidden">
                {/* Subtle Cyan Gradient */}
                <div className="absolute top-0 right-0 w-full h-full bg-[radial-gradient(circle_at_top_right,rgba(6,182,212,0.05),transparent_50%)] pointer-events-none" />

                <a
                    href={getOrganizationHref(organization.slug)}
                    className="flex-1 flex items-center gap-6 relative z-10 min-w-0"
                >
                    {/* Logo */}
                    <div className="flex-shrink-0 relative group/logo">
                        <div className="absolute inset-0 bg-cyan-500/20 blur-lg rounded-full opacity-0 group-hover/logo:opacity-100 transition-opacity duration-500" />
                        {organization.image_url ? (
                            <div className="w-16 h-16 relative rounded-xl overflow-hidden bg-white border border-white/10 group-hover:border-cyan-500/50 transition-colors shadow-lg">
                                <Image
                                    src={organization.image_url}
                                    alt={`${organization.name || "Organization"} logo`}
                                    fill
                                    className="object-contain p-2"
                                    loading="lazy"
                                />
                            </div>
                        ) : (
                            <div className="w-16 h-16 rounded-xl bg-zinc-900 flex items-center justify-center border border-white/10 group-hover:border-cyan-500/50 transition-colors shadow-lg">
                                <span className="text-xl font-bold text-white">
                                    {(organization.name || "UN").substring(0, 2).toUpperCase()}
                                </span>
                            </div>
                        )}
                    </div>

                    {/* Info */}
                    <div className="flex-1 min-w-0 grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
                        {/* Name & Category - Col 4 */}
                        <div className="md:col-span-4 min-w-0">
                            <h3 className="font-bold text-lg text-white leading-tight mb-1 truncate group-hover:text-cyan-400 transition-colors">
                                {organization.name || "Unnamed Organization"}
                            </h3>
                            {organization.category && (
                                <span className="inline-flex items-center px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-cyan-300 bg-cyan-950/30 border border-cyan-500/20 rounded-md shadow-[0_0_10px_-5px_rgba(6,182,212,0.3)]">
                                    {limitCategoryWords(organization.category, 2)}
                                </span>
                            )}
                        </div>

                        {/* Description - Col 4 */}
                        <div className="md:col-span-4 hidden md:block">
                            <p className="text-sm text-zinc-400 line-clamp-2 font-medium">
                                {organization.description}
                            </p>
                        </div>

                        {/* Tech Stack - Col 2 */}
                        <div className="md:col-span-2 hidden md:flex items-center gap-1 flex-wrap">
                            {organization.technologies?.slice(0, 3).map((tech, index) => {
                                const normalizedTech = normalizeTechnologyName(tech)
                                if (!normalizedTech) return null
                                const logoUrl = getTechnologyLogo(normalizedTech)
                                return (
                                    <div
                                        key={index}
                                        className="w-6 h-6 rounded-md bg-zinc-900/50 border border-white/5 flex items-center justify-center"
                                        title={normalizedTech}
                                    >
                                        {logoUrl ? (
                                            <Image
                                                src={logoUrl}
                                                alt={normalizedTech}
                                                width={14}
                                                height={14}
                                                className="w-3.5 h-3.5 object-contain opacity-70"
                                                unoptimized
                                            />
                                        ) : (
                                            <span className="text-[8px] text-zinc-500">
                                                {normalizedTech.substring(0, 1)}
                                            </span>
                                        )}
                                    </div>
                                )
                            })}
                            {organization.technologies && organization.technologies.length > 3 && (
                                <span className="text-[10px] text-zinc-500 font-medium px-1">
                                    +{organization.technologies.length - 3}
                                </span>
                            )}
                        </div>

                        {/* Stats - Col 2 */}
                        <div className="md:col-span-2 hidden md:flex items-center justify-end gap-3">
                            {organization.community_health?.activity_score !== undefined && (
                                <div className="flex flex-col items-end">
                                    <span className="text-[10px] text-zinc-500 font-bold uppercase">Activity</span>
                                    <span className="text-sm font-bold text-white">{organization.community_health.activity_score}</span>
                                </div>
                            )}
                        </div>
                    </div>
                </a>

                {/* Actions */}
                <div className="flex items-center gap-2 relative z-20 pl-4 border-l border-white/5">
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
                            className={`p-2 rounded-lg backdrop-blur-md border transition-all duration-300 ${isSelected
                                ? "bg-cyan-500/20 border-cyan-500/50 text-cyan-400"
                                : "bg-black/20 border-white/5 text-zinc-500 hover:text-cyan-400 hover:border-cyan-500/30"
                                }`}
                            title={isSelected ? "Remove from compare" : "Add to compare"}
                        >
                            <GitCompare className="h-4 w-4" />
                        </button>
                    )}
                </div>
            </div>
        </div>
    )
})

export default OrganizationListItem
