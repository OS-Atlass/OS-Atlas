"use client"

import { useState, useEffect } from "react"
import { useAuth } from "@/contexts/AuthContext"
import { getAdminTickets } from "@/lib/api"
import {
    Card,
    CardContent,
    CardHeader,
    CardTitle,
} from "@/components/ui/card"
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select"
import { Input } from "@/components/ui/input"
import { toast } from "sonner"
import { Loader2, Search, Filter } from "lucide-react"
import Link from "next/link"
import { Badge } from "@/components/ui/badge"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { AdminSidebar } from "@/components/admin/AdminSidebar"

interface AdminTicket {
    _id: string
    user: {
        username: string
        email: string
        avatar: string
    }
    subject: string
    category: string
    status: string
    priority: string
    createdAt: string
    updatedAt: string
}

export default function AdminSupportPage() {
    const [tickets, setTickets] = useState<AdminTicket[]>([])
    const [loading, setLoading] = useState(true)
    const [statusFilter, setStatusFilter] = useState("All")
    const [priorityFilter, setPriorityFilter] = useState("All")
    // const [search, setSearch] = useState("") // TODO: Implement search in backend if needed

    const fetchTickets = async () => {
        try {
            const token = localStorage.getItem("admin_token")
            if (!token) return
            setLoading(true)
            const data = await getAdminTickets(token, {
                status: statusFilter,
                priority: priorityFilter
            })
            setTickets(data)
        } catch (error) {
            toast.error("Failed to fetch tickets")
        } finally {
            setLoading(false)
        }
    }

    useEffect(() => {
        fetchTickets()
    }, [statusFilter, priorityFilter])

    const getStatusColor = (status: string) => {
        switch (status) {
            case "Open": return "bg-green-500/10 text-green-500 border-green-500/20"
            case "In Progress": return "bg-blue-500/10 text-blue-500 border-blue-500/20"
            case "Resolved": return "bg-purple-500/10 text-purple-500 border-purple-500/20"
            case "Closed": return "bg-zinc-500/10 text-zinc-500 border-zinc-500/20"
            default: return "bg-zinc-500/10 text-zinc-500"
        }
    }

    const getPriorityColor = (priority: string) => {
        switch (priority) {
            case "High": return "text-red-400 bg-red-400/10 border-red-400/20"
            case "Medium": return "text-yellow-400 bg-yellow-400/10 border-yellow-400/20"
            case "Low": return "text-blue-400 bg-blue-400/10 border-blue-400/20"
            default: return "text-zinc-400"
        }
    }

    return (
        <div className="flex min-h-screen bg-[#0A0416]">
            <AdminSidebar />
            <div className="flex-1 ml-64 p-8 space-y-8">
                <div className="flex items-center justify-between">
                    <div>
                        <h1 className="text-3xl font-bold text-white tracking-tight">Support Tickets</h1>
                        <p className="text-zinc-400 mt-1">
                            Manage and resolve user support requests.
                        </p>
                    </div>
                </div>

                {/* Filters */}
                <div className="flex gap-4 items-center">
                    <div className="flex items-center gap-2 bg-zinc-900/50 p-1 rounded-lg border border-zinc-800">
                        <Filter className="w-4 h-4 text-zinc-500 ml-2" />
                        <Select value={statusFilter} onValueChange={setStatusFilter}>
                            <SelectTrigger className="w-[180px] border-none bg-transparent focus:ring-0">
                                <SelectValue placeholder="Filter by Status" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="All">All Statuses</SelectItem>
                                <SelectItem value="Open">Open</SelectItem>
                                <SelectItem value="In Progress">In Progress</SelectItem>
                                <SelectItem value="Resolved">Resolved</SelectItem>
                                <SelectItem value="Closed">Closed</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>

                    <div className="flex items-center gap-2 bg-zinc-900/50 p-1 rounded-lg border border-zinc-800">
                        <Filter className="w-4 h-4 text-zinc-500 ml-2" />
                        <Select value={priorityFilter} onValueChange={setPriorityFilter}>
                            <SelectTrigger className="w-[180px] border-none bg-transparent focus:ring-0">
                                <SelectValue placeholder="Filter by Priority" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="All">All Priorities</SelectItem>
                                <SelectItem value="High">High</SelectItem>
                                <SelectItem value="Medium">Medium</SelectItem>
                                <SelectItem value="Low">Low</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>
                </div>

                {/* Ticket List */}
                <div className="grid gap-4">
                    {loading ? (
                        <div className="flex justify-center py-12">
                            <Loader2 className="w-8 h-8 text-cyan-500 animate-spin" />
                        </div>
                    ) : tickets.length === 0 ? (
                        <div className="text-center py-12 text-zinc-500 bg-zinc-900/20 rounded-xl border border-zinc-800/50">
                            No tickets found matching your filters.
                        </div>
                    ) : (
                        tickets.map((ticket) => (
                            <Link key={ticket._id} href={`/pgpnsn/support/${ticket._id}`}>
                                <Card className="bg-zinc-900/40 border-zinc-800 hover:bg-zinc-900/60 hover:border-zinc-700 transition-all cursor-pointer group">
                                    <CardContent className="p-6">
                                        <div className="flex items-start justify-between">
                                            <div className="flex gap-4">
                                                <Avatar className="h-10 w-10 border border-white/10">
                                                    <AvatarImage src={ticket.user.avatar} />
                                                    <AvatarFallback>{ticket.user.username[0]}</AvatarFallback>
                                                </Avatar>
                                                <div className="space-y-1">
                                                    <div className="flex items-center gap-3">
                                                        <h3 className="font-semibold text-white group-hover:text-cyan-400 transition-colors">
                                                            {ticket.subject}
                                                        </h3>
                                                        <Badge variant="outline" className={getStatusColor(ticket.status)}>
                                                            {ticket.status}
                                                        </Badge>
                                                        <Badge variant="outline" className={getPriorityColor(ticket.priority)}>
                                                            {ticket.priority}
                                                        </Badge>
                                                    </div>
                                                    <div className="flex items-center gap-2 text-sm text-zinc-400">
                                                        <span>{ticket.user.username}</span>
                                                        <span>•</span>
                                                        <span>#{ticket._id.slice(-6)}</span>
                                                        <span>•</span>
                                                        <span>{ticket.category}</span>
                                                    </div>
                                                </div>
                                            </div>
                                            <div className="text-right">
                                                <span className="text-xs text-zinc-500 font-medium">
                                                    Created
                                                </span>
                                                <p className="text-sm text-zinc-300">
                                                    {new Date(ticket.createdAt).toLocaleDateString()}
                                                </p>
                                            </div>
                                        </div>
                                    </CardContent>
                                </Card>
                            </Link>
                        ))
                    )}
                </div>
            </div>
        </div>
    )
}
