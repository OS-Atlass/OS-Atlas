"use client"

import { Heart, Bell, Activity, ArrowRight } from "lucide-react"
import Link from "next/link"

interface DashboardStatsGridProps {
    stats: {
        wishlistCount: number
        alertsCount: number
    }
    activityCount: number
    loading?: boolean
}

export function DashboardStatsGrid({
    stats,
    activityCount,
    loading,
}: DashboardStatsGridProps) {
    if (loading) {
        return (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
                {[1, 2, 3].map((i) => (
                    <div
                        key={i}
                        className="bg-zinc-900/60 backdrop-blur-xl border border-zinc-800 rounded-3xl p-6 animate-pulse"
                    >
                        <div className="h-4 bg-zinc-800 rounded w-1/2 mb-4"></div>
                        <div className="h-8 bg-zinc-800 rounded w-1/3"></div>
                    </div>
                ))}
            </div>
        )
    }

    return (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
            {/* Wishlist Card */}
            <Link
                href="/dashboard/wishlist"
                className="bg-zinc-900/60 backdrop-blur-xl border border-zinc-800 rounded-3xl p-6 hover:border-pink-500/30 transition-all duration-300 hover:shadow-[0_0_30px_rgba(236,72,153,0.1)] group"
            >
                <div className="flex items-center justify-between mb-4">
                    <div className="p-3 bg-pink-500/10 rounded-xl border border-pink-500/20">
                        <Heart className="w-6 h-6 text-pink-400" />
                    </div>
                    <ArrowRight className="w-5 h-5 text-zinc-500 group-hover:text-white group-hover:translate-x-1 transition-all" />
                </div>
                <h3 className="text-zinc-400 text-sm font-medium mb-2">Wishlist</h3>
                <p className="text-3xl font-bold text-white tracking-tight">
                    {stats.wishlistCount}
                </p>
                <p className="text-zinc-500 text-xs mt-1 font-medium">
                    Saved organizations
                </p>
            </Link>

            {/* Alerts Card */}
            <Link
                href="/dashboard/settings/alerts"
                className="bg-zinc-900/60 backdrop-blur-xl border border-zinc-800 rounded-3xl p-6 hover:border-cyan-500/30 transition-all duration-300 hover:shadow-[0_0_30px_rgba(6,182,212,0.1)] group"
            >
                <div className="flex items-center justify-between mb-4">
                    <div className="p-3 bg-cyan-500/10 rounded-xl border border-cyan-500/20">
                        <Bell className="w-6 h-6 text-cyan-400" />
                    </div>
                    <ArrowRight className="w-5 h-5 text-zinc-500 group-hover:text-white group-hover:translate-x-1 transition-all" />
                </div>
                <h3 className="text-zinc-400 text-sm font-medium mb-2">Email Alerts</h3>
                <p className="text-3xl font-bold text-white tracking-tight">
                    {stats.alertsCount}
                </p>
                <p className="text-zinc-500 text-xs mt-1 font-medium">Active alerts</p>
            </Link>

            {/* Activity Card */}
            <div className="bg-zinc-900/60 backdrop-blur-xl border border-zinc-800 rounded-3xl p-6 hover:border-purple-500/30 transition-all duration-300 hover:shadow-[0_0_30px_rgba(168,85,247,0.1)] group">
                <div className="flex items-center justify-between mb-4">
                    <div className="p-3 bg-purple-500/10 rounded-xl border border-purple-500/20">
                        <Activity className="w-6 h-6 text-purple-400" />
                    </div>
                </div>
                <h3 className="text-zinc-400 text-sm font-medium mb-2">
                    Total Activity
                </h3>
                <p className="text-3xl font-bold text-white tracking-tight">
                    {activityCount}
                </p>
                <p className="text-zinc-500 text-xs mt-1 font-medium">
                    Actions recorded
                </p>
            </div>
        </div>
    )
}
