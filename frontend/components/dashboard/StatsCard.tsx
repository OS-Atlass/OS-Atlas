"use client"

import { ArrowUpRight, ArrowDownRight } from "lucide-react"
import { Area, AreaChart, ResponsiveContainer, Tooltip } from "recharts"

interface StatsCardProps {
    title: string
    value: string
    change: number
    data: { value: number }[]
    color: string
}

export function StatsCard({ title, value, change, data, color }: StatsCardProps) {
    const isPositive = change >= 0

    return (
        <div className="relative overflow-hidden rounded-3xl bg-[#1A1528]/60 backdrop-blur-xl border border-white/5 p-6 group hover:border-white/10 transition-all duration-300">
            {/* Background Glow */}
            <div
                className="absolute -right-10 -top-10 h-32 w-32 rounded-full blur-[60px] opacity-20 transition-all duration-500 group-hover:opacity-30"
                style={{ backgroundColor: color }}
            />

            <div className="relative z-10 flex flex-col h-full justify-between">
                <div>
                    <h3 className="text-sm font-medium text-white/60 uppercase tracking-wider mb-1">
                        {title}
                    </h3>
                    <div className="flex items-baseline gap-3">
                        <span className="text-3xl font-bold text-white tracking-tight">
                            {value}
                        </span>
                        <div
                            className={`flex items-center gap-1 text-xs font-medium px-2 py-0.5 rounded-full ${isPositive
                                ? "bg-emerald-500/10 text-emerald-400"
                                : "bg-rose-500/10 text-rose-400"
                                }`}
                        >
                            {isPositive ? (
                                <ArrowUpRight className="h-3 w-3" />
                            ) : (
                                <ArrowDownRight className="h-3 w-3" />
                            )}
                            {Math.abs(change)}%
                        </div>
                    </div>
                    <p className="text-xs text-white/40 mt-2">Compared to last month</p>
                </div>

                <div className="h-16 mt-4 -mx-2">
                    <ResponsiveContainer width="100%" height="100%">
                        <AreaChart data={data}>
                            <defs>
                                <linearGradient id={`gradient-${title}`} x1="0" y1="0" x2="0" y2="1">
                                    <stop offset="0%" stopColor={color} stopOpacity={0.3} />
                                    <stop offset="100%" stopColor={color} stopOpacity={0} />
                                </linearGradient>
                            </defs>
                            <Tooltip cursor={false} content={() => null} />
                            <Area
                                type="monotone"
                                dataKey="value"
                                stroke={color}
                                strokeWidth={2}
                                fill={`url(#gradient-${title})`}
                                animationDuration={1000}
                            />
                        </AreaChart>
                    </ResponsiveContainer>
                </div>
            </div>
        </div>
    )
}
