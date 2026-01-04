"use client"

import { UserActivity } from "@/lib/api"
import {
    GitPullRequest,
    AlertCircle,
    CheckCircle2,
    Activity,
    Mail,
    Heart,
    MessageSquare,
    XCircle,
    Award,
    UserPlus,
} from "lucide-react"

interface RecentActivityFeedProps {
    activities: UserActivity[]
    loading?: boolean
}

const COLORS = {
    open: "#22c55e", // Vibrant emerald green
    merged: "#b026ff", // Vibrant purple
    closed: "#dc2626", // Deep red
    assigned: "#E91E63", // Hot Pink
}

const CHART_COLORS = {
    prs: "#b026ff",
    issues: "#26efff",
}

export function RecentActivityFeed({
    activities,
    loading,
}: RecentActivityFeedProps) {
    const getTimeAgo = (dateString: string) => {
        const date = new Date(dateString)
        const now = new Date()
        const diffInSeconds = Math.floor((now.getTime() - date.getTime()) / 1000)

        if (diffInSeconds < 60) return "just now"
        if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)}m ago`
        if (diffInSeconds < 86400) return `${Math.floor(diffInSeconds / 3600)}h ago`
        if (diffInSeconds < 604800)
            return `${Math.floor(diffInSeconds / 86400)}d ago`
        return new Date(dateString).toLocaleDateString("en-US", {
            year: "numeric",
            month: "short",
            day: "numeric",
        })
    }

    const getActivityIcon = (action: string) => {
        switch (action) {
            case "project_submitted":
                return { Icon: Award, color: CHART_COLORS.prs }
            case "alert_created":
                return { Icon: Mail, color: CHART_COLORS.issues }
            case "wishlist_add":
                return { Icon: Heart, color: "#E91E63" }
            case "suggestion_created":
                return { Icon: MessageSquare, color: "#22c55e" }
            case "issue_opened":
            case "issue_reopened":
                return { Icon: AlertCircle, color: COLORS.open }
            case "issue_closed":
                return { Icon: XCircle, color: COLORS.closed }
            case "pr_opened":
                return { Icon: GitPullRequest, color: COLORS.open }
            case "pr_merged":
                return { Icon: CheckCircle2, color: COLORS.merged }
            case "pr_closed":
                return { Icon: XCircle, color: COLORS.closed }
            case "pr_commented":
                return { Icon: MessageSquare, color: CHART_COLORS.prs }
            case "login":
            case "signup":
                return { Icon: UserPlus, color: "#22c55e" }
            default:
                return { Icon: Activity, color: "#64748b" }
        }
    }

    const formatActivityMessage = (activity: UserActivity) => {
        const { action, details } = activity

        if (details) {
            if (
                (action === "wishlist_add" || action === "wishlist_remove") &&
                details.includes("organization")
            ) {
                const orgIdMatch = details.match(/organization\s+([a-f0-9]{24})(\s|$)/i)
                if (orgIdMatch) {
                    return action === "wishlist_add"
                        ? "Added an organization to wishlist"
                        : "Removed an organization from wishlist"
                }
                return details
            }
            return details
        }

        switch (action) {
            case "project_submitted":
                return "Submitted a project to showcase"
            case "alert_created":
                return "Created an email alert"
            case "wishlist_add":
                return "Added an organization to wishlist"
            case "wishlist_remove":
                return "Removed an organization from wishlist"
            case "alert_deleted":
                return "Deleted an email alert"
            case "suggestion_created":
                return "Created a community suggestion"
            case "profile_updated":
                return "Updated profile"
            case "issue_opened":
                return "Opened an issue"
            case "issue_reopened":
                return "Reopened an issue"
            case "issue_closed":
                return "Closed an issue"
            case "pr_opened":
                return "Opened a pull request"
            case "pr_merged":
                return "Merged a pull request"
            case "pr_closed":
                return "Closed a pull request"
            case "pr_commented":
                return "Commented on a pull request"
            case "login":
                return "Logged in"
            case "signup":
                return "Signed up"
            default:
                return action
                    .replace(/_/g, " ")
                    .replace(/\b\w/g, (l) => l.toUpperCase())
        }
    }

    if (loading) {
        return (
            <div className="bg-zinc-900/60 backdrop-blur-xl border border-zinc-800 rounded-3xl p-6 h-[400px] animate-pulse">
                <div className="h-6 bg-zinc-800 rounded w-1/4 mb-6"></div>
                <div className="space-y-4">
                    {[1, 2, 3, 4, 5].map((i) => (
                        <div key={i} className="flex gap-4">
                            <div className="w-10 h-10 bg-zinc-800 rounded-full"></div>
                            <div className="flex-1">
                                <div className="h-4 bg-zinc-800 rounded w-3/4 mb-2"></div>
                                <div className="h-3 bg-zinc-800 rounded w-1/4"></div>
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        )
    }

    return (
        <div className="bg-zinc-900/60 backdrop-blur-xl border border-zinc-800 rounded-3xl p-6 h-[400px] flex flex-col">
            <h3 className="text-xl font-bold text-white mb-6">Recent Activity</h3>
            <div className="flex-1 overflow-y-auto pr-2 custom-scrollbar">
                {activities.length === 0 ? (
                    <div className="flex flex-col items-center justify-center h-full text-zinc-500">
                        <Activity className="w-12 h-12 mb-4 opacity-20" />
                        <p>No recent activity</p>
                    </div>
                ) : (
                    <div className="space-y-6">
                        {activities.map((activity) => {
                            const { Icon, color } = getActivityIcon(activity.action)
                            return (
                                <div key={activity._id} className="flex gap-4 group">
                                    <div
                                        className="w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 bg-zinc-800/50 border border-zinc-700/50 group-hover:border-opacity-100 transition-all"
                                        style={{
                                            borderColor: `${color}30`,
                                            backgroundColor: `${color}10`,
                                        }}
                                    >
                                        <Icon className="w-5 h-5" style={{ color }} />
                                    </div>
                                    <div className="flex-1 min-w-0">
                                        <p className="text-zinc-300 text-sm font-medium truncate">
                                            {formatActivityMessage(activity)}
                                        </p>
                                        <p className="text-zinc-500 text-xs mt-1">
                                            {getTimeAgo(activity.createdAt)}
                                        </p>
                                    </div>
                                </div>
                            )
                        })}
                    </div>
                )}
            </div>
        </div>
    )
}
