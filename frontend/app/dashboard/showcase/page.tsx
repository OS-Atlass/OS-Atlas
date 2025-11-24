"use client"

import { useState, useEffect } from "react"
import { useAuth } from "@/contexts/AuthContext"
import { Award, ExternalLink, Plus, Github, FileText, Edit } from "lucide-react"
import {
  fetchShowcaseProjects,
  submitShowcaseProject,
  updateShowcaseProject,
  ShowcaseProject,
} from "@/lib/api"
import Link from "next/link"
import { useRouter } from "next/navigation"

const SHOWCASE_REDIRECT = "/dashboard/showcase"

// Type for window object extension
declare global {
  interface Window {
    editingProjectId?: string | null
    isEditOnly?: boolean
  }
}

// Helper function to safely extract submittedBy ID without using any
function getSubmittedById(submittedBy: unknown): string | null {
  if (!submittedBy) {
    return null
  }
  
  // If it's already a string, return it
  if (typeof submittedBy === "string") {
    return submittedBy
  }
  
  // If it's an object, try to extract _id or id
  if (typeof submittedBy === "object" && submittedBy !== null) {
    const obj = submittedBy as Record<string, unknown>
    if (typeof obj._id === "string") {
      return obj._id
    }
    if (typeof obj.id === "string") {
      return obj.id
    }
    // Handle ObjectId-like objects with toString method
    if (typeof obj.toString === "function") {
      return String(obj.toString())
    }
  }
  
  return null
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
    loadProjects()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const loadProjects = async () => {
    try {
      setLoading(true)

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

      console.log(`[Showcase] Fetched ${data.projects.length} projects, user:`, user?._id, user?.username)
      
      // CRITICAL SECURITY: Apply strict filtering on frontend
      // For authenticated users: ONLY show their own projects (all statuses)
      // For unauthenticated users: Only show approved projects (shouldn't happen in dashboard)
      const filteredProjects = data.projects.filter((project) => {
        // If user is authenticated, ONLY show projects that belong to them (all statuses)
        if (isAuthenticated && user) {
          if (!project.submittedBy) {
            console.log(`[Showcase] Filtering out project ${project._id} - no submittedBy`);
            return false;
          }
          
          // Extract submittedBy ID
          const submittedById = getSubmittedById(project.submittedBy);
          
          if (!submittedById) {
            console.log(`[Showcase] Filtering out project ${project._id} - cannot determine submitter`);
            return false;
          }
          
          const userMatches = String(submittedById) === String(user._id);
          
          if (!userMatches) {
            console.warn(`[Showcase] SECURITY: Filtering out project ${project._id} (status: ${project.status}) - submittedBy ${submittedById} doesn't match user ${user._id}`);
            return false;
          }
          
          console.log(`[Showcase] Allowing project ${project._id} (status: ${project.status}) - belongs to current user`);
          return true;
        }
        
        // Unauthenticated: only show approved (shouldn't happen in dashboard, but safety check)
        if (project.status === "approved") {
          return true;
        }
        
        return false;
      });
      
      console.log(`[Showcase] After filtering: ${filteredProjects.length} projects visible to user`);
      setProjects(filteredProjects)
    } catch (err) {
      console.error("Failed to load projects:", err)
    } finally {
      setLoading(false)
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

  return (
    <div className="max-w-6xl mx-auto px-4 py-8">
      <div className="mb-8 flex items-center justify-between">
        <div>
          <h1 className="text-4xl font-bold mb-3 flex items-center gap-3">
            <Award className="w-10 h-10 text-[#B899D6]" />
            <span className="bg-gradient-to-r from-white via-[#B899D6] to-white bg-clip-text text-transparent">
              Proposal Showcase
            </span>
          </h1>
          <p className="text-lg text-white/70">
            Explore successful projects from past participants and get inspired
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
            className="px-4 py-2 bg-[#8A6FA0]/30 hover:bg-[#8A6FA0]/40 text-white rounded-lg transition-all border border-[#8A6FA0]/50 shadow-lg hover:shadow-xl flex items-center gap-2 font-medium"
          >
            <Plus className="w-4 h-4" />
            Submit Project
          </button>
        ) : (
          <Link
            href={`/login?redirect=${SHOWCASE_REDIRECT}`}
            className="px-4 py-2 bg-[#8A6FA0]/30 hover:bg-[#8A6FA0]/40 text-white rounded-lg transition-all border border-[#8A6FA0]/50 shadow-lg hover:shadow-xl flex items-center gap-2 font-medium"
          >
            <Plus className="w-4 h-4" />
            Log In to Submit
          </Link>
        )}
      </div>

      {showForm && isAuthenticated && user && (
        <div className="mb-6 p-6 bg-[#271E37]/40 backdrop-blur-md border border-[#8A6FA0]/30 rounded-xl">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-semibold">Submit Your Project</h2>
            <button
              onClick={() => {
                clearEditingState()
                setShowForm(false)
              }}
              className="text-muted-foreground hover:text-foreground"
            >
              <span className="text-2xl">×</span>
            </button>
          </div>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium mb-2">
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
                  className="w-full px-3 py-2 border border-border rounded-lg bg-background"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">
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
                  className="w-full px-3 py-2 border border-border rounded-lg bg-background"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">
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
                  className="w-full px-3 py-2 border border-border rounded-lg bg-background"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">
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
                  className="w-full px-3 py-2 border border-border rounded-lg bg-background"
                >
                  <option value="GSoC">GSoC</option>
                  <option value="LFX">LFX</option>
                  <option value="SoB">SoB</option>
                  <option value="ESoC">ESoC</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">Year *</label>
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
                  className="w-full px-3 py-2 border border-border rounded-lg bg-background"
                  required
                  min="2020"
                  max={new Date().getFullYear() + 1}
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">Email</label>
                <input
                  type="email"
                  value={formData.studentEmail}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      studentEmail: e.target.value,
                    })
                  }
                  className="w-full px-3 py-2 border border-border rounded-lg bg-background"
                />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium mb-2">
                Description *
              </label>
              <textarea
                value={formData.description}
                onChange={(e) =>
                  setFormData({ ...formData, description: e.target.value })
                }
                rows={4}
                className="w-full px-3 py-2 border border-border rounded-lg bg-background"
                required
              />
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium mb-2">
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
                  className="w-full px-3 py-2 border border-border rounded-lg bg-background"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">
                  Project URL
                </label>
                <input
                  type="url"
                  value={formData.projectUrl}
                  onChange={(e) =>
                    setFormData({ ...formData, projectUrl: e.target.value })
                  }
                  placeholder="https://..."
                  className="w-full px-3 py-2 border border-border rounded-lg bg-background"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">
                  Code URL (GitHub)
                </label>
                <input
                  type="url"
                  value={formData.codeUrl}
                  onChange={(e) =>
                    setFormData({ ...formData, codeUrl: e.target.value })
                  }
                  placeholder="https://github.com/..."
                  className="w-full px-3 py-2 border border-border rounded-lg bg-background"
                />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium mb-2">
                Tags (comma-separated)
              </label>
              <input
                type="text"
                value={formData.tags}
                onChange={(e) =>
                  setFormData({ ...formData, tags: e.target.value })
                }
                placeholder="Python, Machine Learning, Web Development"
                className="w-full px-3 py-2 border border-border rounded-lg bg-background"
              />
            </div>
            <div className="flex gap-2">
              <button
                type="submit"
                className="px-4 py-2 bg-primary text-primary-foreground rounded-lg hover:opacity-90"
              >
                Submit
              </button>
              <button
                type="button"
                onClick={() => {
                  clearEditingState()
                  setShowForm(false)
                }}
                className="px-4 py-2 border border-border rounded-lg hover:bg-muted"
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      {loading ? (
        <div className="text-center py-12">
          <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
        </div>
      ) : projects.length === 0 ? (
        <div className="text-center py-12 bg-[#271E37]/40 backdrop-blur-md border border-[#8A6FA0]/30 rounded-xl">
          <Award className="w-12 h-12 mx-auto mb-4 text-white/50" />
          <p className="text-white/70">No showcase projects yet</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {projects
            .filter((project) => {
              // SECURITY: Strict filtering to ensure privacy
              // Only approved projects are visible to everyone
              if (project.status === "approved") {
                return true;
              }
              
              // For ALL non-approved statuses (pending, draft, changes_requested, rejected),
              // ONLY show to the submitting user - NO ONE ELSE should see them
              if (!isAuthenticated || !user) {
                // Not logged in - can't see any non-approved projects
                return false;
              }
              
              if (!project.submittedBy) {
                // No submitter info - don't show non-approved projects
                return false;
              }
              
              // Extract submittedBy ID - handle both populated object and string/ObjectId
              const submittedById = getSubmittedById(project.submittedBy);
              
              if (!submittedById) {
                // Can't determine submitter - don't show
                return false;
              }
              
              // CRITICAL: Only show if this project belongs to the current user
              const userMatches = String(submittedById) === String(user._id);
              
              if (!userMatches) {
                // This is another student's non-approved project - HIDE IT
                return false;
              }
              
              // This is the user's own project - show it
              return true;
            })
            .map((project) => (
            <div
              key={project._id}
              className="p-6 bg-[#271E37]/40 backdrop-blur-md border border-[#8A6FA0]/30 rounded-xl hover:shadow-lg hover:border-[#8A6FA0]/50 transition-all"
            >
              <div className="flex items-start justify-between mb-3">
                <div className="flex items-center gap-2">
                  <span className="px-2 py-1 text-xs font-semibold rounded-full bg-primary/10 text-primary">
                    {project.program} {project.year}
                  </span>
                  {project.status === "pending" && (
                    <span className="px-2 py-1 text-xs font-semibold rounded-full bg-yellow-100 dark:bg-yellow-900/30 text-yellow-800 dark:text-yellow-200 border border-yellow-200 dark:border-yellow-700">
                      Pending Review
                    </span>
                  )}
                  {project.status === "draft" && (
                    <span className="px-2 py-1 text-xs font-semibold rounded-full bg-gray-100 dark:bg-gray-800 text-gray-800 dark:text-gray-300 border border-gray-200 dark:border-gray-700">
                      Draft
                    </span>
                  )}
                  {project.status === "changes_requested" && (
                    <span className="px-2 py-1 text-xs font-semibold rounded-full bg-orange-100 dark:bg-orange-900/30 text-orange-800 dark:text-orange-200 border border-orange-200 dark:border-orange-700">
                      Changes Requested
                    </span>
                  )}
                  {project.status === "approved" && (
                    <span className="px-2 py-1 text-xs font-semibold rounded-full bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-200 border border-green-200 dark:border-green-700">
                      Approved
                    </span>
                  )}
                  {project.status === "rejected" && (
                    <span className="px-2 py-1 text-xs font-semibold rounded-full bg-red-100 dark:bg-red-900/30 text-red-800 dark:text-red-200 border border-red-200 dark:border-red-700">
                      Rejected
                    </span>
                  )}
                </div>
              </div>
              <h3 className="font-semibold text-lg text-white mb-2">
                {project.projectName}
              </h3>
              <p className="text-sm text-white/70 mb-2">
                By {project.studentName}
              </p>
              <p className="text-sm text-white/70 mb-3">
                {project.organizationName}
              </p>
              <p className="text-sm text-white mb-4 line-clamp-3">
                {project.description}
              </p>
              <div className="flex flex-wrap gap-2 mb-4">
                {project.tags?.map((tag, idx) => (
                  <span
                    key={idx}
                    className="px-2 py-1 text-xs bg-muted rounded"
                  >
                    {tag}
                  </span>
                ))}
              </div>
              <div className="flex gap-2">
                {project.proposalUrl && (
                  <a
                    href={project.proposalUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-1 text-sm text-primary hover:underline"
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
                    className="flex items-center gap-1 text-sm text-primary hover:underline"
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
                    className="flex items-center gap-1 text-sm text-primary hover:underline"
                  >
                    <ExternalLink className="w-4 h-4" />
                    Project
                  </a>
                )}
              </div>

              {project.status === "changes_requested" && (
                <div className="mt-4 p-3 bg-yellow-500/10 border border-yellow-500/20 rounded-lg">
                  <p className="text-xs font-semibold text-yellow-400 mb-1">
                    Review Feedback:
                  </p>
                  <p className="text-sm text-white/80 mb-3">
                    {project.reviewNotes || "No feedback provided"}
                  </p>
                  <div className="flex gap-2">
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
                      className="flex-1 py-2 bg-white/5 hover:bg-white/10 text-white rounded-lg transition-colors text-sm font-medium flex items-center justify-center gap-2 border border-white/10"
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
                      className="flex-1 py-2 bg-yellow-500/20 hover:bg-yellow-500/30 text-yellow-400 rounded-lg transition-colors text-sm font-medium flex items-center justify-center gap-2 border border-yellow-500/30"
                    >
                      Request Review
                    </button>
                  </div>
                </div>
              )}

              {project.status === "draft" && (
                <div className="mt-4 flex gap-2">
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
                      window.isEditOnly = false // Draft edits should auto-submit for review
                      setShowForm(true)
                    }}
                    className="flex-1 py-2 bg-white/5 hover:bg-white/10 text-white rounded-lg transition-colors text-sm font-medium flex items-center justify-center gap-2 border border-white/10"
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

                          await updateShowcaseProject(finalToken, project._id, {
                            status: "pending" as const,
                          })
                          alert("Project submitted for review!")
                          loadProjects()
                        } catch {
                          alert("Failed to submit for review")
                        }
                      }
                    }}
                    className="flex-1 py-2 bg-[#b026ff]/20 hover:bg-[#b026ff]/30 text-[#b026ff] rounded-lg transition-colors text-sm font-medium flex items-center justify-center gap-2 border border-[#b026ff]/30"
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
  )
}
