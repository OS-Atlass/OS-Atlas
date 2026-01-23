"use client"

import { useAuth } from "@/contexts/AuthContext"

import { useState, useEffect, useRef } from "react"
import { useRouter } from "next/navigation"
import { getTicket, replyToTicket } from "@/lib/api"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Badge } from "@/components/ui/badge"
import { toast } from "sonner"
import { Loader2, Send, ArrowLeft, User, ShieldCheck } from "lucide-react"
import Link from 'next/link'
import { cn } from "@/lib/utils"

interface Message {
    sender: "user" | "admin"
    message: string
    createdAt: string
}

interface Ticket {
    _id: string
    subject: string
    category: string
    status: string
    priority: string
    createdAt: string
    messages: Message[]
}

import React from "react"

export default function TicketDetailPage({ params }: { params: Promise<{ id: string }> }) {
    const { id } = React.use(params)
    const { token } = useAuth()
    const [ticket, setTicket] = useState<Ticket | null>(null)
    const [loading, setLoading] = useState(true)
    const [replyMessage, setReplyMessage] = useState("")
    const [sending, setSending] = useState(false)
    const messagesEndRef = useRef<HTMLDivElement>(null)

    const fetchTicket = async () => {
        try {
            if (!token) return
            const data = await getTicket(token, id)
            setTicket(data)
        } catch (error) {
            toast.error("Failed to load ticket")
        } finally {
            setLoading(false)
        }
    }

    useEffect(() => {
        if (token) fetchTicket()
    }, [token])

    useEffect(() => {
        if (messagesEndRef.current) {
            messagesEndRef.current.scrollIntoView({ behavior: "smooth" })
        }
    }, [ticket?.messages])

    const handleReply = async (e: React.FormEvent) => {
        e.preventDefault()
        if (!replyMessage.trim()) return

        try {
            if (!token) return
            setSending(true)
            const updatedTicket = await replyToTicket(token, id, replyMessage)
            setTicket(updatedTicket)
            setReplyMessage("")
            toast.success("Reply sent")
        } catch (error) {
            toast.error("Failed to send reply")
        } finally {
            setSending(false)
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
        <div className="h-[calc(100vh-120px)] flex flex-col">
            {/* Header */}
            <div className="mb-6 flex items-start justify-between">
                <div>
                    <Link href="/dashboard/settings/support" className="inline-flex items-center text-sm text-zinc-400 hover:text-white mb-2 transition-colors">
                        <ArrowLeft className="w-4 h-4 mr-1" />
                        Back to Tickets
                    </Link>
                    <div className="flex items-center gap-3">
                        <h1 className="text-2xl font-bold text-white">{ticket.subject}</h1>
                        <Badge variant="outline" className={getStatusColor(ticket.status)}>
                            {ticket.status}
                        </Badge>
                    </div>
                    <div className="flex gap-4 mt-2 text-sm text-zinc-400">
                        <span>#{ticket._id}</span>
                        <span>Category: {ticket.category}</span>
                        <span>Created: {new Date(ticket.createdAt).toLocaleDateString()}</span>
                    </div>
                </div>
            </div>

            {/* Chat Area */}
            <Card className="flex-1 bg-zinc-950 border-zinc-800 flex flex-col overflow-hidden shadow-xl">
                <ScrollArea className="flex-1 p-6 overflow-y-auto">
                    <div className="space-y-6">
                        {ticket.messages.map((msg, idx) => {
                            const isAdmin = msg.sender === "admin"
                            return (
                                <div key={idx} className={cn("flex gap-4", isAdmin ? "flex-row" : "flex-row-reverse")}>
                                    <div className={cn(
                                        "w-8 h-8 rounded-full flex items-center justify-center shrink-0 border",
                                        isAdmin ? "bg-cyan-950 border-cyan-800 text-cyan-400" : "bg-zinc-800 border-zinc-700 text-zinc-400"
                                    )}>
                                        {isAdmin ? <ShieldCheck className="w-4 h-4" /> : <User className="w-4 h-4" />}
                                    </div>

                                    <div className={cn(
                                        "max-w-[80%] rounded-2xl p-4",
                                        isAdmin
                                            ? "bg-zinc-900 border border-zinc-800 rounded-tl-sm text-zinc-200"
                                            : "bg-cyan-500/10 border border-cyan-500/20 text-cyan-100 rounded-tr-sm"
                                    )}>
                                        <div className="text-xs opacity-50 mb-1 font-medium">
                                            {isAdmin ? "OS Atlas Support" : "You"} • {new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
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
                <div className="p-4 border-t border-zinc-800 bg-zinc-900/50">
                    {ticket.status === "Closed" ? (
                        <div className="text-center p-4 bg-zinc-900 rounded-xl border border-zinc-800 text-zinc-400">
                            This ticket has been closed. You cannot send new messages.
                        </div>
                    ) : (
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
                    )}
                </div>
            </Card>
        </div>
    )
}

// Simple ScrollArea component to replace shadcn/ui ScrollArea if needed, but standard div works too with proper classes
function ScrollArea({ className, children }: { className?: string; children: React.ReactNode }) {
    return (
        <div className={cn("overflow-y-auto", className)}>
            {children}
        </div>
    )
}
