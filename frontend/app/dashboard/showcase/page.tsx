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
} from "lucide-react"
import {
  fetchShowcaseProjects,
  submitShowcaseProject,
  updateShowcaseProject,
  ShowcaseProject,
} from "@/lib/api"
import {
  getCachedShowcase,
  saveShowcaseCache,
  loadShowcaseCache,
} from "@/lib/showcasePrefetch"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { SubscriptionLock } from "@/components/SubscriptionLock"

const SHOWCASE_REDIRECT = "/dashboard/showcase"

// Type for window object extension
declare global {
  interface Window {
    editingProjectId?: string | null
    isEditOnly?: boolean
  }
}

export default function ShowcasePage() {
  const { user, token, isAuthenticated } = useAuth()
  const router = useRouter()
  const [projects, setProjects] = useState<ShowcaseProject[]>([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)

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
    // Try to load from cache first for instant loading
    const cached = loadShowcaseCache()
    if (cached) {
      setProjects(cached.projects)
      setLoading(false)
      console.log("✅ Instant load from cached showcase data")

      // Still fetch fresh data in background if cache is getting old
      const cacheAge = Date.now() - cached.timestamp
      if (cacheAge > 10 * 60 * 1000) {
        // Refresh if older than 10 minutes
        loadProjects(true) // true = background refresh
      }
    } else {
      loadProjects()
    }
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

    console.log(
      "Submit attempt - token:",
      token ? "exists" : "null",
      "isAuthenticated:",
      isAuthenticated,
      "user:",
      user?.username
    )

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

      console.log("Submitting project with token length:", finalToken.length)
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
        console.log("Updating project:", editingProjectId)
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
        console.log("Submitting new project")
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
        `${process.env.NEXT_PUBLIC_API_BASE_URL || process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000"}/api/showcase/${projectId}`,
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
    <SubscriptionLock
      feature="premium"
      featureName="Proposal Showcase"
      description="Submit and explore showcase projects with a Premium subscription."
    >
      <div className="w-full">
        <div className="w-full max-w-[95%] mx-auto px-4 sm:px-6 lg:px-8 py-6 md:py-8">
          {/* Hero Section */}
          <div className="mb-8 md:mb-12">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 md:gap-6">
              <div className="flex-1">
                <h1 className="text-2xl md:text-3xl lg:text-4xl font-bold mb-3 flex items-center gap-3">
                  <Award className="w-8 h-8 md:w-10 md:h-10 text-[#B899D6]" />
                  <span className="bg-gradient-to-r from-white via-[#B899D6] to-white bg-clip-text text-transparent">
                    Proposal Showcase
                  </span>
                </h1>
                <p className="text-sm md:text-base text-white/70 max-w-2xl leading-relaxed">
                  Explore successful projects from past participants and get
                  inspired
                </p>
              </div>
              {isAuthenticated && user ? (
                <button
                  onClick={() => {
                    if (showForm) {
                      clearEditingState()
                    }
                    setShowForm(!showForm)
                  }}
                  className="px-5 py-2.5 bg-[#1A1528]/60 backdrop-blur-xl border border-white/5 hover:border-white/10 text-white rounded-xl transition-all flex items-center gap-2 font-medium hover:bg-[#1A1528]/80 shadow-lg hover:shadow-xl"
                >
                  <Plus className="w-4 h-4" />
                  Submit Project
                </button>
              ) : (
                <Link
                  href={`/login?redirect=${SHOWCASE_REDIRECT}`}
                  className="px-5 py-2.5 bg-[#1A1528]/60 backdrop-blur-xl border border-white/5 hover:border-white/10 text-white rounded-xl transition-all flex items-center gap-2 font-medium hover:bg-[#1A1528]/80 shadow-lg hover:shadow-xl"
                >
                  <Plus className="w-4 h-4" />
                  Log In to Submit
                </Link>
              )}
            </div>
          </div>

          {showForm && isAuthenticated && user && (
            <div className="mb-8 p-6 md:p-8 bg-[#1A1528]/60 backdrop-blur-xl border border-white/5 rounded-xl shadow-lg">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-xl md:text-2xl font-semibold text-white">
                  Submit Your Project
                </h2>
                <button
                  onClick={() => {
                    clearEditingState()
                    setShowForm(false)
                  }}
                  className="text-white/60 hover:text-white transition-colors p-1 hover:bg-white/10 rounded-lg"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium mb-2 text-white/90">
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
                      className="w-full px-4 py-2.5 bg-[#1A1528]/40 border border-white/5 rounded-xl text-white placeholder:text-white/50 focus:outline-none focus:ring-2 focus:ring-white/20 focus:border-white/10 transition-all"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-2 text-white/90">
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
                      className="w-full px-4 py-2.5 bg-[#1A1528]/40 border border-white/5 rounded-xl text-white placeholder:text-white/50 focus:outline-none focus:ring-2 focus:ring-white/20 focus:border-white/10 transition-all"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-2 text-white/90">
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
                      className="w-full px-4 py-2.5 bg-[#1A1528]/40 border border-white/5 rounded-xl text-white placeholder:text-white/50 focus:outline-none focus:ring-2 focus:ring-white/20 focus:border-white/10 transition-all"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-2 text-white/90">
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
                      className="w-full px-4 py-2.5 bg-[#1A1528]/40 border border-white/5 rounded-xl text-white focus:outline-none focus:ring-2 focus:ring-white/20 focus:border-white/10 transition-all"
                    >
                      <option value="GSoC">GSoC</option>
                      <option value="LFX">LFX</option>
                      <option value="SoB">SoB</option>
                      <option value="ESoC">ESoC</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-2 text-white/90">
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
                      className="w-full px-4 py-2.5 bg-[#1A1528]/40 border border-white/5 rounded-xl text-white placeholder:text-white/50 focus:outline-none focus:ring-2 focus:ring-white/20 focus:border-white/10 transition-all"
                      required
                      min="2020"
                      max={new Date().getFullYear() + 1}
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-2 text-white/90">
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
                      className="w-full px-4 py-2.5 bg-[#1A1528]/40 border border-white/5 rounded-xl text-white placeholder:text-white/50 focus:outline-none focus:ring-2 focus:ring-white/20 focus:border-white/10 transition-all"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium mb-2 text-white/90">
                    Description *
                  </label>
                  <textarea
                    value={formData.description}
                    onChange={(e) =>
                      setFormData({ ...formData, description: e.target.value })
                    }
                    rows={4}
                    className="w-full px-4 py-2.5 bg-[#1A1528]/40 border border-white/5 rounded-xl text-white placeholder:text-white/50 focus:outline-none focus:ring-2 focus:ring-white/20 focus:border-white/10 transition-all resize-none"
                    required
                  />
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-sm font-medium mb-2 text-white/90">
                      Proposal URL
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
                      className="w-full px-4 py-2.5 bg-[#1A1528]/40 border border-white/5 rounded-xl text-white placeholder:text-white/50 focus:outline-none focus:ring-2 focus:ring-white/20 focus:border-white/10 transition-all"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-2 text-white/90">
                      Project URL
                    </label>
                    <input
                      type="url"
                      value={formData.projectUrl}
                      onChange={(e) =>
                        setFormData({ ...formData, projectUrl: e.target.value })
                      }
                      placeholder="https://..."
                      className="w-full px-4 py-2.5 bg-[#1A1528]/40 border border-white/5 rounded-xl text-white placeholder:text-white/50 focus:outline-none focus:ring-2 focus:ring-white/20 focus:border-white/10 transition-all"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-2 text-white/90">
                      Code URL (GitHub)
                    </label>
                    <input
                      type="url"
                      value={formData.codeUrl}
                      onChange={(e) =>
                        setFormData({ ...formData, codeUrl: e.target.value })
                      }
                      placeholder="https://github.com/..."
                      className="w-full px-4 py-2.5 bg-[#1A1528]/40 border border-white/5 rounded-xl text-white placeholder:text-white/50 focus:outline-none focus:ring-2 focus:ring-white/20 focus:border-white/10 transition-all"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium mb-2 text-white/90">
                    Tags (comma-separated)
                  </label>
                  <input
                    type="text"
                    value={formData.tags}
                    onChange={(e) =>
                      setFormData({ ...formData, tags: e.target.value })
                    }
                    placeholder="Python, Machine Learning, Web Development"
                    className="w-full px-4 py-2.5 bg-[#1A1528]/40 border border-white/5 rounded-xl text-white placeholder:text-white/50 focus:outline-none focus:ring-2 focus:ring-white/20 focus:border-white/10 transition-all"
                  />
                </div>
                <div className="flex gap-3">
                  <button
                    type="submit"
                    className="px-6 py-2.5 bg-[#1A1528]/60 backdrop-blur-xl border border-white/5 hover:border-white/10 text-white rounded-xl transition-all font-medium hover:bg-[#1A1528]/80 shadow-lg hover:shadow-xl"
                  >
                    Submit
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      clearEditingState()
                      setShowForm(false)
                    }}
                    className="px-6 py-2.5 bg-[#1A1528]/40 backdrop-blur-xl border border-white/5 hover:border-white/10 text-white/90 rounded-xl transition-all font-medium hover:bg-[#1A1528]/60"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            </div>
          )}

          {loading ? (
            <div className="flex flex-col items-center justify-center py-20 md:py-32">
              <div className="w-12 h-12 border-2 border-white/20 border-t-[#8b5cf6] rounded-full animate-spin mb-4 shadow-lg shadow-[#8b5cf6]/20" />
              <p className="text-white/60 text-sm md:text-base font-medium">
                Loading projects...
              </p>
            </div>
          ) : projects.length === 0 ? (
            <div className="text-center py-20 md:py-32 bg-[#1A1528]/60 backdrop-blur-xl border border-white/5 rounded-xl">
              <Award className="w-12 h-12 mx-auto mb-4 text-white/50" />
              <p className="text-white/70 text-sm md:text-base">
                No showcase projects yet
              </p>
              {isAuthenticated && user && (
                <button
                  onClick={() => setShowForm(true)}
                  className="mt-4 px-4 py-2 bg-[#1A1528]/60 backdrop-blur-xl border border-white/5 hover:border-white/10 text-white rounded-xl transition-all flex items-center gap-2 font-medium hover:bg-[#1A1528]/80 mx-auto"
                >
                  <Plus className="w-4 h-4" />
                  Submit Your First Project
                </button>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {projects.map((project) => (
                <div
                  key={project._id}
                  className="relative p-6 bg-[#1A1528]/60 backdrop-blur-xl border border-white/5 rounded-2xl hover:border-white/10 transition-all duration-300 group overflow-hidden shadow-lg hover:shadow-xl hover:shadow-white/5"
                >
                  {/* Glassmorphic gradient overlay */}
                  <div className="absolute inset-0 bg-gradient-to-br from-white/5 via-transparent to-white/5 opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none rounded-2xl"></div>

                  {/* Delete Button - Only show for draft and changes_requested */}
                  {(project.status === "draft" ||
                    project.status === "changes_requested") && (
                    <button
                      onClick={() => handleDelete(project._id)}
                      className="absolute top-4 right-4 z-20 p-2 bg-red-500/20 hover:bg-red-500/30 text-red-400 hover:text-red-300 rounded-lg border border-red-500/30 hover:border-red-500/50 transition-all backdrop-blur-sm"
                      title="Delete project"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}

                  {/* Content */}
                  <div className="relative z-10">
                    <div className="flex items-start justify-between mb-4 pr-10">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="px-3 py-1.5 text-xs font-semibold rounded-xl bg-gradient-to-r from-white/10 to-white/5 text-white/90 border border-white/20 backdrop-blur-sm">
                          {project.program} {project.year}
                        </span>
                        {project.status === "pending" && (
                          <span className="px-3 py-1.5 text-xs font-semibold rounded-xl bg-gradient-to-r from-yellow-500/20 to-yellow-500/10 text-yellow-300 border border-yellow-500/30 backdrop-blur-sm">
                            Pending Review
                          </span>
                        )}
                        {project.status === "draft" && (
                          <span className="px-3 py-1.5 text-xs font-semibold rounded-xl bg-gradient-to-r from-white/10 to-white/5 text-white/60 border border-white/20 backdrop-blur-sm">
                            Draft
                          </span>
                        )}
                        {project.status === "changes_requested" && (
                          <span className="px-3 py-1.5 text-xs font-semibold rounded-xl bg-gradient-to-r from-orange-500/20 to-orange-500/10 text-orange-300 border border-orange-500/30 backdrop-blur-sm">
                            Changes Requested
                          </span>
                        )}
                        {project.status === "approved" && (
                          <span className="px-3 py-1.5 text-xs font-semibold rounded-xl bg-gradient-to-r from-green-500/20 to-green-500/10 text-green-300 border border-green-500/30 backdrop-blur-sm">
                            Approved
                          </span>
                        )}
                        {project.status === "rejected" && (
                          <span className="px-3 py-1.5 text-xs font-semibold rounded-xl bg-gradient-to-r from-red-500/20 to-red-500/10 text-red-300 border border-red-500/30 backdrop-blur-sm">
                            Rejected
                          </span>
                        )}
                      </div>
                    </div>
                    <h3 className="font-bold text-lg md:text-xl text-white mb-3 group-hover:text-white transition-colors leading-tight">
                      {project.projectName}
                    </h3>
                    <div className="mb-4 space-y-1">
                      <p className="text-sm text-white/80 font-medium">
                        By {project.studentName}
                      </p>
                      <p className="text-sm text-white/60">
                        {project.organizationName}
                      </p>
                    </div>
                    <p className="text-sm text-white/80 mb-5 line-clamp-3 leading-relaxed">
                      {project.description}
                    </p>
                    <div className="flex flex-wrap gap-2 mb-5">
                      {project.tags?.map((tag, idx) => (
                        <span
                          key={idx}
                          className="px-3 py-1.5 text-xs bg-gradient-to-r from-white/10 to-white/5 text-white/80 rounded-xl border border-white/10 backdrop-blur-sm font-medium"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {project.proposalUrl && (
                        <a
                          href={project.proposalUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-2 px-4 py-2 text-xs bg-gradient-to-r from-white/10 to-white/5 hover:from-white/20 hover:to-white/10 text-white/90 hover:text-white rounded-xl border border-white/20 hover:border-white/30 transition-all backdrop-blur-sm font-medium"
                        >
                          <FileText className="w-4 h-4" />
                          Proposal
                        </a>
                      )}
                      {project.codeUrl && (
                        <a
                          href={project.codeUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-2 px-4 py-2 text-xs bg-gradient-to-r from-white/10 to-white/5 hover:from-white/20 hover:to-white/10 text-white/90 hover:text-white rounded-xl border border-white/20 hover:border-white/30 transition-all backdrop-blur-sm font-medium"
                        >
                          <Github className="w-4 h-4" />
                          Code
                        </a>
                      )}
                      {project.projectUrl && (
                        <a
                          href={project.projectUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-2 px-4 py-2 text-xs bg-gradient-to-r from-white/10 to-white/5 hover:from-white/20 hover:to-white/10 text-white/90 hover:text-white rounded-xl border border-white/20 hover:border-white/30 transition-all backdrop-blur-sm font-medium"
                        >
                          <ExternalLink className="w-4 h-4" />
                          Project
                        </a>
                      )}
                    </div>
                  </div>

                  {project.status === "changes_requested" && (
                    <div className="relative z-10 mt-6 pt-5 border-t border-white/10">
                      <p className="text-xs font-semibold text-yellow-300 mb-2">
                        Review Feedback:
                      </p>
                      <p className="text-sm text-white/80 mb-4 leading-relaxed">
                        {project.reviewNotes || "No feedback provided"}
                      </p>
                      <div className="flex gap-2.5">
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
                            window.isEditOnly = true // Flag to not auto-submit
                            setShowForm(true)
                          }}
                          className="flex-1 py-2.5 bg-gradient-to-r from-white/10 to-white/5 hover:from-white/20 hover:to-white/10 text-white rounded-lg transition-all text-sm font-medium flex items-center justify-center gap-2 border border-white/20 hover:border-white/30 backdrop-blur-sm"
                        >
                          <Edit className="w-4 h-4" />
                          Edit
                        </button>
                        <button
                          onClick={async () => {
                            if (
                              confirm(
                                "Are you sure you want to request review for this project?"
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
                          className="flex-1 py-2.5 bg-gradient-to-r from-yellow-500/30 to-yellow-500/20 hover:from-yellow-500/40 hover:to-yellow-500/30 text-yellow-200 rounded-lg transition-all text-sm font-medium flex items-center justify-center gap-2 border border-yellow-500/40 backdrop-blur-sm"
                        >
                          Request Review
                        </button>
                      </div>
                    </div>
                  )}

                  {project.status === "draft" && (
                    <div className="relative z-10 mt-6 pt-5 border-t border-white/10 flex gap-2.5">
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
                          window.isEditOnly = true // Edit only, don't auto-submit for review
                          setShowForm(true)
                        }}
                        className="flex-1 py-2.5 bg-gradient-to-r from-white/10 to-white/5 hover:from-white/20 hover:to-white/10 text-white rounded-lg transition-all text-sm font-medium flex items-center justify-center gap-2 border border-white/20 hover:border-white/30 backdrop-blur-sm"
                      >
                        <Edit className="w-4 h-4" />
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
                              // Get token logic here (duplicated for now, should be refactored)
                              const finalToken = token
                              if (!finalToken) return

                              await updateShowcaseProject(
                                finalToken,
                                project._id,
                                {
                                  status: "pending" as const,
                                }
                              )
                              alert("Project submitted for review!")
                              loadProjects()
                            } catch {
                              alert("Failed to submit for review")
                            }
                          }
                        }}
                        className="flex-1 py-2.5 bg-gradient-to-r from-white/10 to-white/5 hover:from-white/20 hover:to-white/10 text-white rounded-lg transition-all text-sm font-medium flex items-center justify-center gap-2 border border-white/20 hover:border-white/30 backdrop-blur-sm"
                      >
                        Request Review
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </SubscriptionLock>
  )
}
