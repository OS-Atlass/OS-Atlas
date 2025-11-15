"use client"

import { useState, useEffect } from "react"
import { useAuth } from "@/contexts/AuthContext"
import { Award, ExternalLink, Plus, Github, FileText, Home, ArrowLeft } from "lucide-react"
import Header from "@/components/Header"
import NavigationSidebar from "@/components/NavigationSidebar"
import {
  fetchShowcaseProjects,
  submitShowcaseProject,
  ShowcaseProject,
} from "@/lib/api"
import Link from "next/link"
import { useRouter } from "next/navigation"

export default function ShowcasePage() {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const { user, token, isAuthenticated } = useAuth()
  const router = useRouter()
  const [projects, setProjects] = useState<ShowcaseProject[]>([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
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

      setProjects(data.projects)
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
        router.push("/login?redirect=/showcase")
      }
      return
    }

    try {
      // Refresh token if needed by verifying it first
      const { verifyToken, getToken } = await import("@/lib/supabaseAuth")
      const authResponse = await verifyToken()

      if (!authResponse || !authResponse.valid) {
        alert("Your session has expired. Please log in again.")
        router.push("/login?redirect=/showcase")
        return
      }

      // Get the latest token (might have been refreshed)
      const finalToken = getToken() || token
      if (!finalToken) {
        alert("No authentication token found. Please log in again.")
        router.push("/login?redirect=/showcase")
        return
      }

      console.log("Submitting project with token length:", finalToken.length)
      const response = await submitShowcaseProject(finalToken, {
        ...formData,
        tags: formData.tags
          .split(",")
          .map((t) => t.trim())
          .filter(Boolean),
      })
      alert(
        response.message ||
          "Project submitted successfully! It will be reviewed by moderators."
      )
      setShowForm(false)
      // Reload projects to show the newly submitted one (if user is viewing their own)
      await loadProjects()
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
      await loadProjects()
    } catch (err) {
      alert(err instanceof Error ? err.message : "Failed to submit project")
    }
  }

  return (
    <div className="relative min-h-screen">
      {/* Background matching landing page */}
      <div className="fixed inset-0 bg-gradient-to-b from-[#0F0B18] via-[#1A1528] to-[#271E37] -z-10" />
      
      {/* Flowing Organic Shapes - Purple */}
      <div className="fixed top-0 left-0 w-full h-1/2 bg-gradient-to-br from-[#533F67]/20 via-[#8A6FA0]/15 to-transparent rounded-b-[50%] blur-3xl -z-10" />
      <div className="fixed bottom-0 right-0 w-full h-1/2 bg-gradient-to-tl from-[#8A6FA0]/20 via-[#533F67]/15 to-transparent rounded-t-[50%] blur-3xl -z-10" />
      
      {/* Radial Gradients for Depth */}
      <div className="fixed inset-0 bg-[radial-gradient(ellipse_at_20%_30%,rgba(138,111,160,0.15),transparent_60%)] -z-10" />
      <div className="fixed inset-0 bg-[radial-gradient(ellipse_at_80%_70%,rgba(83,63,103,0.15),transparent_60%)] -z-10" />

      <div className="relative z-0">
        <Header />
        <NavigationSidebar onCollapseChange={setSidebarCollapsed} />

        {/* Breadcrumb Navigation */}
        <div className={`bg-[#271E37]/40 backdrop-blur-sm border-b border-[#8A6FA0]/30 py-3 px-4 pt-20 transition-all duration-300 ${sidebarCollapsed ? "lg:ml-16" : "lg:ml-56"}`}>
          <div className="max-w-7xl mx-auto">
            <nav className="flex items-center gap-2 text-sm">
              <Link
                href="/"
                className="flex items-center gap-1 text-white/70 hover:text-white transition-colors"
              >
                <Home className="w-4 h-4" />
                <span>Home</span>
              </Link>
              <span className="text-white/50">/</span>
              <Link
                href="/organizations"
                className="text-white/70 hover:text-white transition-colors"
              >
                Organizations
              </Link>
              <span className="text-white/50">/</span>
              <span className="text-white font-medium">
                Proposal Showcase
              </span>
            </nav>
          </div>
        </div>

        {/* Main Content */}
        <div className={`max-w-6xl mx-auto px-4 py-8 transition-all duration-300 ${sidebarCollapsed ? "lg:ml-16" : "lg:ml-56"}`}>
          <div className="mb-8 flex items-center justify-between">
            <div>
              <h1 className="text-4xl font-bold mb-3 flex items-center gap-3">
                <Award className="w-10 h-10 text-[#B899D6]" />
                <span className="bg-gradient-to-r from-white via-[#B899D6] to-white bg-clip-text text-transparent">
                  Proposal Showcase
                </span>
              </h1>
              <p className="text-lg text-white/70">
                Explore successful projects from past participants and get
                inspired
              </p>
            </div>
            {isAuthenticated && user ? (
              <button
                onClick={() => setShowForm(!showForm)}
                className="px-4 py-2 bg-[#8A6FA0]/30 hover:bg-[#8A6FA0]/40 text-white rounded-lg transition-all border border-[#8A6FA0]/50 shadow-lg hover:shadow-xl flex items-center gap-2 font-medium"
              >
                <Plus className="w-4 h-4" />
                Submit Project
              </button>
            ) : (
              <Link
                href="/login?redirect=/showcase"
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
                  onClick={() => setShowForm(false)}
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
                    <label className="block text-sm font-medium mb-2">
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
                      className="w-full px-3 py-2 border border-border rounded-lg bg-background"
                      required
                      min="2020"
                      max={new Date().getFullYear() + 1}
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-2">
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
                    onClick={() => setShowForm(false)}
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
              {projects.map((project) => (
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
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
