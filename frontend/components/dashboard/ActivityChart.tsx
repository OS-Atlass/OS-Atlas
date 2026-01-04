"use client"

import { useMemo } from "react"
import {
    BarChart,
    Bar,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    ResponsiveContainer,
} from "recharts"
import { UserActivity } from "@/lib/api"

interface ActivityChartProps {
    activities: UserActivity[]
    loading?: boolean
}

export function ActivityChart({ activities, loading }: ActivityChartProps) {
    const chartData = useMemo(() => {
        if (!activities.length) return []

        // Create a map of date -> count
        const activityMap = new Map<string, number>()
        const today = new Date()
        const thirtyDaysAgo = new Date(today)
        thirtyDaysAgo.setDate(today.getDate() - 30)

        // Initialize last 30 days with 0
        for (let i = 0; i <= 30; i++) {
            const date = new Date(thirtyDaysAgo)
            date.setDate(date.getDate() + i)
            const dateString = date.toISOString().split("T")[0]
            activityMap.set(dateString, 0)
        }

        // Count activities
        activities.forEach((activity) => {
            const date = new Date(activity.createdAt)
            const dateString = date.toISOString().split("T")[0]
            if (activityMap.has(dateString)) {
                activityMap.set(dateString, (activityMap.get(dateString) || 0) + 1)
            }
        })

        // Convert to array
        return Array.from(activityMap.entries()).map(([date, count]) => ({
            date: new Date(date).toLocaleDateString("en-US", {
                month: "short",
                day: "numeric",
            }),
            count,
        }))
    }, [activities])

    if (loading) {
        return (
            <div className="bg-zinc-900/60 backdrop-blur-xl border border-zinc-800 rounded-3xl p-6 h-[400px] animate-pulse">
                <div className="h-6 bg-zinc-800 rounded w-1/4 mb-6"></div>
                <div className="h-full bg-zinc-800/50 rounded-xl"></div>
            </div>
        )
    }

    return (
        <div className="bg-zinc-900/60 backdrop-blur-xl border border-zinc-800 rounded-3xl p-6 h-[400px] flex flex-col">
            <h3 className="text-xl font-bold text-white mb-6">Activity Overview</h3>
            <div className="flex-1 w-full min-h-0">
                <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={chartData}>
                        <CartesianGrid
                            strokeDasharray="3 3"
                            vertical={false}
                            stroke="#27272a"
                        />
                        <XAxis
                            dataKey="date"
                            axisLine={false}
                            tickLine={false}
                            tick={{ fill: "#a1a1aa", fontSize: 12 }}
                            dy={10}
                            minTickGap={30}
                        />
                        <YAxis
                            axisLine={false}
                            tickLine={false}
                            tick={{ fill: "#a1a1aa", fontSize: 12 }}
                            dx={-10}
                        />
                        <Tooltip
                            contentStyle={{
                                backgroundColor: "#18181b",
                                border: "1px solid #27272a",
                                borderRadius: "12px",
                                color: "#fff",
                            }}
                            cursor={{ fill: "#27272a", opacity: 0.4 }}
                        />
                        <Bar
                            dataKey="count"
                            fill="#c084fc"
                            radius={[4, 4, 0, 0]}
                            maxBarSize={40}
                        />
                    </BarChart>
                </ResponsiveContainer>
            </div>
        </div>
    )
}
