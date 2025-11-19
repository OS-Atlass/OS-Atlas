"use client"

import { PieChart, Loader2 } from "lucide-react"
import {
  PieChart as RechartsPieChart,
  Pie,
  Cell,
  Tooltip,
  ResponsiveContainer,
} from "recharts"

interface DistributionPieChartProps {
  title: string
  data: Array<{ name: string; value: number; color: string }>
  totalLabel: string
  totalCount: number
  emptyStateIcon: React.ComponentType<{ className?: string }>
  emptyStateMessage: string
  tooltipLabel: string // e.g., "PRs" or "Issues"
  loading?: boolean
}

export function DistributionPieChart({
  title,
  data = [],
  totalLabel,
  totalCount = 0,
  emptyStateIcon: Icon,
  emptyStateMessage,
  tooltipLabel,
  loading = false,
}: DistributionPieChartProps) {
  // Always render the container, show empty state when no data
  const hasData = totalCount > 0 && data.length > 0

  return (
    <div className="bg-[#271E37]/40 backdrop-blur-md border border-[#8A6FA0]/30 rounded-xl p-3 shadow-lg">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <PieChart className="w-5 h-5 text-[#B899D6]" />
          <h3 className="text-base font-semibold text-white">{title}</h3>
        </div>
        <div className="text-right">
          <p className="text-xl font-bold text-white">
            {loading ? "..." : totalCount}
          </p>
          <p className="text-xs text-white/60">{totalLabel}</p>
        </div>
      </div>
      {loading ? (
        <div
          className="flex items-center justify-center"
          style={{ height: "240px" }}
        >
          <div className="text-center">
            <Loader2 className="w-8 h-8 text-[#B899D6] animate-spin mx-auto mb-3" />
            <p className="text-sm text-white/60">Loading chart data...</p>
          </div>
        </div>
      ) : hasData ? (
        <div className="relative" style={{ height: "240px" }}>
          <ResponsiveContainer width="100%" height={240}>
            <RechartsPieChart>
              <Pie
                data={data}
                cx="50%"
                cy="50%"
                labelLine={false}
                label={false}
                outerRadius={85}
                innerRadius={42}
                fill="#8884d8"
                dataKey="value"
                animationBegin={0}
                animationDuration={800}
                stroke="#1a1528"
                strokeWidth={2}
                paddingAngle={2}
              >
                {data.map((entry, index) => (
                  <Cell
                    key={`cell-${index}`}
                    fill={entry.color}
                    style={{
                      filter: "drop-shadow(0 4px 6px rgba(0, 0, 0, 0.3))",
                    }}
                  />
                ))}
              </Pie>
              <Tooltip
                content={({ active, payload }) => {
                  if (
                    active &&
                    payload &&
                    payload.length &&
                    payload[0]?.payload
                  ) {
                    const { payload: data } = payload[0]
                    return (
                      <div className="bg-[#1a1528] border border-[#8a6fa0] rounded-lg p-3 shadow-xl">
                        <p className="text-white font-semibold mb-1">
                          {data.name}
                        </p>
                        <p className="text-[#b899d6] text-sm">
                          {data.value} {tooltipLabel} (
                          {(
                            ((data.value as number) / totalCount) *
                            100
                          ).toFixed(1)}
                          %)
                        </p>
                      </div>
                    )
                  }
                  return null
                }}
              />
            </RechartsPieChart>
          </ResponsiveContainer>
          {/* Center Label */}
          <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 pointer-events-none">
            <div className="text-center">
              <p className="text-3xl font-bold text-white leading-none">
                {totalCount}
              </p>
              <p className="text-xs text-white/60 mt-1">Total</p>
            </div>
          </div>
          {/* Custom Legend */}
          <div className="flex flex-wrap justify-center gap-2 mt-8 pt-2 border-t border-[#8A6FA0]/20">
            {data.map((entry, index) => (
              <div key={index} className="flex items-center gap-2">
                <div
                  className="w-3 h-3 rounded-full"
                  style={{ backgroundColor: entry.color }}
                />
                <span className="text-sm text-white/80">{entry.name}</span>
                <span className="text-sm font-semibold text-white">
                  {entry.value}
                </span>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="text-center py-16 text-white/50">
          <Icon className="w-12 h-12 mx-auto mb-3 opacity-30" />
          <p>{emptyStateMessage}</p>
        </div>
      )}
    </div>
  )
}
