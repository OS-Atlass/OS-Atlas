"use client"

import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts"

interface EmployeeDistributionChartProps {
    data?: Record<string, number>
}

export function EmployeeDistributionChart({ data }: EmployeeDistributionChartProps) {
    // Transform the data object into the format expected by the chart
    const chartData = data
        ? Object.entries(data).map(([name, value], index) => {
            // Assign colors based on provider or index
            const colors = ["#b026ff", "#26efff", "#ff26b9", "#26ff8c", "#ffb026"];
            return {
                name: name.charAt(0).toUpperCase() + name.slice(1), // Capitalize
                value,
                color: colors[index % colors.length]
            };
        })
        : [
            { name: "Github", value: 0, color: "#b026ff" },
            { name: "Google", value: 0, color: "#26efff" },
            { name: "Email", value: 0, color: "#ff26b9" },
        ];

    const total = chartData.reduce((acc, item) => acc + item.value, 0);

    return (
        <div className="rounded-3xl bg-[#1A1528]/60 backdrop-blur-xl border border-white/5 p-6">
            <div className="flex items-center justify-between mb-6">
                <h3 className="text-lg font-semibold text-white">Users by Provider</h3>
                <button className="text-white/40 hover:text-white transition-colors">
                    <span className="sr-only">Options</span>
                    •••
                </button>
            </div>

            <div className="relative h-[250px] w-full flex items-center justify-center">
                <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                        <Pie
                            data={chartData}
                            innerRadius={60}
                            outerRadius={80}
                            paddingAngle={5}
                            dataKey="value"
                            stroke="none"
                        >
                            {chartData.map((entry, index) => (
                                <Cell key={`cell-${index}`} fill={entry.color} />
                            ))}
                        </Pie>
                        <Tooltip
                            contentStyle={{
                                backgroundColor: "#1A1528",
                                border: "1px solid rgba(255,255,255,0.1)",
                                borderRadius: "12px",
                            }}
                            itemStyle={{ color: "#fff" }}
                        />
                    </PieChart>
                </ResponsiveContainer>

                {/* Center Text */}
                <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                    <span className="text-3xl font-bold text-white">{total}</span>
                    <span className="text-xs text-white/40">Total Users</span>
                </div>
            </div>

            <div className="mt-6 space-y-3">
                {chartData.map((item) => (
                    <div key={item.name} className="flex items-center justify-between">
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

            <button className="w-full mt-6 py-3 rounded-xl bg-gradient-to-r from-[#8A6FA0]/20 to-[#b026ff]/20 border border-white/10 text-white/80 text-sm font-medium hover:bg-white/5 transition-all">
                More details
            </button>
        </div>
    )
}
