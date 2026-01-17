"use client"

import { useEffect, useState } from "react"
import { useParams, useRouter } from "next/navigation"
import { getToken } from "@/lib/auth"
import {
    fetchMentorShowcaseProject,
    updateMentorShowcaseStatus,
    ShowcaseProject,
} from "@/lib/api"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog"
import { Textarea } from "@/components/ui/textarea"
import {
    Check,
    X,
    Edit,
    ExternalLink,
    FileText,
    Github,
    Clock,
} from "lucide-react"
import { CompassLoader } from "@/components/ui/compass-loader"
import { useAuth } from "@/contexts/AuthContext"

export default function MentorReviewPage() {
    const params = useParams()
    const router = useRouter()
    const { user } = useAuth()
    const [project, setProject] = useState<ShowcaseProject | null>(null)
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState<string | null>(null)

    const [reviewDialogOpen, setReviewDialogOpen] = useState(false)
    const [reviewNotes, setReviewNotes] = useState("")
    const [actionLoading, setActionLoading] = useState(false)

    const id = params?.id as string

    useEffect(() => {
        if (!id) return
        loadProject()
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [id, user]) // Reload if user changes (e.g. auth load)

    const loadProject = async () => {
        const token = getToken()
        if (!token) {
            // If not logged in, wait for useAuth to potentially handle it or redirect
            if (!user) return
        }

        try {
            setLoading(true)
            const data = await fetchMentorShowcaseProject(token!, id)
            setProject(data.project)
        } catch (err) {
            console.error("Error loading project:", err)
            setError("Failed to load project. It may have been reassigned or removed.")
        } finally {
            setLoading(false)
        }
    }

    const handleAction = async (
        status: "approved" | "rejected" | "changes_requested"
    ) => {
        const token = getToken()
        if (!token || !project) return

        try {
            setActionLoading(true)
            await updateMentorShowcaseStatus(token, project._id, status, reviewNotes)

            // Update local state or redirect?
            // Redirect back to portal after successful action
            router.push("/mentor-portal")
        } catch (err) {
            console.error("Error updating status:", err)
            alert("Failed to update status")
            setActionLoading(false)
        }
    }

    const openReviewDialog = () => {
        setReviewNotes("")
        setReviewDialogOpen(true)
    }

    if (loading) {
        return (
            <div className="min-h-screen bg-[#0A0416] flex items-center justify-center">
                <CompassLoader size={48} />
            </div>
        )
    }

    if (error || !project) {
        return (
            <div className="flex flex-col items-center justify-center min-h-[50vh] text-center px-4">
                <h2 className="text-2xl font-bold mb-4">Error</h2>
                <p className="text-muted-foreground mb-8">{error || "Project not found"}</p>
                <Button onClick={() => router.push("/mentor-portal")} variant="outline">
                    Back to Portal
                </Button>
            </div>
        )
    }

    return (
        <div className="container mx-auto p-6 space-y-6">
            {/* Header Section */}
            <div className="flex flex-col md:flex-row md:items-start justify-between gap-6 mb-8">
                <div className="space-y-2">
                    <div className="flex items-center gap-2 mb-2">
                        <Badge variant="secondary" className="bg-zinc-800 text-zinc-300 hover:bg-zinc-700">
                            {project.program} {project.year}
                        </Badge>
                        {(project.revisionCount || 0) > 0 && (
                            <Badge variant="outline" className="border-blue-500/30 text-blue-400">
                                Revision {project.revisionCount}
                            </Badge>
                        )}
                        {project.status === "changes_requested" && (
                            <Badge variant="outline" className="border-yellow-500/30 text-yellow-400">
                                Changes Requested
                            </Badge>
                        )}
                        {project.status === "approved" && (
                            <Badge variant="outline" className="border-green-500/30 text-green-400">
                                Approved
                            </Badge>
                        )}
                    </div>
                    <h1 className="text-4xl font-bold tracking-tight">{project.projectName}</h1>
                    <div className="flex items-center gap-3 text-muted-foreground">
                        <span className="font-semibold text-foreground">{project.organizationName}</span>
                        <span>•</span>
                        <span>Submitted {new Date(project.createdAt).toLocaleDateString("en-US", { month: 'long', day: 'numeric', year: 'numeric' })}</span>
                    </div>
                </div>

                <div className="flex items-center gap-2">
                    <div className="text-right mr-2 hidden md:block">
                        <p className="font-medium text-sm">{project.studentName}</p>
                        <p className="text-xs text-muted-foreground">{project.studentEmail}</p>
                    </div>
                    <div className="h-10 w-10 rounded-full bg-zinc-800 border border-zinc-700 flex items-center justify-center text-sm font-bold">
                        {(project.studentName || "S")[0].toUpperCase()}
                    </div>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Main Content */}
                <div className="lg:col-span-2 space-y-6">
                    <div className="bg-card border border-border rounded-lg p-6 space-y-4">
                        <h3 className="font-semibold text-lg flex items-center gap-2">
                            <FileText className="w-4 h-4 text-muted-foreground" />
                            Project Description
                        </h3>
                        <p className="whitespace-pre-wrap leading-relaxed text-muted-foreground">
                            {project.description}
                        </p>
                    </div>

                    {project.tags && project.tags.length > 0 && (
                        <div className="bg-card border border-border rounded-lg p-6 space-y-4">
                            <h3 className="font-semibold text-lg">Technologies</h3>
                            <div className="flex flex-wrap gap-2">
                                {project.tags.map((tag, i) => (
                                    <span
                                        key={i}
                                        className="px-3 py-1 text-sm bg-secondary text-secondary-foreground rounded-md font-medium"
                                    >
                                        {tag}
                                    </span>
                                ))}
                            </div>
                        </div>
                    )}


                    {/* History Section */}
                    <div className="bg-card border border-border rounded-lg p-6 space-y-6">
                        <h3 className="font-semibold text-lg flex items-center gap-2">
                            <Clock className="w-4 h-4 text-muted-foreground" />
                            Review History
                        </h3>

                        {(!project.history || project.history.length === 0) ? (
                            <div className="text-center py-6 text-muted-foreground text-sm">
                                <p>No review activity recorded yet.</p>
                            </div>
                        ) : (
                            <div className="relative space-y-8 pl-2">
                                {/* Vertical line */}
                                <div className="absolute left-[11px] top-2 bottom-2 w-[1px] bg-border" />

                                {project.history.slice().reverse().map((item, i) => (
                                    <div key={i} className="relative pl-8">
                                        {/* Dot */}
                                        <div className={`absolute left-0 top-1.5 w-6 h-6 rounded-full border-2 flex items-center justify-center bg-background z-10 
                                            ${item.status === 'approved' ? 'border-green-500/50 text-green-500' :
                                                item.status === 'changes_requested' ? 'border-yellow-500/50 text-yellow-500' :
                                                    item.status === 'rejected' ? 'border-red-500/50 text-red-500' :
                                                        'border-muted text-muted-foreground'}`}
                                        >
                                            <div className={`w-2 h-2 rounded-full ${item.status === 'approved' ? 'bg-green-500' :
                                                item.status === 'changes_requested' ? 'bg-yellow-500' :
                                                    item.status === 'rejected' ? 'bg-red-500' :
                                                        'bg-zinc-500'}`} />
                                        </div>

                                        <div className="space-y-1">
                                            <div className="flex items-center gap-2">
                                                <span className="font-medium capitalize text-sm">
                                                    {item.status.replace('_', ' ')}
                                                </span>
                                                <span className="text-xs text-muted-foreground">
                                                    {new Date(item.updatedAt).toLocaleString()}
                                                </span>
                                            </div>

                                            {item.updatedBy && (
                                                <div className="text-xs text-muted-foreground flex items-center gap-1">
                                                    <span>by</span>
                                                    <span className="font-medium text-foreground">{item.updatedBy.username}</span>
                                                </div>
                                            )}

                                            {item.reviewNotes && (
                                                <div className="mt-2 text-sm text-foreground/90 bg-muted/50 p-3 rounded-md border border-border/50">
                                                    {item.reviewNotes}
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                </div>

                {/* Sidebar Actions */}
                <div className="space-y-6">
                    <div className="bg-card border border-border rounded-lg p-6 space-y-4">
                        <h3 className="font-semibold text-lg">Resources</h3>
                        <div className="flex flex-col gap-2">
                            {project.proposalUrl && (
                                <a
                                    href={project.proposalUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="flex items-center justify-between px-4 py-3 rounded-md bg-secondary/50 hover:bg-secondary transition-colors text-sm font-medium"
                                >
                                    <div className="flex items-center gap-2">
                                        <FileText className="w-4 h-4" />
                                        Proposal Document
                                    </div>
                                    <ExternalLink className="w-3 h-3 text-muted-foreground" />
                                </a>
                            )}
                            {project.codeUrl && (
                                <a
                                    href={project.codeUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="flex items-center justify-between px-4 py-3 rounded-md bg-secondary/50 hover:bg-secondary transition-colors text-sm font-medium"
                                >
                                    <div className="flex items-center gap-2">
                                        <Github className="w-4 h-4" />
                                        Repository
                                    </div>
                                    <ExternalLink className="w-3 h-3 text-muted-foreground" />
                                </a>
                            )}
                            {project.projectUrl && (
                                <a
                                    href={project.projectUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="flex items-center justify-between px-4 py-3 rounded-md bg-secondary/50 hover:bg-secondary transition-colors text-sm font-medium"
                                >
                                    <div className="flex items-center gap-2">
                                        <ExternalLink className="w-4 h-4" />
                                        Live Deployment
                                    </div>
                                    <ExternalLink className="w-3 h-3 text-muted-foreground" />
                                </a>
                            )}
                            {!project.proposalUrl && !project.codeUrl && !project.projectUrl && (
                                <p className="text-sm text-muted-foreground italic">No links provided.</p>
                            )}
                        </div>
                    </div>

                    <div className="bg-card border border-border rounded-lg p-6 space-y-4">
                        <h3 className="font-semibold text-lg">Review Decision</h3>
                        <p className="text-sm text-muted-foreground">Select an action for this proposal.</p>

                        <div className="grid grid-cols-2 gap-3">
                            <Button
                                disabled={actionLoading}
                                onClick={() => handleAction("approved")}
                                className="col-span-2 w-full bg-primary hover:bg-primary/90"
                            >
                                <Check className="w-4 h-4 mr-2" />
                                Approve
                            </Button>
                            <Button
                                disabled={actionLoading}
                                onClick={openReviewDialog}
                                variant="outline"
                                className="w-full"
                            >
                                <Edit className="w-4 h-4 mr-2" />
                                Request Changes
                            </Button>
                            <Button
                                disabled={actionLoading}
                                onClick={() => handleAction("rejected")}
                                variant="destructive"
                                className="w-full"
                            >
                                <X className="w-4 h-4 mr-2" />
                                Reject
                            </Button>
                        </div>
                    </div>
                </div>
            </div>


            {/* Review Dialog */}
            <Dialog open={reviewDialogOpen} onOpenChange={setReviewDialogOpen}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Request Changes</DialogTitle>
                        <DialogDescription>
                            Provide feedback for the student to improve their proposal.
                        </DialogDescription>
                    </DialogHeader>

                    <div className="space-y-4 py-4">
                        <div>
                            <label className="text-sm font-medium mb-2 block">
                                Review Notes
                            </label>
                            <Textarea
                                value={reviewNotes}
                                onChange={(e) => setReviewNotes(e.target.value)}
                                placeholder="Please explain what needs to be changed..."
                                className="min-h-[150px]"
                            />
                        </div>
                    </div>

                    <div className="flex gap-2 justify-end">
                        <Button
                            variant="outline"
                            onClick={() => setReviewDialogOpen(false)}
                        >
                            Cancel
                        </Button>
                        <Button
                            onClick={() => handleAction("changes_requested")}
                            disabled={!reviewNotes.trim() || actionLoading}
                        >
                            Submit Request
                        </Button>
                    </div>
                </DialogContent>
            </Dialog>
        </div >
    )
}
