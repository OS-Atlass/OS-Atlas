"use client"

import { useState, useEffect } from "react"
import { useAuth } from "@/contexts/AuthContext"
import { useParams, useRouter } from "next/navigation"
import {
  ArrowLeft,
  Calendar,
  ExternalLink,
  Github,
  FileText,
  Edit,
  Trash2,
  Share2,
  Clock,
  CheckCircle2,
  XCircle,
  AlertCircle,
  Building2,
} from "lucide-react"
import { CompassLoader } from "@/components/ui/compass-loader"
import {
  fetchShowcaseProjectById,
  updateShowcaseProject,
  ShowcaseProject,
} from "@/lib/api"
import Link from "next/link"
import { motion } from "framer-motion"

export default function ProposalDetailsPage() {
  const { id } = useParams()
  const { token, isAuthenticated } = useAuth()
  const router = useRouter()
  const [project, setProject] = useState<ShowcaseProject | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const loadProject = async () => {
      if (!id || !token) return

      try {
        setLoading(true)
        const { project } = await fetchShowcaseProjectById(token, id as string)
        setProject(project)
      } catch (err) {
        console.error("Failed to load project:", err)
        setError("Failed to load proposal details. It may have been deleted.")
      } finally {
        setLoading(false)
      }
    }

    if (isAuthenticated && token) {
      loadProject()
    } else if (!isAuthenticated) {
      // Redirect to login if not authenticated
      // router.push(`/login?redirect=/dashboard/showcase/${id}`)
      // For now, let's just show loading until auth state is resolved
    }
  }, [id, token, isAuthenticated, router])

  const handleDelete = async () => {
    if (
      !confirm(
        "Are you sure you want to delete this proposal? This action cannot be undone."
      )
    ) {
      return
    }

    try {
      if (!token || !project) return

      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_BASE_URL || process.env.NEXT_PUBLIC_API_URL || "https://os-atlas-backend-689708011722.us-central1.run.app"}/api/showcase/${project._id}`,
        {
          method: "DELETE",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
        }
      )

      if (!response.ok) {
        throw new Error("Failed to delete proposal")
      }

      router.push("/dashboard/showcase")
    } catch (err) {
      alert(err instanceof Error ? err.message : "Failed to delete proposal")
    }
  }

  const handleRequestReview = async () => {
    if (!confirm("Are you sure you want to submit this proposal for review?")) {
      return
    }

    try {
      if (!token || !project) return

      await updateShowcaseProject(token, project._id, {
        status: "pending" as const,
      })

      // Refresh local state
      setProject({ ...project, status: "pending" })
      alert("Proposal submitted for review!")
    } catch {
      alert("Failed to submit for review")
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-black flex flex-col items-center justify-center">
        <CompassLoader size={80} />
        <p className="text-zinc-500 font-medium">Loading proposal details...</p>
      </div>
    )
  }

  if (error || !project) {
    return (
      <div className="min-h-screen bg-black flex flex-col items-center justify-center p-4 text-center">
        <div className="w-16 h-16 bg-red-500/10 rounded-full flex items-center justify-center mb-6 border border-red-500/20">
          <AlertCircle className="w-8 h-8 text-red-500" />
        </div>
        <h2 className="text-2xl font-bold text-white mb-2">
          {error || "Proposal not found"}
        </h2>
        <p className="text-zinc-400 mb-8 max-w-md">
          The proposal you are looking for might have been deleted or you
          don&apos;t have permission to view it.
        </p>
        <Link
          href="/dashboard/showcase"
          className="px-6 py-3 bg-white text-black rounded-xl font-bold hover:bg-zinc-200 transition-all flex items-center gap-2"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Workspace
        </Link>
      </div>
    )
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case "approved":
        return "text-cyan-400 bg-cyan-500/10 border-cyan-500/20"
      case "rejected":
        return "text-red-400 bg-red-500/10 border-red-500/20"
      case "changes_requested":
        return "text-orange-400 bg-orange-500/10 border-orange-500/20"
      case "pending":
        return "text-yellow-400 bg-yellow-500/10 border-yellow-500/20"
      default:
        return "text-zinc-400 bg-zinc-500/10 border-zinc-500/20"
    }
  }

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "approved":
        return <CheckCircle2 className="w-4 h-4" />
      case "rejected":
        return <XCircle className="w-4 h-4" />
      case "changes_requested":
        return <AlertCircle className="w-4 h-4" />
      case "pending":
        return <Clock className="w-4 h-4" />
      default:
        return <FileText className="w-4 h-4" />
    }
  }

  const getStatusLabel = (status: string) => {
    switch (status) {
      case "changes_requested":
        return "Changes Requested"
      default:
        return status.charAt(0).toUpperCase() + status.slice(1)
    }
  }

  return (
    <div className="min-h-screen bg-black relative overflow-hidden font-sans selection:bg-cyan-500/30">
      {/* Background Elements */}
      <div className="absolute inset-0 z-0 pointer-events-none">
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#80808012_1px,transparent_1px),linear-gradient(to_bottom,#80808012_1px,transparent_1px)] bg-[size:40px_40px]" />
        <div className="absolute top-0 right-0 w-[600px] h-[600px] bg-cyan-500/5 rounded-full blur-[120px] pointer-events-none" />
      </div>

      <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-12 relative z-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Main Content - Wrapped in a single card for a professional document feel */}
          <div className="lg:col-span-8">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-zinc-900/40 backdrop-blur-xl border border-white/10 rounded-3xl p-8 md:p-10 shadow-2xl"
            >
              {/* Header Section */}
              <div className="space-y-6 mb-10">
                <div className="flex flex-wrap items-center gap-3">
                  <div
                    className={`px-3 py-1 rounded-full border flex items-center gap-2 text-xs font-bold uppercase tracking-wider ${getStatusColor(
                      project.status
                    )}`}
                  >
                    {getStatusIcon(project.status)}
                    {getStatusLabel(project.status)}
                  </div>
                  <div className="px-3 py-1 rounded-full border border-white/10 bg-white/5 text-zinc-400 text-xs font-medium flex items-center gap-2">
                    <Calendar className="w-3 h-3" />
                    {project.program} {project.year}
                  </div>
                </div>

                <h1 className="text-4xl md:text-5xl font-bold text-white leading-tight tracking-tight">
                  {project.projectName}
                </h1>

                <div className="flex flex-wrap items-center gap-6 text-zinc-400 pt-2">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-gradient-to-br from-cyan-500 to-purple-500 flex items-center justify-center text-white font-bold text-xs shadow-lg">
                      {project.studentName.charAt(0)}
                    </div>
                    <div>
                      <p className="text-xs text-zinc-500 font-medium uppercase tracking-wider">
                        Author
                      </p>
                      <p className="font-medium text-zinc-200">
                        {project.studentName}
                      </p>
                    </div>
                  </div>
                  <div className="w-px h-8 bg-white/10" />
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-zinc-800 border border-white/10 flex items-center justify-center text-zinc-400">
                      <Building2 className="w-4 h-4" />
                    </div>
                    <div>
                      <p className="text-xs text-zinc-500 font-medium uppercase tracking-wider">
                        Organization
                      </p>
                      <p className="font-medium text-zinc-200">
                        {project.organizationName}
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Separator */}
              <div className="w-full h-px bg-gradient-to-r from-transparent via-white/10 to-transparent my-10" />

              {/* Description Section */}
              <div className="prose prose-invert max-w-none">
                <h3 className="text-xl font-bold text-white mb-6 flex items-center gap-2">
                  About the Project
                </h3>
                <div className="text-zinc-300 text-lg leading-loose whitespace-pre-wrap font-light tracking-wide">
                  {project.description}
                </div>
              </div>

              {/* Review Feedback (if any) */}
              {project.reviewNotes && (
                <div className="mt-10 bg-yellow-500/5 border border-yellow-500/10 rounded-2xl p-6">
                  <h3 className="text-lg font-bold text-yellow-500 mb-4 flex items-center gap-2">
                    <AlertCircle className="w-5 h-5" />
                    Mentor Feedback
                  </h3>
                  <div className="text-zinc-300 leading-relaxed whitespace-pre-wrap">
                    {project.reviewNotes}
                  </div>
                </div>
              )}
            </motion.div>
          </div>

          {/* Sidebar */}
          <div className="lg:col-span-4 space-y-6">
            {/* Actions Card (Owner Only) */}
            {(project.status === "draft" ||
              project.status === "changes_requested") && (
              <motion.div
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.1 }}
                className="bg-zinc-900/40 backdrop-blur-xl border border-white/10 rounded-3xl p-6 shadow-xl"
              >
                <h3 className="text-xs font-bold text-zinc-500 uppercase tracking-wider mb-4">
                  Actions
                </h3>
                <div className="space-y-3">
                  <button
                    onClick={() => {
                      router.push(`/dashboard/showcase?edit=${project._id}`)
                    }}
                    className="w-full py-3 bg-white text-black hover:bg-zinc-200 rounded-xl font-bold transition-all flex items-center justify-center gap-2 text-sm shadow-lg shadow-white/5"
                  >
                    <Edit className="w-4 h-4" />
                    Edit Proposal
                  </button>
                  <button
                    onClick={handleRequestReview}
                    className="w-full py-3 bg-zinc-800 text-white hover:bg-zinc-700 rounded-xl font-bold transition-all flex items-center justify-center gap-2 text-sm border border-white/5"
                  >
                    <Clock className="w-4 h-4" />
                    Request Review
                  </button>
                  <button
                    onClick={handleDelete}
                    className="w-full py-3 bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/20 rounded-xl font-bold transition-all flex items-center justify-center gap-2 text-sm"
                  >
                    <Trash2 className="w-4 h-4" />
                    Delete Proposal
                  </button>
                </div>
              </motion.div>
            )}

            {/* Links Card */}
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.2 }}
              className="bg-zinc-900/40 backdrop-blur-xl border border-white/10 rounded-3xl p-6 shadow-xl"
            >
              <h3 className="text-xs font-bold text-zinc-500 uppercase tracking-wider mb-4">
                Project Links
              </h3>
              <div className="space-y-3">
                {project.proposalUrl ? (
                  <a
                    href={project.proposalUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center justify-between p-4 bg-zinc-800/50 hover:bg-zinc-800 border border-white/5 rounded-xl transition-all group"
                  >
                    <div className="flex items-center gap-3">
                      <div className="p-2 bg-blue-500/10 rounded-lg text-blue-400 group-hover:bg-blue-500/20 transition-colors">
                        <FileText className="w-4 h-4" />
                      </div>
                      <span className="font-medium text-zinc-300 group-hover:text-white transition-colors">
                        Proposal
                      </span>
                    </div>
                    <ExternalLink className="w-4 h-4 text-zinc-600 group-hover:text-white transition-colors" />
                  </a>
                ) : (
                  <div className="p-4 bg-zinc-800/20 border border-white/5 rounded-xl flex items-center gap-3 opacity-50 cursor-not-allowed">
                    <div className="p-2 bg-zinc-500/10 rounded-lg text-zinc-500">
                      <FileText className="w-4 h-4" />
                    </div>
                    <span className="font-medium text-zinc-500">
                      No Proposal Link
                    </span>
                  </div>
                )}

                {project.codeUrl ? (
                  <a
                    href={project.codeUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center justify-between p-4 bg-zinc-800/50 hover:bg-zinc-800 border border-white/5 rounded-xl transition-all group"
                  >
                    <div className="flex items-center gap-3">
                      <div className="p-2 bg-purple-500/10 rounded-lg text-purple-400 group-hover:bg-purple-500/20 transition-colors">
                        <Github className="w-4 h-4" />
                      </div>
                      <span className="font-medium text-zinc-300 group-hover:text-white transition-colors">
                        Source Code
                      </span>
                    </div>
                    <ExternalLink className="w-4 h-4 text-zinc-600 group-hover:text-white transition-colors" />
                  </a>
                ) : (
                  <div className="p-4 bg-zinc-800/20 border border-white/5 rounded-xl flex items-center gap-3 opacity-50 cursor-not-allowed">
                    <div className="p-2 bg-zinc-500/10 rounded-lg text-zinc-500">
                      <Github className="w-4 h-4" />
                    </div>
                    <span className="font-medium text-zinc-500">
                      No Code Link
                    </span>
                  </div>
                )}

                {project.projectUrl ? (
                  <a
                    href={project.projectUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center justify-between p-4 bg-zinc-800/50 hover:bg-zinc-800 border border-white/5 rounded-xl transition-all group"
                  >
                    <div className="flex items-center gap-3">
                      <div className="p-2 bg-cyan-500/10 rounded-lg text-cyan-400 group-hover:bg-cyan-500/20 transition-colors">
                        <ExternalLink className="w-4 h-4" />
                      </div>
                      <span className="font-medium text-zinc-300 group-hover:text-white transition-colors">
                        Live Project
                      </span>
                    </div>
                    <ExternalLink className="w-4 h-4 text-zinc-600 group-hover:text-white transition-colors" />
                  </a>
                ) : (
                  <div className="p-4 bg-zinc-800/20 border border-white/5 rounded-xl flex items-center gap-3 opacity-50 cursor-not-allowed">
                    <div className="p-2 bg-zinc-500/10 rounded-lg text-zinc-500">
                      <ExternalLink className="w-4 h-4" />
                    </div>
                    <span className="font-medium text-zinc-500">
                      No Project Link
                    </span>
                  </div>
                )}
              </div>
            </motion.div>

            {/* Tags Card */}
            {project.tags && project.tags.length > 0 && (
              <motion.div
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.3 }}
                className="bg-zinc-900/40 backdrop-blur-xl border border-white/10 rounded-3xl p-6 shadow-xl"
              >
                <h3 className="text-xs font-bold text-zinc-500 uppercase tracking-wider mb-4">
                  Tags
                </h3>
                <div className="flex flex-wrap gap-2">
                  {project.tags.map((tag, idx) => (
                    <span
                      key={idx}
                      className="px-3 py-1.5 text-xs font-medium text-zinc-300 bg-zinc-800/50 border border-white/5 rounded-lg hover:bg-zinc-800 transition-colors cursor-default"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              </motion.div>
            )}

            {/* Share Card */}
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.4 }}
              className="bg-zinc-900/40 backdrop-blur-xl border border-white/10 rounded-3xl p-6 shadow-xl"
            >
              <h3 className="text-xs font-bold text-zinc-500 uppercase tracking-wider mb-4">
                Share
              </h3>
              <button
                onClick={() => {
                  navigator.clipboard.writeText(window.location.href)
                  alert("Link copied to clipboard!")
                }}
                className="w-full py-3 bg-zinc-800/50 hover:bg-zinc-800 text-zinc-300 hover:text-white border border-white/5 rounded-xl font-medium transition-all flex items-center justify-center gap-2 group"
              >
                <Share2 className="w-4 h-4 group-hover:scale-110 transition-transform" />
                Copy Link
              </button>
            </motion.div>
          </div>
        </div>
      </div>
    </div>
  )
}
