"use client"

import { useState, useEffect } from "react"
import { useAuth } from "@/contexts/AuthContext"
import { Bell, X, Plus, Mail, Home } from "lucide-react"
import Header from "@/components/Header"
import NavigationSidebar from "@/components/NavigationSidebar"
import {
  fetchEmailAlerts,
  createEmailAlert,
  deleteEmailAlert,
  EmailAlert,
} from "@/lib/api"
import Link from "next/link"

export default function EmailAlertsPage() {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const { user, token } = useAuth()
  const [alerts, setAlerts] = useState<EmailAlert[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [showForm, setShowForm] = useState(false)
  const [formData, setFormData] = useState({
    alertType: "program_announcement" as
      | "program_announcement"
      | "new_mentorship"
      | "application_reminder",
    program: "" as "" | "GSoC" | "LFX" | "SoB" | "ESoC",
    technology: "",
    year: new Date().getFullYear() + 1,
    reminderDaysBefore: 7,
  })

  useEffect(() => {
    if (user && token) {
      loadAlerts()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, token])

  const loadAlerts = async () => {
    if (!token) return
    try {
      setLoading(true)

      // Verify and refresh token if needed
      const { verifyToken, getToken } = await import("@/lib/supabaseAuth")
      const authResponse = await verifyToken()

      if (!authResponse || !authResponse.valid) {
        setError("Your session has expired. Please log in again.")
        return
      }

      // Get the latest token (might have been refreshed)
      const finalToken = getToken() || token
      if (!finalToken) {
        setError("No authentication token found. Please log in again.")
        return
      }

      const data = await fetchEmailAlerts(finalToken)
      setAlerts(data.alerts)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load alerts")
    } finally {
      setLoading(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!token) return

    try {
      // Verify and refresh token if needed
      const { verifyToken, getToken } = await import("@/lib/supabaseAuth")
      const authResponse = await verifyToken()

      if (!authResponse || !authResponse.valid) {
        setError("Your session has expired. Please log in again.")
        return
      }

      // Get the latest token (might have been refreshed)
      const finalToken = getToken() || token
      if (!finalToken) {
        setError("No authentication token found. Please log in again.")
        return
      }

      const alertData: {
        alertType:
          | "program_announcement"
          | "new_mentorship"
          | "application_reminder"
        program?: "GSoC" | "LFX" | "SoB" | "ESoC"
        technology?: string
        year?: number
        reminderDaysBefore?: number
      } = {
        alertType: formData.alertType,
      }

      if (formData.alertType === "program_announcement") {
        if (!formData.program) {
          setError("Program is required")
          return
        }
        alertData.program = formData.program
        alertData.year = formData.year
      } else if (formData.alertType === "new_mentorship") {
        if (!formData.technology) {
          setError("Technology is required")
          return
        }
        alertData.technology = formData.technology
      } else if (formData.alertType === "application_reminder") {
        if (!formData.program) {
          setError("Program is required")
          return
        }
        alertData.program = formData.program
        alertData.reminderDaysBefore = formData.reminderDaysBefore
      }

      await createEmailAlert(finalToken, alertData)
      setShowForm(false)
      setFormData({
        alertType: "program_announcement",
        program: "",
        technology: "",
        year: new Date().getFullYear() + 1,
        reminderDaysBefore: 7,
      })
      await loadAlerts()
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create alert")
    }
  }

  const handleDelete = async (alertId: string) => {
    if (!token) return
    try {
      // Verify and refresh token if needed
      const { verifyToken, getToken } = await import("@/lib/supabaseAuth")
      const authResponse = await verifyToken()

      if (!authResponse || !authResponse.valid) {
        setError("Your session has expired. Please log in again.")
        return
      }

      // Get the latest token (might have been refreshed)
      const finalToken = getToken() || token
      if (!finalToken) {
        setError("No authentication token found. Please log in again.")
        return
      }

      await deleteEmailAlert(finalToken, alertId)
      await loadAlerts()
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete alert")
    }
  }

  if (!user) {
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
                  Email Alerts
                </span>
              </nav>
            </div>
          </div>

          {/* Main Content */}
          <div className={`max-w-4xl mx-auto px-4 py-8 transition-all duration-300 ${sidebarCollapsed ? "lg:ml-16" : "lg:ml-56"}`}>
            <div className="mb-8">
              <h1 className="text-4xl font-bold mb-3 flex items-center gap-3">
                <Bell className="w-10 h-10 text-[#B899D6]" />
                <span className="bg-gradient-to-r from-white via-[#B899D6] to-white bg-clip-text text-transparent">
                  Email Alerts
                </span>
              </h1>
              <p className="text-lg text-white/70">
                Get notified about program announcements, new mentorships, and
                application deadlines
              </p>
            </div>
            <div className="flex items-center justify-center min-h-[60vh]">
              <div className="text-center max-w-md w-full">
                <div className="text-6xl mb-6">🔒</div>
                <h2 className="text-3xl font-bold text-white mb-4">
                  Please log in to manage email alerts
                </h2>
                <p className="text-white/70 mb-8 text-base">
                  Sign in to create and manage your email notifications for program announcements, new mentorships, and application deadlines
                </p>
                <div className="flex items-center justify-center gap-4">
                  <Link
                    href="/login?redirect=/settings/alerts"
                    className="px-6 py-2.5 bg-[#8A6FA0] hover:bg-[#8A6FA0]/90 text-white rounded-lg font-medium transition-all"
                  >
                    Log In
                  </Link>
                  <Link
                    href="/signup?redirect=/settings/alerts"
                    className="px-6 py-2.5 bg-white hover:bg-white/90 text-[#533F67] rounded-lg font-medium transition-all"
                  >
                    Sign Up
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    )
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
                Email Alerts
              </span>
            </nav>
          </div>
        </div>

        {/* Main Content */}
        {loading ? (
          <div className={`flex items-center justify-center min-h-[calc(100vh-120px)] transition-all duration-300 ${sidebarCollapsed ? "lg:ml-16" : "lg:ml-56"}`}>
            <div className="text-center">
              <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
              <p className="mt-4 text-white/70">Loading your alerts...</p>
            </div>
          </div>
        ) : alerts.length === 0 && !showForm ? (
          <div className={`flex items-center justify-center min-h-[calc(100vh-120px)] transition-all duration-300 ${sidebarCollapsed ? "lg:ml-16" : "lg:ml-56"}`}>
            <div className="text-center max-w-md w-full bg-[#271E37]/40 backdrop-blur-md border border-[#8A6FA0]/30 rounded-xl p-8">
              <Mail className="w-12 h-12 mx-auto mb-4 text-white/50" />
              <p className="text-white/70">
                No email alerts configured
              </p>
              <p className="text-sm text-white/70 mt-2 mb-6">
                Create an alert to get notified about programs and opportunities
              </p>
              <button
                onClick={() => setShowForm(true)}
                className="px-6 py-3 bg-[#8A6FA0]/30 hover:bg-[#8A6FA0]/40 text-white rounded-lg transition-all border border-[#8A6FA0]/50 shadow-lg hover:shadow-xl flex items-center gap-2 font-medium mx-auto"
              >
                <Plus className="w-4 h-4" />
                Create New Alert
              </button>
            </div>
          </div>
        ) : (
          <div className={`max-w-4xl mx-auto px-4 py-8 transition-all duration-300 ${sidebarCollapsed ? "lg:ml-16" : "lg:ml-56"}`}>
            <>
              <div className="mb-8">
                <h1 className="text-4xl font-bold mb-3 flex items-center gap-3">
                  <Bell className="w-10 h-10 text-[#B899D6]" />
                  <span className="bg-gradient-to-r from-white via-[#B899D6] to-white bg-clip-text text-transparent">
                    Email Alerts
                  </span>
                </h1>
                <p className="text-lg text-white/70">
                  Get notified about program announcements, new mentorships, and
                  application deadlines
                </p>
              </div>

              {error && (
                <div className="mb-4 p-4 bg-red-900/20 backdrop-blur-md border border-red-500/30 rounded-xl text-red-200">
                  {error}
                </div>
              )}

              {!showForm ? (
                <button
                  onClick={() => setShowForm(true)}
                  className="mb-6 px-4 py-2 bg-[#8A6FA0]/30 hover:bg-[#8A6FA0]/40 text-white rounded-lg transition-all border border-[#8A6FA0]/50 shadow-lg hover:shadow-xl flex items-center gap-2 font-medium"
                >
                  <Plus className="w-4 h-4" />
                  Create New Alert
                </button>
              ) : (
                <div className="mb-6 p-6 bg-[#271E37]/40 backdrop-blur-md border border-[#8A6FA0]/30 rounded-xl">
                  <div className="flex items-center justify-between mb-4">
                    <h2 className="text-xl font-semibold">Create New Alert</h2>
                    <button
                      onClick={() => setShowForm(false)}
                      className="text-muted-foreground hover:text-foreground"
                    >
                      <X className="w-5 h-5" />
                    </button>
                  </div>
                  <form onSubmit={handleSubmit} className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium mb-2">
                        Alert Type
                      </label>
                      <select
                        value={formData.alertType}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            alertType: e.target.value as typeof formData.alertType,
                          })
                        }
                        className="w-full px-3 py-2 border border-border rounded-lg bg-background"
                      >
                        <option value="program_announcement">
                          Program Announcement
                        </option>
                        <option value="new_mentorship">New Mentorship</option>
                        <option value="application_reminder">
                          Application Reminder
                        </option>
                      </select>
                    </div>

                    {formData.alertType === "program_announcement" && (
                      <>
                        <div>
                          <label className="block text-sm font-medium mb-2">
                            Program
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
                            required
                          >
                            <option value="">Select program</option>
                            <option value="GSoC">GSoC</option>
                            <option value="LFX">LFX</option>
                            <option value="SoB">SoB</option>
                            <option value="ESoC">ESoC</option>
                          </select>
                        </div>
                        <div>
                          <label className="block text-sm font-medium mb-2">
                            Year
                          </label>
                          <input
                            type="number"
                            value={formData.year}
                            onChange={(e) =>
                              setFormData({
                                ...formData,
                                year: parseInt(e.target.value),
                              })
                            }
                            className="w-full px-3 py-2 border border-border rounded-lg bg-background"
                            required
                          />
                        </div>
                      </>
                    )}

                    {formData.alertType === "new_mentorship" && (
                      <div>
                        <label className="block text-sm font-medium mb-2">
                          Technology
                        </label>
                        <input
                          type="text"
                          value={formData.technology}
                          onChange={(e) =>
                            setFormData({ ...formData, technology: e.target.value })
                          }
                          placeholder="e.g., Python, Go, Rust"
                          className="w-full px-3 py-2 border border-border rounded-lg bg-background"
                          required
                        />
                      </div>
                    )}

                    {formData.alertType === "application_reminder" && (
                      <>
                        <div>
                          <label className="block text-sm font-medium mb-2">
                            Program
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
                            required
                          >
                            <option value="">Select program</option>
                            <option value="GSoC">GSoC</option>
                            <option value="LFX">LFX</option>
                            <option value="SoB">SoB</option>
                            <option value="ESoC">ESoC</option>
                          </select>
                        </div>
                        <div>
                          <label className="block text-sm font-medium mb-2">
                            Remind me (days before deadline)
                          </label>
                          <input
                            type="number"
                            value={formData.reminderDaysBefore}
                            onChange={(e) =>
                              setFormData({
                                ...formData,
                                reminderDaysBefore: parseInt(e.target.value),
                              })
                            }
                            min="1"
                            max="30"
                            className="w-full px-3 py-2 border border-border rounded-lg bg-background"
                            required
                          />
                        </div>
                      </>
                    )}

                    <div className="flex gap-2">
                      <button
                        type="submit"
                        className="px-4 py-2 bg-primary text-primary-foreground rounded-lg hover:opacity-90"
                      >
                        Create Alert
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

              {alerts.length > 0 && (
                <div className="space-y-3">
                  {alerts.map((alert) => (
                    <div
                      key={alert._id}
                      className="p-4 bg-[#271E37]/40 backdrop-blur-md border border-[#8A6FA0]/30 rounded-xl flex items-center justify-between"
                    >
                      <div>
                        <div className="font-semibold text-white">
                          {alert.alertType === "program_announcement" &&
                            `${alert.program} ${alert.year} Announcement`}
                          {alert.alertType === "new_mentorship" &&
                            `New ${alert.technology} Mentorships`}
                          {alert.alertType === "application_reminder" &&
                            `${alert.program} Application Reminder (${alert.reminderDaysBefore} days before)`}
                        </div>
                        <div className="text-sm text-white/70 mt-1">
                          {alert.email || user.email}
                        </div>
                      </div>
                      <button
                        onClick={() => handleDelete(alert._id)}
                        className="text-red-600 hover:text-red-700 dark:text-red-400 dark:hover:text-red-300"
                      >
                        <X className="w-5 h-5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </>
          </div>
        )}
      </div>
    </div>
  )
}
