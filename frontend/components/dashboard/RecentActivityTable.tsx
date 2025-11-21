"use client"

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"

interface Activity {
    type: string
    user: {
        name: string
        avatar?: string
        initials: string
    }
    action: string
    amount: string
    date: string
}

interface RecentActivityTableProps {
    data?: Activity[]
}

export function RecentActivityTable({ data = [] }: RecentActivityTableProps) {
    return (
        <div className="rounded-3xl bg-[#1A1528]/60 backdrop-blur-xl border border-white/5 p-6">
            <div className="flex items-center justify-between mb-6">
                <h3 className="text-lg font-semibold text-white">Recent Activity</h3>
                <button className="text-xs text-[#8A6FA0] hover:text-[#b026ff] transition-colors">
                    View All
                </button>
            </div>

            <div className="space-y-6">
                {data.length === 0 ? (
                    <p className="text-white/40 text-sm text-center py-4">No recent activity</p>
                ) : (
                    data.map((activity, index) => (
                        <div key={index} className="flex items-center justify-between group">
                            <div className="flex items-center gap-4">
                                <Avatar className="h-10 w-10 border border-white/10">
                                    <AvatarImage src={activity.user.avatar} alt={activity.user.name} />
                                    <AvatarFallback className="bg-[#271E37] text-white/60">
                                        {activity.user.initials}
                                    </AvatarFallback>
                                </Avatar>
                                <div>
                                    <p className="text-sm font-medium text-white group-hover:text-[#b026ff] transition-colors">
                                        {activity.user.name}
                                    </p>
                                    <p className="text-xs text-white/40">{activity.action}</p>
                                </div>
                            </div>
                            <div className="text-right">
                                <p
                                    className={`text-sm font-medium ${activity.amount.startsWith("+")
                                            ? "text-emerald-400"
                                            : activity.amount.startsWith("-")
                                                ? "text-rose-400"
                                                : "text-white"
                                        }`}
                                >
                                    {activity.amount}
                                </p>
                                <p className="text-xs text-white/40">{activity.date}</p>
                            </div>
                        </div>
                    ))
                )}
            </div>
        </div>
    )
}
