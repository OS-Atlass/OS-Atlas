"use client"

import { useState, useEffect, useRef } from "react"
import { useRouter } from "next/navigation"
import { getTicket, adminReplyToTicket, updateAdminTicketStatus, getAdminTicket } from "@/lib/api"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Textarea } from "@/components/ui/textarea"
import { Badge } from "@/components/ui/badge"
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select"
import { toast } from "sonner"
import { Loader2, Send, ArrowLeft, User, ShieldCheck, CheckCircle2 } from "lucide-react"
import Link from 'next/link'
import { cn } from "@/lib/utils"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { AdminSidebar } from "@/components/admin/AdminSidebar"
import React from "react"

interface Message {
    sender: "user" | "admin"
    message: string
    createdAt: string
}

interface Ticket {
    _id: string
    user: {
        _id: string
        username: string
        email: string
        avatar: string
    }
    subject: string
    category: string
    status: string
    priority: string
    createdAt: string
    messages: Message[]
}

export default function AdminTicketDetailPage({ params }: { params: Promise<{ id: string }> }) {
    const { id } = React.use(params)
    const [ticket, setTicket] = useState<Ticket | null>(null)
    const [loading, setLoading] = useState(true)
    const [replyMessage, setReplyMessage] = useState("")
    const [sending, setSending] = useState(false)
    const [updating, setUpdating] = useState(false)
    const messagesEndRef = useRef<HTMLDivElement>(null)

    const fetchTicket = async () => {
        try {
            const token = localStorage.getItem("admin_token")
            if (!token) return
            const data = await getAdminTicket(token, id)
            setTicket(data)
        } catch (error) {
            toast.error("Failed to load ticket")
        } finally {
            setLoading(false)
        }
    }

    useEffect(() => {
        fetchTicket()
    }, [id])

    useEffect(() => {
        if (messagesEndRef.current) {
            messagesEndRef.current.scrollIntoView({ behavior: "smooth" })
        }
    }, [ticket?.messages])

    const handleReply = async (e: React.FormEvent) => {
        e.preventDefault()
        if (!replyMessage.trim()) return

        try {
            setSending(true)
            const token = localStorage.getItem("admin_token")
            if (!token) return
            await adminReplyToTicket(token, id, replyMessage)

            // Refresh ticket
            const data = await getAdminTicket(token, id)
            setTicket(data)

            setReplyMessage("")
            toast.success("Reply sent")
        } catch (error) {
            toast.error("Failed to send reply")
        } finally {
            setSending(false)
        }
    }

    const handleStatusChange = async (newStatus: string) => {
        try {
            setUpdating(true)
            const token = localStorage.getItem("admin_token")
            if (!token) return
            await updateAdminTicketStatus(token, id, { status: newStatus })
            if (ticket) setTicket({ ...ticket, status: newStatus })
            toast.success(`Status updated to ${newStatus}`)
        } catch (e) {
            toast.error("Failed to update status")
        } finally {
            setUpdating(false)
        }
    }

    const handlePriorityChange = async (newPriority: string) => {
        try {
            setUpdating(true)
            const token = localStorage.getItem("admin_token")
            if (!token) return
            await updateAdminTicketStatus(token, id, { priority: newPriority })
            if (ticket) setTicket({ ...ticket, priority: newPriority })
            toast.success(`Priority updated to ${newPriority}`)
        } catch (e) {
            toast.error("Failed to update priority")
        } finally {
            setUpdating(false)
        }
    }

    const getStatusColor = (status: string) => {
        switch (status) {
            case "Open": return "bg-green-500/10 text-green-500 border-green-500/20"
            case "In Progress": return "bg-blue-500/10 text-blue-500 border-blue-500/20"
            case "Resolved": return "bg-purple-500/10 text-purple-500 border-purple-500/20"
            case "Closed": return "bg-zinc-500/10 text-zinc-500 border-zinc-500/20"
            default: return "bg-zinc-500/10 text-zinc-500"
        }
    }

    if (loading) {
        return (
            <div className="flex justify-center py-20">
                <Loader2 className="w-8 h-8 text-cyan-500 animate-spin" />
            </div>
        )
    }

    if (!ticket) {
        return (
            <div className="text-center py-20 text-zinc-400">
                Ticket not found
            </div>
        )
    }

    return (
        <div className="flex min-h-screen bg-[#0A0416]">
            <AdminSidebar />
            <div className="flex-1 ml-64 p-6 h-screen flex flex-col">
                {/* Header */}
                <div className="mb-6 flex gap-6 shrink-0">
                    <div className="flex-1">
                        <Link href="/pgpnsn/support" className="inline-flex items-center text-sm text-zinc-400 hover:text-white mb-2 transition-colors">
                            <ArrowLeft className="w-4 h-4 mr-1" />
                            Back to Tickets
                        </Link>
                        <div className="flex items-center gap-3">
                            <h1 className="text-2xl font-bold text-white">{ticket.subject}</h1>
                        </div>
                        <div className="flex gap-4 mt-2 text-sm text-zinc-400">
                            <span>#{ticket._id}</span>
                            <span>Category: {ticket.category}</span>
                            <span>Created: {new Date(ticket.createdAt).toLocaleDateString()}</span>
                        </div>
                    </div>

                    {/* Controls */}
                    <div className="flex gap-4 items-start">
                        <div className="space-y-1">
                            <label className="text-xs text-zinc-500 font-medium">Status</label>
                            <Select value={ticket.status} onValueChange={handleStatusChange} disabled={updating}>
                                <SelectTrigger className="w-[140px] bg-zinc-900 border-zinc-800">
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="Open">Open</SelectItem>
                                    <SelectItem value="In Progress">In Progress</SelectItem>
                                    <SelectItem value="Resolved">Resolved</SelectItem>
                                    <SelectItem value="Closed">Closed</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                        <div className="space-y-1">
                            <label className="text-xs text-zinc-500 font-medium">Priority</label>
                            <Select value={ticket.priority} onValueChange={handlePriorityChange} disabled={updating}>
                                <SelectTrigger className="w-[140px] bg-zinc-900 border-zinc-800">
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="High">High</SelectItem>
                                    <SelectItem value="Medium">Medium</SelectItem>
                                    <SelectItem value="Low">Low</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                    </div>
                </div>

                <div className="grid grid-cols-[1fr_300px] gap-6 flex-1 overflow-hidden min-h-0">
                    {/* Chat Area */}
                    <Card className="bg-zinc-950 border-zinc-800 flex flex-col overflow-hidden shadow-xl h-full">
                        <ScrollArea className="flex-1 p-6 overflow-y-auto">
                            <div className="space-y-6">
                                {ticket.messages.map((msg, idx) => {
                                    const isAdmin = msg.sender === "admin"
                                    return (
                                        <div key={idx} className={cn("flex gap-4", isAdmin ? "flex-row-reverse" : "flex-row")}>
                                            <div className={cn(
                                                "w-8 h-8 rounded-full flex items-center justify-center shrink-0 border",
                                                isAdmin ? "bg-cyan-950 border-cyan-800 text-cyan-400" : "bg-zinc-800 border-zinc-700 text-zinc-400"
                                            )}>
                                                {isAdmin ? <ShieldCheck className="w-4 h-4" /> : <User className="w-4 h-4" />}
                                            </div>

                                            <div className={cn(
                                                "max-w-[80%] rounded-2xl p-4",
                                                isAdmin
                                                    ? "bg-cyan-500/10 border border-cyan-500/20 text-cyan-100 rounded-tr-sm"
                                                    : "bg-zinc-900 border border-zinc-800 rounded-tl-sm text-zinc-200"
                                            )}>
                                                <div className="text-xs opacity-50 mb-1 font-medium">
                                                    {isAdmin ? "You" : ticket.user.username} • {new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                                </div>
                                                <p className="whitespace-pre-wrap leading-relaxed">{msg.message}</p>
                                            </div>
                                        </div>
                                    )
                                })}
                                <div ref={messagesEndRef} />
                            </div>
                        </ScrollArea>

                        {/* Input Area */}
                        <div className="p-4 border-t border-zinc-800 bg-zinc-900/50 shrink-0">
                            <form onSubmit={handleReply} className="flex gap-3">
                                <Textarea
                                    value={replyMessage}
                                    onChange={(e) => setReplyMessage(e.target.value)}
                                    placeholder="Type your reply..."
                                    className="flex-1 bg-zinc-950 border-zinc-800 focus:border-cyan-500/50 min-h-[50px] max-h-[150px] resize-none py-3"
                                    onKeyDown={(e) => {
                                        if (e.key === "Enter" && !e.shiftKey) {
                                            e.preventDefault()
                                            handleReply(e)
                                        }
                                    }}
                                />
                                <Button
                                    type="submit"
                                    disabled={sending || !replyMessage.trim()}
                                    className="bg-cyan-500 hover:bg-cyan-600 text-black h-auto px-6"
                                >
                                    {sending ? <Loader2 className="w-5 h-5 animate-spin" /> : <Send className="w-5 h-5" />}
                                </Button>
                            </form>
                        </div>
                    </Card>

                    {/* User Info Sidebar */}
                    <Card className="bg-zinc-900/40 border-zinc-800 h-fit">
                        <CardHeader>
                            <CardTitle className="text-lg">User Details</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <div className="flex flex-col items-center text-center p-4">
                                <Avatar className="h-20 w-20 border-2 border-white/10 mb-4">
                                    <AvatarImage src={ticket.user.avatar} />
                                    <AvatarFallback>{ticket.user.username[0]}</AvatarFallback>
                                </Avatar>
                                <h3 className="text-lg font-bold text-white">{ticket.user.username}</h3>
                                <p className="text-sm text-zinc-400">{ticket.user.email}</p>
                            </div>
                        </CardContent>
                    </Card>
                </div>
            </div>
        </div>
    )
}

function ScrollArea({ className, children }: { className?: string; children: React.ReactNode }) {
    return (
        <div className={cn("overflow-y-auto", className)}>
            {children}
        </div>
    )
}
