"use client"

import { useState, useEffect } from "react"
import { useAuth } from "@/contexts/AuthContext"
import { getUserTickets, createTicket } from "@/lib/api"
import { Button } from "@/components/ui/button"
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from "@/components/ui/card"
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { toast } from "sonner"
import { Plus, MessageSquare, Loader2 } from "lucide-react"
import Link from "next/link"
import { Badge } from "@/components/ui/badge"

interface Ticket {
    _id: string
    subject: string
    category: string
    status: string
    createdAt: string
    messages: any[]
}

export default function SupportPage() {
    const { user, token } = useAuth()
    const [tickets, setTickets] = useState<Ticket[]>([])
    const [loading, setLoading] = useState(true)
    const [open, setOpen] = useState(false)
    const [creating, setCreating] = useState(false)

    // Form state
    const [subject, setSubject] = useState("")
    const [category, setCategory] = useState("General")
    const [message, setMessage] = useState("")

    const fetchTickets = async () => {
        try {
            if (!token) return
            setLoading(true)
            const data = await getUserTickets(token)
            setTickets(data)
        } catch (error) {
            toast.error("Failed to fetch tickets")
        } finally {
            setLoading(false)
        }
    }

    useEffect(() => {
        if (token) fetchTickets()
    }, [token])

    const handleCreateTicket = async (e: React.FormEvent) => {
        e.preventDefault()
        if (!subject || !message) {
            toast.error("Please fill in all fields")
            return
        }

        try {
            if (!token) return
            setCreating(true)
            await createTicket(token, { subject, category, message })
            toast.success("Ticket created successfully")
            setOpen(false)
            // Reset form
            setSubject("")
            setCategory("General")
            setMessage("")
            // Refresh list
            fetchTickets()
        } catch (error) {
            toast.error("Failed to create ticket")
        } finally {
            setCreating(false)
        }
    }

    const getStatusColor = (status: string) => {
        switch (status) {
            case "Open":
                return "bg-green-500/10 text-green-500 border-green-500/20"
            case "In Progress":
                return "bg-blue-500/10 text-blue-500 border-blue-500/20"
            case "Resolved":
                return "bg-purple-500/10 text-purple-500 border-purple-500/20"
            case "Closed":
                return "bg-zinc-500/10 text-zinc-500 border-zinc-500/20"
            default:
                return "bg-zinc-500/10 text-zinc-500"
        }
    }

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-3xl font-bold text-white tracking-tight">Help & Support</h1>
                    <p className="text-zinc-400 mt-1">
                        Need help? Submitting a ticket is the fastest way to get support.
                    </p>
                </div>
                <Dialog open={open} onOpenChange={setOpen}>
                    <DialogTrigger asChild>
                        <Button className="bg-cyan-500 hover:bg-cyan-600 text-black font-semibold">
                            <Plus className="w-4 h-4 mr-2" />
                            New Ticket
                        </Button>
                    </DialogTrigger>
                    <DialogContent className="sm:max-w-[500px] bg-zinc-950 border-zinc-800 text-white">
                        <DialogHeader>
                            <DialogTitle>Create Support Ticket</DialogTitle>
                            <DialogDescription className="text-zinc-400">
                                Describe your issue and we'll get back to you as soon as possible.
                            </DialogDescription>
                        </DialogHeader>
                        <form onSubmit={handleCreateTicket} className="space-y-4 mt-4">
                            <div className="space-y-2">
                                <Label htmlFor="subject">Subject</Label>
                                <Input
                                    id="subject"
                                    placeholder="Brief summary of the issue"
                                    value={subject}
                                    onChange={(e) => setSubject(e.target.value)}
                                    className="bg-zinc-900 border-zinc-800 focus:border-cyan-500/50"
                                />
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="category">Category</Label>
                                <Select value={category} onValueChange={setCategory}>
                                    <SelectTrigger className="bg-zinc-900 border-zinc-800">
                                        <SelectValue placeholder="Select category" />
                                    </SelectTrigger>
                                    <SelectContent className="bg-zinc-900 border-zinc-800 text-white">
                                        <SelectItem value="General">General Inquiry</SelectItem>
                                        <SelectItem value="Billing">Billing & Subscription</SelectItem>
                                        <SelectItem value="Technical">Technical Issue</SelectItem>
                                        <SelectItem value="Feature Request">Feature Request</SelectItem>
                                        <SelectItem value="Bug">Report a Bug</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="message">Message</Label>
                                <Textarea
                                    id="message"
                                    placeholder="Explain the details..."
                                    value={message}
                                    onChange={(e) => setMessage(e.target.value)}
                                    className="bg-zinc-900 border-zinc-800 min-h-[150px] focus:border-cyan-500/50"
                                />
                            </div>
                            <DialogFooter>
                                <Button
                                    type="submit"
                                    disabled={creating}
                                    className="bg-cyan-500 hover:bg-cyan-600 text-black w-full"
                                >
                                    {creating ? (
                                        <>
                                            <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                                            Creating...
                                        </>
                                    ) : (
                                        "Submit Ticket"
                                    )}
                                </Button>
                            </DialogFooter>
                        </form>
                    </DialogContent>
                </Dialog>
            </div>

            {loading ? (
                <div className="flex justify-center py-12">
                    <Loader2 className="w-8 h-8 text-cyan-500 animate-spin" />
                </div>
            ) : tickets.length === 0 ? (
                <Card className="bg-zinc-900/50 border-zinc-800">
                    <CardContent className="flex flex-col items-center justify-center py-12 text-center">
                        <MessageSquare className="w-12 h-12 text-zinc-600 mb-4" />
                        <h3 className="text-lg font-semibold text-white mb-2">No tickets yet</h3>
                        <p className="text-zinc-400 max-w-sm mb-6">
                            You haven't created any support tickets. If you need assistance, please create a new ticket.
                        </p>
                        <Button onClick={() => setOpen(true)} variant="outline" className="border-zinc-700 text-zinc-300 hover:text-white hover:bg-zinc-800">
                            Create your first ticket
                        </Button>
                    </CardContent>
                </Card>
            ) : (
                <div className="grid gap-4">
                    {tickets.map((ticket) => (
                        <Link key={ticket._id} href={`/dashboard/settings/support/${ticket._id}`}>
                            <Card className="bg-zinc-900/40 border-zinc-800 hover:bg-zinc-900/60 hover:border-zinc-700 transition-all cursor-pointer group">
                                <CardContent className="p-6">
                                    <div className="flex items-start justify-between">
                                        <div className="space-y-1">
                                            <div className="flex items-center gap-3">
                                                <h3 className="font-semibold text-white group-hover:text-cyan-400 transition-colors">
                                                    {ticket.subject}
                                                </h3>
                                                <Badge variant="outline" className={getStatusColor(ticket.status)}>
                                                    {ticket.status}
                                                </Badge>
                                            </div>
                                            <div className="flex items-center gap-2 text-sm text-zinc-400">
                                                <span>#{ticket._id.slice(-6)}</span>
                                                <span>•</span>
                                                <span>{ticket.category}</span>
                                                <span>•</span>
                                                <span>{new Date(ticket.createdAt).toLocaleDateString()}</span>
                                            </div>
                                        </div>
                                        <div className="text-right">
                                            <span className="text-xs text-zinc-500 font-medium">
                                                Last update
                                            </span>
                                            <p className="text-sm text-zinc-300">
                                                {new Date(ticket.messages[ticket.messages.length - 1]?.createdAt || ticket.createdAt).toLocaleDateString()}
                                            </p>
                                        </div>
                                    </div>
                                </CardContent>
                            </Card>
                        </Link>
                    ))}
                </div>
            )}
        </div>
    )
}
