"use client"

import { useEffect, useState } from "react"
import { useAuth } from "@/contexts/AuthContext"
import { getToken } from "@/lib/auth"
import { fetchAssignedShowcaseProjects, type ShowcaseProject } from "@/lib/api"
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from "@/components/ui/card"
import { FileText, ArrowRight } from "lucide-react"
import { useRouter } from "next/navigation"
import { CompassLoader } from "@/components/ui/compass-loader"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"

export default function MentorReviewsPage() {
    const { user, loading: loadingAuth } = useAuth()
    const router = useRouter()
    const [assignedProjects, setAssignedProjects] = useState<ShowcaseProject[]>([])
    const [loading, setLoading] = useState(true)

    useEffect(() => {
        if (loadingAuth) return

        const fetchData = async () => {
            if (!user) {
                router.push("/login")
                return
            }
            if (!user.isMentor) {
                router.push("/dashboard")
                return
            }

            const token = getToken()
            if (!token) {
                router.push("/login")
                return
            }

            try {
                setLoading(true)
                const { projects } = await fetchAssignedShowcaseProjects(token)
                setAssignedProjects(projects || [])
            } catch (error) {
                console.error("Error fetching assigned projects:", error)
            } finally {
                setLoading(false)
            }
        }

        fetchData()
    }, [user, loadingAuth, router])

    if (loading) {
        return (
            <div className="flex items-center justify-center min-h-screen">
                <CompassLoader size={64} />
            </div>
        )
    }

    return (
        <div className="container mx-auto p-6 space-y-8">
            <div className="flex flex-col gap-2">
                <h1 className="text-3xl font-bold tracking-tight">Showcase Reviews</h1>
                <p className="text-muted-foreground text-lg">Manage and review student proposals assigned to you.</p>
            </div>

            <div className="grid gap-6">
                {assignedProjects.length === 0 ? (
                    <Card className="border-border">
                        <CardContent className="flex flex-col items-center justify-center py-16 text-center space-y-4">
                            <div className="w-16 h-16 bg-muted/50 rounded-full flex items-center justify-center">
                                <FileText className="h-8 w-8 text-muted-foreground/50" />
                            </div>
                            <div className="space-y-1">
                                <h3 className="text-xl font-semibold">No Proposals Assigned</h3>
                                <p className="text-muted-foreground">
                                    You don't have any proposals waiting for your review.
                                </p>
                            </div>
                        </CardContent>
                    </Card>
                ) : (
                    <div className="space-y-4">
                        {assignedProjects.map((project) => (
                            <div
                                key={project._id}
                                className="group flex flex-col md:flex-row md:items-center justify-between p-6 bg-card border border-border rounded-lg hover:border-primary/50 transition-colors gap-6"
                            >
                                <div className="space-y-3 flex-1">
                                    <div className="flex items-center gap-2 flex-wrap">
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

                                    <div>
                                        <h3 className="text-xl font-semibold group-hover:text-primary transition-colors mb-1">
                                            {project.projectName}
                                        </h3>
                                        <div className="flex items-center gap-2 text-sm text-muted-foreground">
                                            <span className="font-medium text-foreground">{project.studentName}</span>
                                            <span>•</span>
                                            <span>{project.organizationName}</span>
                                        </div>
                                    </div>
                                </div>

                                <div className="flex items-center gap-3 w-full md:w-auto pt-4 md:pt-0 border-t md:border-t-0 border-border">
                                    {project.proposalUrl && (
                                        <Button variant="ghost" size="sm" asChild className="hidden md:flex">
                                            <a href={project.proposalUrl} target="_blank" rel="noopener noreferrer" className="gap-2 text-muted-foreground hover:text-foreground">
                                                <FileText className="w-4 h-4" />
                                                Proposal
                                            </a>
                                        </Button>
                                    )}
                                    <Button
                                        onClick={() => router.push(`/mentor-portal/showcase/${project._id}`)}
                                        className="w-full md:w-auto gap-2"
                                    >
                                        Review Proposal
                                        <ArrowRight className="w-4 h-4" />
                                    </Button>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    )
}
