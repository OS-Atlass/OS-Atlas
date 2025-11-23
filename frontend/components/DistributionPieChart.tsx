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
  hideHeader?: boolean // Hide the header section when used with external toggle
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
  hideHeader = false,
}: DistributionPieChartProps) {
  // Always render the container, show empty state when no data
  const hasData = totalCount > 0 && data.length > 0

  return (
    <div className={hideHeader ? "h-full" : "rounded-3xl bg-[#1A1528]/60 backdrop-blur-xl border border-white/5 p-6 h-full"}>
      {!hideHeader && (
        <div className="flex items-center justify-between mb-6">
          <div>
            <h3 className="text-lg font-semibold text-white">{title}</h3>
            <p className="text-sm text-white/40">{totalLabel}</p>
          </div>
          <div className="text-right">
            <p className="text-2xl font-bold text-white">
              {loading ? "..." : totalCount}
            </p>
          </div>
        </div>
      )}

      {loading ? (
        <div
          className="flex items-center justify-center"
          style={{ height: "250px" }}
        >
          <div className="text-center">
            <Loader2 className="w-8 h-8 text-[#b026ff] animate-spin mx-auto mb-3" />
            <p className="text-sm text-white/60">Loading chart data...</p>
          </div>
        </div>
      ) : hasData ? (
        <div className="relative h-[250px] w-full flex items-center justify-center">
          <ResponsiveContainer width="100%" height="100%">
            <RechartsPieChart>
              <Pie
                data={data}
                cx="50%"
                cy="50%"
                innerRadius={60}
                outerRadius={80}
                paddingAngle={5}
                dataKey="value"
                stroke="none"
              >
                {data.map((entry, index) => (
                  <Cell
                    key={`cell-${index}`}
                    fill={entry.color}
                    style={{
                      filter: "drop-shadow(0 0 10px rgba(0,0,0,0.2))",
                    }}
                  />
                ))}
              </Pie>
              <Tooltip
                contentStyle={{
                  backgroundColor: "#1A1528",
                  border: "1px solid rgba(255,255,255,0.1)",
                  borderRadius: "12px",
                  boxShadow: "0 4px 20px rgba(0,0,0,0.5)",
                }}
                itemStyle={{ color: "#fff" }}
                formatter={(value: number) => [
                  `${value} ${tooltipLabel} (${((value / totalCount) * 100).toFixed(1)}%)`,
                  "",
                ]}
              />
            </RechartsPieChart>
          </ResponsiveContainer>

          {/* Center Label */}
          <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
            <span className="text-3xl font-bold text-white">{totalCount}</span>
            <span className="text-xs text-white/40">Total</span>
          </div>
        </div>
      ) : (
        <div className="h-[250px] flex flex-col items-center justify-center text-white/40">
          <Icon className="w-12 h-12 mb-3 opacity-30" />
          <p>{emptyStateMessage}</p>
        </div>
      )}

      {hasData && (
        <div className="mt-6 space-y-3">
          {data.map((item, index) => (
            <div key={index} className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div
                  className="w-3 h-3 rounded-full"
                  style={{ backgroundColor: item.color }}
                />
                <span className="text-sm text-white/60">{item.name}</span>
              </div>
              <span className="text-sm font-medium text-white">{item.value}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
