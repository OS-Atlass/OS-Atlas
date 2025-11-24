"use client"

import { ArrowUpRight, ArrowDownRight, LucideIcon } from "lucide-react"
import { Area, AreaChart, ResponsiveContainer, Tooltip } from "recharts"

interface StatsCardProps {
  title: string
  value: string
  change: number
  data: { value: number }[]
  color: string
  action?: React.ReactNode
  icon?: LucideIcon
  loading?: boolean
}

export function StatsCard({
  title,
  value,
  change,
  data,
  color,
  action,
  icon: Icon,
  loading = false,
}: StatsCardProps) {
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
          <div className="flex justify-between items-start mb-1">
            <div className="flex items-center gap-2">
              {Icon && (
                <div className="p-2 rounded-lg bg-white/5">
                  <Icon className="w-4 h-4" style={{ color }} />
                </div>
              )}
              <h3 className="text-sm font-medium text-white/60 uppercase tracking-wider">
                {title}
              </h3>
            </div>
            {action}
          </div>
          {loading ? (
            <div className="flex items-baseline gap-3">
              <div className="h-9 w-24 bg-white/10 rounded-lg animate-pulse"></div>
              <div className="h-6 w-16 bg-white/10 rounded-full animate-pulse"></div>
            </div>
          ) : (
            <div className="flex items-baseline gap-3">
              <span className="text-3xl font-bold text-white tracking-tight">
                {value}
              </span>
              <div
                className={`flex items-center gap-1 text-xs font-medium px-2 py-0.5 rounded-full ${
                  isPositive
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
          )}
          <p className="text-xs text-white/40 mt-2">Compared to yesterday</p>
        </div>

        <div className="h-16 mt-4 -mx-2">
          {loading ? (
            <div className="h-full w-full flex items-center justify-center">
              <div
                className="inline-block animate-spin rounded-full h-6 w-6 border-b-2"
                style={{ borderColor: color }}
              ></div>
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data}>
                <defs>
                  <linearGradient
                    id={`gradient-${title}`}
                    x1="0"
                    y1="0"
                    x2="1"
                    y2="0"
                  >
                    <stop offset="0%" stopColor={color} stopOpacity={0.15} />
                    <stop offset="50%" stopColor={color} stopOpacity={0.25} />
                    <stop offset="100%" stopColor={color} stopOpacity={0.1} />
                  </linearGradient>
                </defs>
                <Tooltip cursor={false} content={() => null} />
                <Area
                  type="basis"
                  dataKey="value"
                  stroke={color}
                  strokeWidth={3}
                  fill={`url(#gradient-${title})`}
                  fillOpacity={0.15}
                  style={{ filter: `drop-shadow(0 0 8px ${color}80)` }}
                  animationDuration={1000}
                  isAnimationActive={true}
                />
              </AreaChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>
    </div>
  )
}
