"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { ArrowRight, Star, GitPullRequest } from "lucide-react"
import { fetchOrganizations, Organization } from "@/lib/api"

export function RecommendedOrganizations() {
    const [organizations, setOrganizations] = useState<Organization[]>([])
    const [loading, setLoading] = useState(true)

    useEffect(() => {
        const loadOrgs = async () => {
            try {
                // Fetch top organizations based on activity score or just default sort
                const data = await fetchOrganizations({
                    limit: 4,
                    min_score: 50, // Only show active orgs
                })
                setOrganizations(data.organizations)
            } catch (error) {
                console.error("Failed to load recommended organizations", error)
            } finally {
                setLoading(false)
            }
        }

        loadOrgs()
    }, [])

    if (loading) {
        return (
            <div className="bg-zinc-900/60 backdrop-blur-xl border border-zinc-800 rounded-3xl p-6 h-full animate-pulse">
                <div className="h-6 bg-zinc-800 rounded w-1/2 mb-6"></div>
                <div className="space-y-4">
                    {[1, 2, 3, 4].map((i) => (
                        <div key={i} className="h-20 bg-zinc-800 rounded-xl"></div>
                    ))}
                </div>
            </div>
        )
    }

    return (
        <div className="bg-zinc-900/60 backdrop-blur-xl border border-zinc-800 rounded-3xl p-6 h-full flex flex-col">
            <div className="flex items-center justify-between mb-6">
                <h3 className="text-xl font-bold text-white">Recommended for You</h3>
                <Link
                    href="/dashboard/organizations"
                    className="text-sm text-purple-400 hover:text-purple-300 flex items-center gap-1 transition-colors"
                >
                    View all <ArrowRight className="w-4 h-4" />
                </Link>
            </div>

            <div className="flex-1 overflow-y-auto pr-2 custom-scrollbar space-y-4">
                {organizations.map((org) => (
                    <Link
                        key={org._id}
                        href={`/dashboard/organizations/${org.slug}`}
                        className="block bg-zinc-800/30 border border-zinc-700/50 rounded-xl p-4 hover:border-purple-500/30 hover:bg-zinc-800/50 transition-all group"
                    >
                        <div className="flex items-start justify-between mb-2">
                            <div className="flex items-center gap-3">
                                {org.image_url ? (
                                    // eslint-disable-next-line @next/next/no-img-element
                                    <img
                                        src={org.image_url}
                                        alt={org.name}
                                        className="w-10 h-10 rounded-lg object-contain bg-white"
                                    />
                                ) : (
                                    <div className="w-10 h-10 rounded-lg bg-zinc-700 flex items-center justify-center text-white font-bold">
                                        {org.name.charAt(0)}
                                    </div>
                                )}
                                <div>
                                    <h4 className="text-white font-medium group-hover:text-purple-400 transition-colors">
                                        {org.name}
                                    </h4>
                                    <p className="text-zinc-500 text-xs">{org.category}</p>
                                </div>
                            </div>
                        </div>
                        <p className="text-zinc-400 text-sm line-clamp-2 mb-3">
                            {org.description}
                        </p>
                        <div className="flex items-center gap-4 text-xs text-zinc-500">
                            <div className="flex items-center gap-1">
                                <div className="w-2 h-2 rounded-full bg-green-500"></div>
                                <span>Active</span>
                            </div>
                            <div className="flex items-center gap-1">
                                <GitPullRequest className="w-3 h-3" />
                                <span>Mentorship Available</span>
                            </div>
                        </div>
                    </Link>
                ))}
            </div>
        </div>
    )
}
