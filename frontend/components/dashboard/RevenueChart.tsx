"use client"

import {
    Area,
    AreaChart,
    CartesianGrid,
    ResponsiveContainer,
    Tooltip,
    XAxis,
    YAxis,
} from "recharts"

const data = [
    { name: "Jan", revenue: 4000, expenses: 2400, profit: 2400 },
    { name: "Feb", revenue: 3000, expenses: 1398, profit: 2210 },
    { name: "Mar", revenue: 2000, expenses: 9800, profit: 2290 },
    { name: "Apr", revenue: 2780, expenses: 3908, profit: 2000 },
    { name: "May", revenue: 1890, expenses: 4800, profit: 2181 },
    { name: "Jun", revenue: 2390, expenses: 3800, profit: 2500 },
    { name: "Jul", revenue: 3490, expenses: 4300, profit: 2100 },
    { name: "Aug", revenue: 4000, expenses: 2400, profit: 2400 },
    { name: "Sep", revenue: 3000, expenses: 1398, profit: 2210 },
    { name: "Oct", revenue: 2000, expenses: 9800, profit: 2290 },
    { name: "Nov", revenue: 2780, expenses: 3908, profit: 2000 },
    { name: "Dec", revenue: 1890, expenses: 4800, profit: 2181 },
]

export function RevenueChart() {
    return (
        <div className="col-span-2 rounded-3xl bg-[#1A1528]/60 backdrop-blur-xl border border-white/5 p-6">
            <div className="flex items-center justify-between mb-6">
                <div>
                    <h3 className="text-lg font-semibold text-white">Company Revenue Insights</h3>
                    <p className="text-sm text-white/40">Monthly revenue vs expenses</p>
                </div>
                <div className="flex items-center gap-4">
                    <div className="flex items-center gap-2">
                        <div className="w-3 h-3 rounded-full bg-[#8A6FA0]" />
                        <span className="text-xs text-white/60">Revenue</span>
                    </div>
                    <div className="flex items-center gap-2">
                        <div className="w-3 h-3 rounded-full bg-[#b026ff]" />
                        <span className="text-xs text-white/60">Profit</span>
                    </div>
                </div>
            </div>

            <div className="h-[300px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                    <AreaChart
                        data={data}
                        margin={{ top: 10, right: 30, left: 0, bottom: 0 }}
                    >
                        <defs>
                            <linearGradient id="colorRevenue" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="5%" stopColor="#8A6FA0" stopOpacity={0.3} />
                                <stop offset="95%" stopColor="#8A6FA0" stopOpacity={0} />
                            </linearGradient>
                            <linearGradient id="colorProfit" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="5%" stopColor="#b026ff" stopOpacity={0.3} />
                                <stop offset="95%" stopColor="#b026ff" stopOpacity={0} />
                            </linearGradient>
                        </defs>
                        <XAxis
                            dataKey="name"
                            stroke="rgba(255,255,255,0.2)"
                            fontSize={12}
                            tickLine={false}
                            axisLine={false}
                        />
                        <YAxis
                            stroke="rgba(255,255,255,0.2)"
                            fontSize={12}
                            tickLine={false}
                            axisLine={false}
                            tickFormatter={(value) => `$${value}`}
                        />
                        <CartesianGrid
                            strokeDasharray="3 3"
                            stroke="rgba(255,255,255,0.05)"
                            vertical={false}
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
                            type="monotone"
                            dataKey="revenue"
                            stroke="#8A6FA0"
                            fillOpacity={1}
                            fill="url(#colorRevenue)"
                            strokeWidth={2}
                        />
                        <Area
                            type="monotone"
                            dataKey="profit"
                            stroke="#b026ff"
                            fillOpacity={1}
                            fill="url(#colorProfit)"
                            strokeWidth={2}
                        />
                    </AreaChart>
                </ResponsiveContainer>
            </div>
        </div>
    )
}
