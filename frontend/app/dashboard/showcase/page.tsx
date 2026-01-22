"use client"

import { useState, useEffect } from "react"
import { useAuth } from "@/contexts/AuthContext"
import {
  Award,
  ExternalLink,
  Plus,
  Github,
  FileText,
  Edit,
  X,
  Trash2,
  Sparkles,
  ArrowRight,
} from "lucide-react"
import { CompassLoader } from "@/components/ui/compass-loader"
import {
  fetchShowcaseProjects,
  submitShowcaseProject,
  updateShowcaseProject,
  ShowcaseProject,
} from "@/lib/api"
import { saveShowcaseCache, loadShowcaseCache } from "@/lib/showcasePrefetch"
import Link from "next/link"
import { useRouter, useSearchParams } from "next/navigation"
import { motion, AnimatePresence } from "framer-motion"
import { hasFeatureAccess } from "@/lib/featureAccess"
import { FeatureLocked } from "@/components/shared/FeatureLocked"

const SHOWCASE_REDIRECT = "/dashboard/showcase"

// Type for window object extension
declare global {
  interface Window {
    editingProjectId?: string | null
    isEditOnly?: boolean
  }
}

export default function ShowcasePage() {
  const { user, token, isAuthenticated, loading: authLoading } = useAuth()
  const router = useRouter()

  if (!authLoading && !hasFeatureAccess(user, "showcase")) {
    return (
      <div className="pt-20 px-6">
        <FeatureLocked featureName="Proposal Showcase" requiredPlan="Premium" />
      </div>
    )
  }

  const [projects, setProjects] = useState<ShowcaseProject[]>([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)

  const searchParams = useSearchParams()
  const editId = searchParams.get("edit")

  // Helper to clear editing state from window object
  const clearEditingState = () => {
    window.editingProjectId = null
    window.isEditOnly = false
  }
  const [formData, setFormData] = useState({
    projectName: "",
    studentName: "",
    studentEmail: "",
    organization: "",
    organizationName: "",
    program: "GSoC" as "GSoC" | "LFX" | "SoB" | "ESoC",
    year: new Date().getFullYear() - 1,
    description: "",
    proposalUrl: "",
    projectUrl: "",
    codeUrl: "",
    tags: "",
  })

  useEffect(() => {
    // Check for edit query param
    if (editId && projects.length > 0) {
      const projectToEdit = projects.find((p) => p._id === editId)
      if (projectToEdit) {
        setFormData({
          projectName: projectToEdit.projectName,
          studentName: projectToEdit.studentName,
          studentEmail: projectToEdit.studentEmail || "",
          organization: projectToEdit.organization,
          organizationName: projectToEdit.organizationName,
          program: projectToEdit.program,
          year: projectToEdit.year,
          description: projectToEdit.description,
          proposalUrl: projectToEdit.proposalUrl || "",
          projectUrl: projectToEdit.projectUrl || "",
          codeUrl: projectToEdit.codeUrl || "",
          tags: projectToEdit.tags?.join(", ") || "",
        })
        window.editingProjectId = projectToEdit._id
        window.isEditOnly = true
        setShowForm(true)

        // Clean up URL
        router.replace("/dashboard/showcase")
      }
    }
  }, [editId, projects, router])

  useEffect(() => {
    // Try to load from cache first for instant loading
    const cached = loadShowcaseCache()
    if (cached) {
      setProjects(cached.projects)
      setLoading(false)
      console.log("✅ Instant load from cached showcase data")
    } else {
      loadProjects()
    }

    // Always fetch fresh data in background to ensure real-time updates
    // This implements a "stale-while-revalidate" strategy
    loadProjects(true)

    // Set up polling interval for real-time updates (every 15 seconds)
    const intervalId = setInterval(() => {
      loadProjects(true)
    }, 15000)

    // Cleanup interval on unmount
    return () => clearInterval(intervalId)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const loadProjects = async (isBackgroundRefresh = false) => {
    try {
      if (!isBackgroundRefresh) {
        setLoading(true)
      }

      // Get token if authenticated
      let finalToken: string | undefined
      if (token && isAuthenticated) {
        try {
          const { verifyToken, getToken } = await import("@/lib/supabaseAuth")
          const authResponse = await verifyToken()
          if (authResponse && authResponse.valid) {
            finalToken = getToken() || token
          }
        } catch {
          // Token verification failed, continue without auth
        }
      }

      // Fetch projects (with auth if available to get pending projects)
      const data = await fetchShowcaseProjects({
        limit: 100,
        token: finalToken,
        view: "mine",
      })

      setProjects(data.projects)

      // Save to cache for future instant loading
      saveShowcaseCache(data.projects, data.pendingCount)

      if (!isBackgroundRefresh) {
        console.log("✅ Showcase data loaded and cached")
      } else {
        console.log("✅ Showcase cache refreshed in background")
      }
    } catch (err) {
      console.error("Failed to load projects:", err)
    } finally {
      if (!isBackgroundRefresh) {
        setLoading(false)
      }
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!token || !isAuthenticated) {
      if (
        confirm(
          "Please log in to submit a project. Would you like to go to the login page?"
        )
      ) {
        router.push(`/login?redirect=${SHOWCASE_REDIRECT}`)
      }
      return
    }

    try {
      // Refresh token if needed by verifying it first
      const { verifyToken, getToken } = await import("@/lib/supabaseAuth")
      const authResponse = await verifyToken()

      if (!authResponse || !authResponse.valid) {
        alert("Your session has expired. Please log in again.")
        router.push(`/login?redirect=${SHOWCASE_REDIRECT}`)
        return
      }

      // Get the latest token (might have been refreshed)
      const finalToken = getToken() || token
      if (!finalToken) {
        alert("No authentication token found. Please log in again.")
        router.push(`/login?redirect=${SHOWCASE_REDIRECT}`)
        return
      }

      // Set organization to match organizationName for consistency
      const projectData = {
        ...formData,
        organization: formData.organizationName || formData.organization,
        tags: formData.tags
          .split(",")
          .map((t) => t.trim())
          .filter(Boolean),
      }
      // Check if we are editing
      const editingProjectId = window.editingProjectId

      if (editingProjectId) {
        const isEditOnly = window.isEditOnly

        // Add status: "pending" to request review again, unless it's edit-only
        const updateData = isEditOnly
          ? projectData
          : { ...projectData, status: "pending" as const }

        const response = await updateShowcaseProject(
          finalToken,
          editingProjectId,
          updateData
        )

        if (isEditOnly) {
          alert(response.message || "Project updated successfully!")
        } else {
          alert(response.message || "Project updated and submitted for review!")
        }

        // Clear editing state
        clearEditingState()
      } else {
        const response = await submitShowcaseProject(finalToken, projectData)
        alert(
          response.message ||
          "Project submitted successfully! It will be reviewed by moderators."
        )
      }

      setShowForm(false)
      setFormData({
        projectName: "",
        studentName: "",
        studentEmail: "",
        organization: "",
        organizationName: "",
        program: "GSoC",
        year: new Date().getFullYear() - 1,
        description: "",
        proposalUrl: "",
        projectUrl: "",
        codeUrl: "",
        tags: "",
      })
      // Reload projects to show the newly submitted one (if user is viewing their own)
      await loadProjects()
    } catch (err) {
      alert(err instanceof Error ? err.message : "Failed to submit project")
    }
  }

  const handleDelete = async (projectId: string) => {
    if (
      !confirm(
        "Are you sure you want to delete this project? This action cannot be undone."
      )
    ) {
      return
    }

    try {
      const { verifyToken, getToken } = await import("@/lib/supabaseAuth")
      const authResponse = await verifyToken()

      if (!authResponse || !authResponse.valid) {
        alert("Your session has expired. Please log in again.")
        router.push(`/login?redirect=${SHOWCASE_REDIRECT}`)
        return
      }

      const finalToken = getToken() || token
      if (!finalToken) {
        alert("No authentication token found. Please log in again.")
        return
      }

      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_BASE_URL || process.env.NEXT_PUBLIC_API_URL || "https://os-atlas-backend-689708011722.us-central1.run.app"}/api/showcase/${projectId}`,
        {
          method: "DELETE",
          headers: {
            Authorization: `Bearer ${finalToken}`,
            "Content-Type": "application/json",
          },
        }
      )

      if (!response.ok) {
        const error = await response
          .json()
          .catch(() => ({ error: "Failed to delete project" }))
        throw new Error(error.error || "Failed to delete project")
      }

      // Remove from local state
      setProjects((prev) => prev.filter((p) => p._id !== projectId))
      alert("Project deleted successfully!")
    } catch (err) {
      alert(err instanceof Error ? err.message : "Failed to delete project")
    }
  }

  return (
    <div className="relative min-h-screen bg-black overflow-hidden">
      {/* Background Elements */}
      <div className="absolute inset-0 z-0 pointer-events-none">
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#80808012_1px,transparent_1px),linear-gradient(to_bottom,#80808012_1px,transparent_1px)] bg-[size:40px_40px]" />
      </div>

      <div className="w-full max-w-none px-4 sm:px-6 lg:px-8 py-6 relative z-10">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8 }}
          className="relative mb-6"
        >
          <div className="w-full bg-black/40 backdrop-blur-xl border border-white/10 rounded-2xl p-2 flex flex-col lg:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-4 px-2">
              <div className="h-10 w-10 rounded-xl bg-white/5 flex items-center justify-center border border-white/5">
                <Award className="w-5 h-5 text-cyan-500" />
              </div>
              <p className="text-zinc-400 text-sm font-medium">
                Draft your proposals and request reviews from mentors.
              </p>
            </div>

            <div className="w-full lg:w-auto">
              {isAuthenticated && user ? (
                <button
                  onClick={() => {
                    if (showForm) {
                      clearEditingState()
                    }
                    setShowForm(!showForm)
                  }}
                  className="w-full lg:w-auto h-9 px-4 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center text-white text-sm hover:bg-white/10 hover:border-cyan-500/50 transition-all duration-300 gap-2 shadow-none"
                >
                  <Plus className="w-4 h-4 text-cyan-500" />
                  New Proposal
                </button>
              ) : (
                <Link
                  href={`/login?redirect=${SHOWCASE_REDIRECT}`}
                  className="w-full lg:w-auto h-9 px-4 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center text-white text-sm hover:bg-white/10 hover:border-cyan-500/50 transition-all duration-300 gap-2 shadow-none"
                >
                  <Plus className="w-4 h-4 text-cyan-500" />
                  Log In to Draft
                </Link>
              )}
            </div>
          </div>
        </motion.div>

        <AnimatePresence>
          {showForm && isAuthenticated && user && (
            <motion.div
              initial={{ opacity: 0, height: 0, marginBottom: 0 }}
              animate={{ opacity: 1, height: "auto", marginBottom: 32 }}
              exit={{ opacity: 0, height: 0, marginBottom: 0 }}
              className="overflow-hidden"
            >
              <div className="p-6 md:p-8 bg-zinc-900/80 backdrop-blur-xl border border-white/10 rounded-3xl shadow-2xl">
                <div className="flex items-center justify-between mb-8">
                  <h2 className="text-2xl font-bold text-white flex items-center gap-3">
                    <Edit className="w-6 h-6 text-cyan-400" />
                    Submit Your Project
                  </h2>
                  <button
                    onClick={() => {
                      clearEditingState()
                      setShowForm(false)
                    }}
                    className="text-zinc-400 hover:text-white transition-colors p-2 hover:bg-white/5 rounded-full"
                  >
                    <X className="w-6 h-6" />
                  </button>
                </div>
                <form onSubmit={handleSubmit} className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-2">
                      <label className="text-sm font-bold text-zinc-400 uppercase tracking-wider">
                        Project Name *
                      </label>
                      <input
                        type="text"
                        value={formData.projectName}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            projectName: e.target.value,
                          })
                        }
                        className="w-full px-4 py-3 bg-black/50 border border-white/10 rounded-xl text-white placeholder:text-zinc-600 focus:outline-none focus:border-cyan-500/50 focus:ring-1 focus:ring-cyan-500/50 transition-all"
                        required
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-sm font-bold text-zinc-400 uppercase tracking-wider">
                        Your Name *
                      </label>
                      <input
                        type="text"
                        value={formData.studentName}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            studentName: e.target.value,
                          })
                        }
                        className="w-full px-4 py-3 bg-black/50 border border-white/10 rounded-xl text-white placeholder:text-zinc-600 focus:outline-none focus:border-cyan-500/50 focus:ring-1 focus:ring-cyan-500/50 transition-all"
                        required
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-sm font-bold text-zinc-400 uppercase tracking-wider">
                        Organization *
                      </label>
                      <input
                        type="text"
                        value={formData.organizationName}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            organizationName: e.target.value,
                          })
                        }
                        placeholder="Organization name"
                        className="w-full px-4 py-3 bg-black/50 border border-white/10 rounded-xl text-white placeholder:text-zinc-600 focus:outline-none focus:border-cyan-500/50 focus:ring-1 focus:ring-cyan-500/50 transition-all"
                        required
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-sm font-bold text-zinc-400 uppercase tracking-wider">
                        Program *
                      </label>
                      <select
                        value={formData.program}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            program: e.target.value as typeof formData.program,
                          })
                        }
                        className="w-full px-4 py-3 bg-black/50 border border-white/10 rounded-xl text-white focus:outline-none focus:border-cyan-500/50 focus:ring-1 focus:ring-cyan-500/50 transition-all"
                      >
                        <option value="GSoC">GSoC</option>
                        <option value="LFX">LFX</option>
                        <option value="SoB">SoB</option>
                        <option value="ESoC">ESoC</option>
                      </select>
                    </div>
                    <div className="space-y-2">
                      <label className="text-sm font-bold text-zinc-400 uppercase tracking-wider">
                        Year *
                      </label>
                      <input
                        type="number"
                        value={isNaN(formData.year) ? "" : formData.year}
                        onChange={(e) => {
                          const inputValue = e.target.value
                          if (inputValue === "") {
                            setFormData({
                              ...formData,
                              year: new Date().getFullYear() - 1,
                            })
                          } else {
                            const yearValue = parseInt(inputValue, 10)
                            if (!isNaN(yearValue)) {
                              setFormData({ ...formData, year: yearValue })
                            }
                          }
                        }}
                        className="w-full px-4 py-3 bg-black/50 border border-white/10 rounded-xl text-white placeholder:text-zinc-600 focus:outline-none focus:border-cyan-500/50 focus:ring-1 focus:ring-cyan-500/50 transition-all"
                        required
                        min="2020"
                        max={new Date().getFullYear() + 1}
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-sm font-bold text-zinc-400 uppercase tracking-wider">
                        Email
                      </label>
                      <input
                        type="email"
                        value={formData.studentEmail}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            studentEmail: e.target.value,
                          })
                        }
                        className="w-full px-4 py-3 bg-black/50 border border-white/10 rounded-xl text-white placeholder:text-zinc-600 focus:outline-none focus:border-cyan-500/50 focus:ring-1 focus:ring-cyan-500/50 transition-all"
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-bold text-zinc-400 uppercase tracking-wider">
                      Description *
                    </label>
                    <textarea
                      value={formData.description}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          description: e.target.value,
                        })
                      }
                      rows={4}
                      className="w-full px-4 py-3 bg-black/50 border border-white/10 rounded-xl text-white placeholder:text-zinc-600 focus:outline-none focus:border-cyan-500/50 focus:ring-1 focus:ring-cyan-500/50 transition-all resize-none"
                      required
                    />
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    <div className="space-y-2">
                      <label className="text-sm font-bold text-zinc-400 uppercase tracking-wider">
                        Proposal URL *
                      </label>
                      <input
                        type="url"
                        value={formData.proposalUrl}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            proposalUrl: e.target.value,
                          })
                        }
                        placeholder="https://..."
                        className="w-full px-4 py-3 bg-black/50 border border-white/10 rounded-xl text-white placeholder:text-zinc-600 focus:outline-none focus:border-cyan-500/50 focus:ring-1 focus:ring-cyan-500/50 transition-all"
                        required
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-sm font-bold text-zinc-400 uppercase tracking-wider">
                        Project URL *
                      </label>
                      <input
                        type="url"
                        value={formData.projectUrl}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            projectUrl: e.target.value,
                          })
                        }
                        placeholder="https://..."
                        className="w-full px-4 py-3 bg-black/50 border border-white/10 rounded-xl text-white placeholder:text-zinc-600 focus:outline-none focus:border-cyan-500/50 focus:ring-1 focus:ring-cyan-500/50 transition-all"
                        required
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-sm font-bold text-zinc-400 uppercase tracking-wider">
                        Code URL (GitHub) *
                      </label>
                      <input
                        type="url"
                        value={formData.codeUrl}
                        onChange={(e) =>
                          setFormData({ ...formData, codeUrl: e.target.value })
                        }
                        placeholder="https://github.com/..."
                        className="w-full px-4 py-3 bg-black/50 border border-white/10 rounded-xl text-white placeholder:text-zinc-600 focus:outline-none focus:border-cyan-500/50 focus:ring-1 focus:ring-cyan-500/50 transition-all"
                        required
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-bold text-zinc-400 uppercase tracking-wider">
                      Tags (comma-separated)
                    </label>
                    <input
                      type="text"
                      value={formData.tags}
                      onChange={(e) =>
                        setFormData({ ...formData, tags: e.target.value })
                      }
                      placeholder="Python, Machine Learning, Web Development"
                      className="w-full px-4 py-3 bg-black/50 border border-white/10 rounded-xl text-white placeholder:text-zinc-600 focus:outline-none focus:border-cyan-500/50 focus:ring-1 focus:ring-cyan-500/50 transition-all"
                    />
                  </div>
                  <div className="flex gap-4 pt-4">
                    <button
                      type="submit"
                      className="px-8 py-3 bg-cyan-500 hover:bg-cyan-400 text-black rounded-xl font-bold transition-all shadow-[0_0_20px_rgba(6,182,212,0.3)] hover:shadow-[0_0_30px_rgba(6,182,212,0.5)]"
                    >
                      Submit Project
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        clearEditingState()
                        setShowForm(false)
                      }}
                      className="px-8 py-3 bg-zinc-800 hover:bg-zinc-700 text-white rounded-xl font-bold transition-all"
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {loading ? (
          <div className="flex flex-col items-center justify-center py-32">
            <CompassLoader size={80} />
            <p className="text-zinc-500 font-medium">Loading projects...</p>
          </div>
        ) : projects.length === 0 ? (
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="flex flex-col items-center justify-center min-h-[70vh] text-center"
          >
            <div className="w-20 h-20 rounded-full bg-zinc-900/50 border border-zinc-800 flex items-center justify-center mb-6">
              <Sparkles className="w-10 h-10 text-zinc-600" />
            </div>

            <h2 className="text-xl font-semibold text-white mb-2">
              No proposals yet
            </h2>

            <p className="text-zinc-500 mb-8 max-w-sm text-center leading-relaxed">
              Start drafting your proposal to get feedback from mentors.
            </p>

            {isAuthenticated && user && (
              <button
                onClick={() => setShowForm(true)}
                className="px-8 py-2.5 bg-white text-black text-sm font-medium rounded-full hover:bg-zinc-200 transition-colors"
              >
                Draft Your First Proposal
              </button>
            )}
          </motion.div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {projects.map((project, index) => (
              <motion.div
                key={project._id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.05 }}
                onClick={() =>
                  router.push(`/dashboard/showcase/${project._id}`)
                }
                className="group relative flex flex-col h-full bg-zinc-950/90 backdrop-blur-2xl rounded-[1.75rem] border border-white/10 p-6 shadow-2xl transition-all duration-500 hover:border-cyan-500/50 overflow-hidden cursor-pointer"
              >
                {/* Subtle Cyan Gradient */}
                <div className="absolute top-0 right-0 w-full h-full bg-[radial-gradient(circle_at_top_right,rgba(6,182,212,0.1),transparent_50%)] pointer-events-none" />

                {/* Delete Button */}
                {(project.status === "draft" ||
                  project.status === "changes_requested") && (
                    <button
                      onClick={(e) => {
                        e.stopPropagation()
                        handleDelete(project._id)
                      }}
                      className="absolute top-4 right-4 z-20 p-2 bg-red-500/10 hover:bg-red-500/20 text-red-400 rounded-lg border border-red-500/20 transition-all"
                      title="Delete project"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}

                <div className="relative z-10 flex-1 flex flex-col">
                  {/* Tags & Status */}
                  <div className="flex flex-wrap gap-2 mb-4">
                    <span className="px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-white bg-white/10 border border-white/10 rounded-lg">
                      {project.program} {project.year}
                    </span>
                    {project.status === "pending" && (
                      <span className="px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-yellow-300 bg-yellow-500/10 border border-yellow-500/20 rounded-lg">
                        Pending
                      </span>
                    )}
                    {project.status === "draft" && (
                      <span className="px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-zinc-400 bg-zinc-500/10 border border-zinc-500/20 rounded-lg">
                        Draft
                      </span>
                    )}
                    {project.status === "changes_requested" && (
                      <span className="px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-orange-300 bg-orange-500/10 border border-orange-500/20 rounded-lg">
                        Changes Requested
                      </span>
                    )}
                    {project.status === "approved" && (
                      <span className="px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-cyan-300 bg-cyan-500/10 border border-cyan-500/20 rounded-lg">
                        Approved
                      </span>
                    )}
                    {project.status === "rejected" && (
                      <span className="px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-red-300 bg-red-500/10 border border-red-500/20 rounded-lg">
                        Rejected
                      </span>
                    )}
                  </div>

                  <h3 className="font-bold text-xl text-white mb-2 group-hover:text-cyan-400 transition-colors">
                    {project.projectName}
                  </h3>

                  <div className="mb-4">
                    <p className="text-sm text-zinc-400 font-medium">
                      By {project.studentName}
                    </p>
                    <p className="text-xs text-zinc-500 uppercase tracking-wider font-bold mt-1">
                      {project.organizationName}
                    </p>
                  </div>

                  <p className="text-sm text-zinc-400 mb-6 line-clamp-3 leading-relaxed flex-1">
                    {project.description}
                  </p>

                  {/* Tech Tags */}
                  {project.tags && project.tags.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 mb-6">
                      {project.tags.slice(0, 3).map((tag, idx) => (
                        <span
                          key={idx}
                          className="px-2 py-1 text-[10px] font-medium text-zinc-300 bg-zinc-900/50 border border-white/5 rounded-lg"
                        >
                          {tag}
                        </span>
                      ))}
                      {project.tags.length > 3 && (
                        <span className="px-2 py-1 text-[10px] font-medium text-zinc-500 bg-zinc-900/50 border border-white/5 rounded-lg">
                          +{project.tags.length - 3}
                        </span>
                      )}
                    </div>
                  )}

                  {/* Links */}
                  <div
                    className="flex gap-2 mt-auto pt-4 border-t border-white/5"
                    onClick={(e) => e.stopPropagation()}
                  >
                    {project.proposalUrl && (
                      <a
                        href={project.proposalUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="p-2 text-zinc-400 hover:text-white hover:bg-white/5 rounded-lg transition-colors"
                        title="View Proposal"
                      >
                        <FileText className="w-4 h-4" />
                      </a>
                    )}
                    {project.codeUrl && (
                      <a
                        href={project.codeUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="p-2 text-zinc-400 hover:text-white hover:bg-white/5 rounded-lg transition-colors"
                        title="View Code"
                      >
                        <Github className="w-4 h-4" />
                      </a>
                    )}
                    {project.projectUrl && (
                      <a
                        href={project.projectUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="p-2 text-zinc-400 hover:text-white hover:bg-white/5 rounded-lg transition-colors"
                        title="View Project"
                      >
                        <ExternalLink className="w-4 h-4" />
                      </a>
                    )}
                  </div>

                  {/* Action Buttons for Owners */}
                  {(project.status === "changes_requested" ||
                    project.status === "draft") && (
                      <div
                        className="mt-4 pt-4 border-t border-white/5 flex gap-2"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <button
                          onClick={() => {
                            setFormData({
                              projectName: project.projectName,
                              studentName: project.studentName,
                              studentEmail: project.studentEmail || "",
                              organization: project.organization as string,
                              organizationName: project.organizationName,
                              program: project.program,
                              year: project.year,
                              description: project.description,
                              proposalUrl: project.proposalUrl || "",
                              projectUrl: project.projectUrl || "",
                              codeUrl: project.codeUrl || "",
                              tags: project.tags?.join(", ") || "",
                            })
                            window.editingProjectId = project._id
                            window.isEditOnly = true
                            setShowForm(true)
                          }}
                          className="flex-1 py-2 text-xs font-bold text-white bg-zinc-800 hover:bg-zinc-700 rounded-lg transition-colors flex items-center justify-center gap-1"
                        >
                          <Edit className="w-3 h-3" />
                          Edit
                        </button>
                        <button
                          onClick={async () => {
                            if (
                              confirm(
                                "Are you sure you want to submit this project for review?"
                              )
                            ) {
                              try {
                                const finalToken = token
                                if (!finalToken) return

                                await updateShowcaseProject(
                                  finalToken,
                                  project._id,
                                  { status: "pending" as const }
                                )
                                alert("Project submitted for review!")
                                loadProjects()
                              } catch {
                                alert("Failed to submit for review")
                              }
                            }
                          }}
                          className="flex-1 py-2 text-xs font-bold text-black bg-white hover:bg-zinc-200 rounded-lg transition-colors"
                        >
                          Submit
                        </button>
                      </div>
                    )}
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
