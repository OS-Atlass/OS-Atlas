"use client"

import {
    Area,
    CartesianGrid,
    ComposedChart,
    Line,
    ResponsiveContainer,
    Tooltip,
    XAxis,
    YAxis,
} from "recharts"

interface UserGrowthChartProps {
    data?: any[]
}

export function UserGrowthChart({ data = [] }: UserGrowthChartProps) {
    // Format dates for display (e.g., "Nov 22")
    const formattedData = data.map((item) => ({
        ...item,
        name: new Date(item.date).toLocaleDateString("en-US", {
            month: "short",
            day: "numeric",
        }),
    }))

    return (
        <div className="col-span-2 rounded-3xl bg-[#1A1528]/60 backdrop-blur-xl border border-white/5 p-6">
            <div className="flex items-center justify-between mb-6">
                <div>
                    <h3 className="text-lg font-semibold text-white">Growth & Activity</h3>
                    <p className="text-sm text-white/40">New users vs. Time spent (min)</p>
                </div>
                <div className="flex items-center gap-4">
                    <div className="flex items-center gap-2">
                        <div className="w-3 h-3 rounded-full bg-[#b026ff]" />
                        <span className="text-xs text-white/60">New Users</span>
                    </div>
                    <div className="flex items-center gap-2">
                        <div className="w-3 h-3 rounded-full bg-[#26ff8c]" />
                        <span className="text-xs text-white/60">Active Time (min)</span>
                    </div>
                </div>
            </div>

            <div className="h-[300px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                    <ComposedChart
                        data={formattedData}
                        margin={{ top: 10, right: 30, left: 0, bottom: 0 }}
                    >
                        <defs>
                            <linearGradient id="colorUsers" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="5%" stopColor="#b026ff" stopOpacity={0.3} />
                                <stop offset="95%" stopColor="#b026ff" stopOpacity={0} />
                            </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" vertical={false} />
                        <XAxis
                            dataKey="name"
                            stroke="rgba(255,255,255,0.2)"
                            tick={{ fill: "rgba(255,255,255,0.4)", fontSize: 12 }}
                            tickLine={false}
                            axisLine={false}
                        />
                        <YAxis
                            yAxisId="left"
                            stroke="rgba(255,255,255,0.2)"
                            tick={{ fill: "rgba(255,255,255,0.4)", fontSize: 12 }}
                            tickLine={false}
                            axisLine={false}
                        />
                        <YAxis
                            yAxisId="right"
                            orientation="right"
                            stroke="rgba(255,255,255,0.2)"
                            tick={{ fill: "rgba(255,255,255,0.4)", fontSize: 12 }}
                            tickLine={false}
                            axisLine={false}
                        />
                        <Tooltip
                            contentStyle={{
                                backgroundColor: "#1A1528",
                                border: "1px solid rgba(255,255,255,0.1)",
                                borderRadius: "12px",
                            }}
                            itemStyle={{ color: "#fff" }}
                        />
                        <Area
                            yAxisId="left"
                            type="monotone"
                            dataKey="users"
                            stroke="#b026ff"
                            strokeWidth={2}
                            fillOpacity={1}
                            fill="url(#colorUsers)"
                        />
                        <Line
                            yAxisId="right"
                            type="monotone"
                            dataKey="activeTime"
                            stroke="#26ff8c"
                            strokeWidth={2}
                            dot={false}
                        />
                    </ComposedChart>
                </ResponsiveContainer>
            </div>
        </div>
    )
}
