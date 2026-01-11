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
    <div className="rounded-3xl bg-gradient-to-br from-zinc-800/10 to-zinc-950/50 backdrop-blur-xl border border-white/5 p-6">
      <div className="flex items-center justify-between mb-6">
        <h3 className="text-lg font-semibold text-zinc-100">Recent Activity</h3>
        <button className="text-xs text-cyan-500 hover:text-cyan-400 transition-colors">
          View All
        </button>
      </div>

      <div className="space-y-6">
        {data.length === 0 ? (
          <p className="text-zinc-500 text-sm text-center py-4">
            No recent activity
          </p>
        ) : (
          data.map((activity, index) => (
            <div
              key={index}
              className="flex items-center justify-between group p-2 rounded-xl hover:bg-white/5 transition-all"
            >
              <div className="flex items-center gap-4">
                <Avatar className="h-10 w-10 border border-white/10">
                  <AvatarImage
                    src={activity.user.avatar}
                    alt={activity.user.name}
                  />
                  <AvatarFallback className="bg-zinc-900 text-zinc-400">
                    {activity.user.initials}
                  </AvatarFallback>
                </Avatar>
                <div>
                  <p className="text-sm font-medium text-zinc-200 group-hover:text-cyan-400 transition-colors">
                    {activity.user.name}
                  </p>
                  <p className="text-xs text-zinc-500">{activity.action}</p>
                </div>
              </div>
              <div className="text-right">
                <p
                  className={`text-sm font-medium ${
                    activity.amount.startsWith("+")
                      ? "text-emerald-400"
                      : activity.amount.startsWith("-")
                        ? "text-rose-400"
                        : "text-white"
                  }`}
                >
                  {activity.amount}
                </p>
                <p className="text-xs text-zinc-500">{activity.date}</p>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  )
}
