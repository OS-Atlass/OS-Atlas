"use client"

import { useState, useEffect } from "react"
import { useAuth } from "@/contexts/AuthContext"
import { Bell, X, Plus, Mail } from "lucide-react"
import {
  fetchEmailAlerts,
  createEmailAlert,
  deleteEmailAlert,
  EmailAlert,
} from "@/lib/api"
import {
  getCachedAlerts,
  saveAlertsCache,
  removeAlertFromCache,
  addAlertToCache,
  loadAlertsCache,
} from "@/lib/alertsPrefetch"

export default function EmailAlertsPage() {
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
    // Load cache immediately on mount for instant display
    const cachedAlerts = getCachedAlerts()
    if (cachedAlerts) {
      console.log("🔔 Loading email alerts from cache on mount")
      setAlerts(cachedAlerts)
      setLoading(false)
    }

    if (user && token) {
      loadAlerts()
    } else if (!user && !token) {
      setLoading(false)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, token])

  const loadAlerts = async () => {
    if (!token) return

    try {
      // Check if we already have cached data loaded
      const cachedAlerts = getCachedAlerts()
      if (cachedAlerts && alerts.length > 0) {
        // We already have cache loaded, just check if we need background refresh
        const cacheAge = Date.now() - (loadAlertsCache()?.timestamp || 0)
        if (cacheAge > 5 * 60 * 1000) {
          // 5 minutes
          console.log("🔄 Background refreshing email alerts")
          fetchEmailAlerts(token)
            .then((data) => {
              saveAlertsCache(data.alerts)
              setAlerts(data.alerts)
            })
            .catch((err) =>
              console.warn("Background alerts refresh failed:", err)
            )
        }
        return
      }

      // If we have cache but no alerts loaded yet, load from cache
      if (cachedAlerts) {
        console.log("🔔 Loading email alerts from cache")
        setAlerts(cachedAlerts)
        setLoading(false)
        return
      }

      // If no cache, show loading and fetch data
      setLoading(true)
      const data = await fetchEmailAlerts(token)

      // Save to cache
      saveAlertsCache(data.alerts)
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

      const response = await createEmailAlert(token, alertData)

      // Add new alert to cache
      addAlertToCache(response.alert)

      // Update local state
      setAlerts((prev) => [...prev, response.alert])

      setShowForm(false)
      setFormData({
        alertType: "program_announcement",
        program: "",
        technology: "",
        year: new Date().getFullYear() + 1,
        reminderDaysBefore: 7,
      })
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create alert")
    }
  }

  const handleDelete = async (alertId: string) => {
    if (!token) return
    try {
      await deleteEmailAlert(token, alertId)

      // Remove alert from cache
      removeAlertFromCache(alertId)

      // Update local state
      setAlerts((prev) => prev.filter((alert) => alert._id !== alertId))
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete alert")
    }
  }

  if (loading) {
    return (
      <div className="relative min-h-screen bg-black overflow-hidden font-sans selection:bg-cyan-500/30 flex items-center justify-center">
        {/* Background Elements */}
        <div className="absolute inset-0 z-0 pointer-events-none">
          <div className="absolute inset-0 bg-[linear-gradient(to_right,#80808012_1px,transparent_1px),linear-gradient(to_bottom,#80808012_1px,transparent_1px)] bg-[size:40px_40px]" />
          <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-cyan-500/10 rounded-full blur-[100px] pointer-events-none opacity-50" />
          <div className="absolute bottom-0 left-0 w-[500px] h-[500px] bg-purple-500/5 rounded-full blur-[100px] pointer-events-none opacity-30" />
        </div>

        <div className="relative z-10 text-center space-y-4">
          <div className="inline-flex relative">
            <div className="w-12 h-12 border-2 border-white/10 rounded-full"></div>
            <div className="absolute top-0 left-0 w-12 h-12 border-2 border-cyan-500/50 border-t-transparent rounded-full animate-spin"></div>
          </div>
          <p className="text-zinc-500 font-medium">Loading alerts...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="relative min-h-screen bg-black overflow-hidden font-sans selection:bg-cyan-500/30">
      {/* Background Elements */}
      <div className="absolute inset-0 z-0 pointer-events-none">
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#80808012_1px,transparent_1px),linear-gradient(to_bottom,#80808012_1px,transparent_1px)] bg-[size:40px_40px]" />
        <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-cyan-500/10 rounded-full blur-[100px] pointer-events-none opacity-50" />
        <div className="absolute bottom-0 left-0 w-[500px] h-[500px] bg-purple-500/5 rounded-full blur-[100px] pointer-events-none opacity-30" />
      </div>

      <div className="w-full px-6 sm:px-8 lg:px-12 py-12 relative z-10 space-y-8">
        <div className="w-full p-2 pl-3 bg-zinc-900/40 backdrop-blur-xl border border-white/10 rounded-full flex items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-10 h-10 shrink-0 rounded-full bg-cyan-500/10 flex items-center justify-center border border-cyan-500/20">
              <Bell className="w-5 h-5 text-cyan-400" />
            </div>
            <div className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-2">
              <span className="text-white font-bold whitespace-nowrap hidden sm:inline">
                Email Alerts
              </span>
              <span className="text-zinc-500 hidden sm:inline">•</span>
              <p className="text-zinc-400 text-sm font-medium truncate max-w-[200px] sm:max-w-md lg:max-w-none">
                Get notified about program announcements, mentorships, and
                deadlines.
              </p>
            </div>
          </div>

          <button
            onClick={() => setShowForm(!showForm)}
            className="shrink-0 px-5 py-2.5 bg-white text-black font-bold rounded-full transition-all hover:bg-zinc-200 active:scale-95 flex items-center gap-2 text-sm"
          >
            <Plus className="w-4 h-4" />
            New Alert
          </button>
        </div>

        {error && (
          <div className="bg-red-500/10 border border-red-500/20 rounded-2xl p-4 flex items-center justify-between">
            <p className="text-red-400 font-medium">{error}</p>
            <button
              onClick={() => setError(null)}
              className="text-red-400/60 hover:text-red-400 transition-colors p-1"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Create Alert Form */}
        {showForm && (
          <div className="rounded-3xl border border-white/10 bg-zinc-900/40 backdrop-blur-xl p-6 md:p-8 space-y-6 relative overflow-hidden animate-in fade-in slide-in-from-top-4 duration-300">
            <div className="absolute inset-0 bg-gradient-to-br from-cyan-500/5 via-transparent to-purple-500/5 pointer-events-none" />

            <div className="flex items-center justify-between relative z-10">
              <h2 className="text-2xl font-bold text-white">
                Create New Alert
              </h2>
              <button
                onClick={() => setShowForm(false)}
                className="text-zinc-500 hover:text-white transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-6 relative z-10">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <label className="text-sm font-medium text-zinc-400">
                    Alert Type
                  </label>
                  <div className="relative">
                    <select
                      value={formData.alertType}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          alertType: e.target.value as
                            | "program_announcement"
                            | "new_mentorship"
                            | "application_reminder",
                        })
                      }
                      className="w-full px-4 py-3 bg-black/40 border-white/10 rounded-xl text-zinc-200 focus:outline-none focus:border-cyan-500/50 focus:ring-1 focus:ring-cyan-500/20 appearance-none transition-all"
                    >
                      <option value="program_announcement">
                        Program Announcement
                      </option>
                      <option value="new_mentorship">
                        New Mentorship Opportunity
                      </option>
                      <option value="application_reminder">
                        Application Deadline Reminder
                      </option>
                    </select>
                    <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none text-zinc-500">
                      <svg
                        width="10"
                        height="6"
                        viewBox="0 0 10 6"
                        fill="none"
                        xmlns="http://www.w3.org/2000/svg"
                      >
                        <path
                          d="M1 1L5 5L9 1"
                          stroke="currentColor"
                          strokeWidth="2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                    </div>
                  </div>
                </div>

                {(formData.alertType === "program_announcement" ||
                  formData.alertType === "application_reminder") && (
                  <div className="space-y-2">
                    <label className="text-sm font-medium text-zinc-400">
                      Program
                    </label>
                    <div className="relative">
                      <select
                        value={formData.program}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            program: e.target.value as
                              | ""
                              | "GSoC"
                              | "LFX"
                              | "SoB"
                              | "ESoC",
                          })
                        }
                        className="w-full px-4 py-3 bg-black/40 border-white/10 rounded-xl text-zinc-200 focus:outline-none focus:border-cyan-500/50 focus:ring-1 focus:ring-cyan-500/20 appearance-none transition-all"
                      >
                        <option value="">Select a Program</option>
                        <option value="GSoC">Google Summer of Code</option>
                        <option value="LFX">LFX Mentorship</option>
                        <option value="SoB">Season of Bugs</option>
                        <option value="ESoC">ESOC</option>
                      </select>
                      <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none text-zinc-500">
                        <svg
                          width="10"
                          height="6"
                          viewBox="0 0 10 6"
                          fill="none"
                          xmlns="http://www.w3.org/2000/svg"
                        >
                          <path
                            d="M1 1L5 5L9 1"
                            stroke="currentColor"
                            strokeWidth="2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                        </svg>
                      </div>
                    </div>
                  </div>
                )}

                {formData.alertType === "program_announcement" && (
                  <div className="space-y-2">
                    <label className="text-sm font-medium text-zinc-400">
                      Target Year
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
                      min={new Date().getFullYear()}
                      max={new Date().getFullYear() + 5}
                      className="w-full px-4 py-3 bg-black/40 border-white/10 rounded-xl text-zinc-200 focus:outline-none focus:border-cyan-500/50 focus:ring-1 focus:ring-cyan-500/20 transition-all placeholder:text-zinc-600"
                    />
                  </div>
                )}

                {formData.alertType === "new_mentorship" && (
                  <div className="space-y-2">
                    <label className="text-sm font-medium text-zinc-400">
                      Technology Keyword
                    </label>
                    <input
                      type="text"
                      value={formData.technology}
                      onChange={(e) =>
                        setFormData({ ...formData, technology: e.target.value })
                      }
                      placeholder="e.g., React, Python, Machine Learning"
                      className="w-full px-4 py-3 bg-black/40 border-white/10 rounded-xl text-zinc-200 focus:outline-none focus:border-cyan-500/50 focus:ring-1 focus:ring-cyan-500/20 transition-all placeholder:text-zinc-600"
                    />
                  </div>
                )}

                {formData.alertType === "application_reminder" && (
                  <div className="space-y-2">
                    <label className="text-sm font-medium text-zinc-400">
                      Days Before Deadline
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
                      min={1}
                      max={30}
                      className="w-full px-4 py-3 bg-black/40 border-white/10 rounded-xl text-zinc-200 focus:outline-none focus:border-cyan-500/50 focus:ring-1 focus:ring-cyan-500/20 transition-all placeholder:text-zinc-600"
                    />
                  </div>
                )}
              </div>

              <div className="flex gap-3 pt-4">
                <button
                  type="submit"
                  className="px-8 py-3 bg-cyan-500 text-black font-bold rounded-xl shadow-[0_0_20px_rgba(6,182,212,0.2)] hover:shadow-[0_0_30px_rgba(6,182,212,0.4)] hover:bg-cyan-400 transition-all"
                >
                  Create Alert
                </button>
                <button
                  type="button"
                  onClick={() => setShowForm(false)}
                  className="px-8 py-3 bg-white/5 border border-white/10 text-zinc-400 hover:text-white hover:bg-white/10 rounded-xl transition-all"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        )}

        {/* Alerts List */}
        <div className="space-y-4">
          {alerts.length === 0 && !showForm ? (
            <div className="rounded-3xl border border-white/5 bg-zinc-900/20 p-12 text-center space-y-4">
              <div className="w-16 h-16 bg-white/5 rounded-full flex items-center justify-center mx-auto mb-6 ring-1 ring-white/10">
                <Bell className="w-8 h-8 text-zinc-500" />
              </div>
              <h3 className="text-xl font-bold text-white">
                No alerts configured
              </h3>
              <p className="text-zinc-400 max-w-md mx-auto">
                Set up your first alert to stay ahead of the game. We&apos;ll
                notify you via email when opportunities arise.
              </p>
              <button
                onClick={() => setShowForm(true)}
                className="mt-4 px-6 py-2 bg-white/5 hover:bg-white/10 border border-white/10 text-cyan-400 font-medium rounded-lg transition-all inline-flex items-center gap-2"
              >
                <Plus className="w-4 h-4" />
                Get Started
              </button>
            </div>
          ) : (
            <div className="grid gap-4">
              {alerts.length > 0 && (
                <h2 className="text-zinc-500 font-bold uppercase tracking-wider text-sm mb-2">
                  Active Alerts ({alerts.length})
                </h2>
              )}
              {alerts.map((alert) => (
                <div
                  key={alert._id}
                  className="group rounded-2xl border border-white/5 bg-zinc-900/40 backdrop-blur-sm p-5 hover:border-cyan-500/30 transition-all duration-300 relative overflow-hidden"
                >
                  <div className="absolute inset-0 bg-gradient-to-r from-cyan-500/0 via-cyan-500/0 to-cyan-500/0 group-hover:from-cyan-500/5 group-hover:via-transparent group-hover:to-transparent transition-all duration-500" />

                  <div className="flex items-center justify-between relative z-10">
                    <div className="flex items-center gap-4">
                      <div className="p-3 bg-cyan-950/30 rounded-xl border border-cyan-500/20 text-cyan-400">
                        {alert.alertType === "program_announcement" && (
                          <Bell className="w-5 h-5" />
                        )}
                        {alert.alertType === "new_mentorship" && (
                          <Mail className="w-5 h-5" />
                        )}
                        {alert.alertType === "application_reminder" && (
                          <Bell className="w-5 h-5" />
                        )}
                      </div>

                      <div>
                        <div className="flex items-center gap-2">
                          <h3 className="text-lg font-bold text-white">
                            {alert.alertType === "program_announcement" &&
                              "Program Announcement"}
                            {alert.alertType === "new_mentorship" &&
                              "New Mentorship"}
                            {alert.alertType === "application_reminder" &&
                              "Deadline Reminder"}
                          </h3>
                          <span className="px-2 py-0.5 rounded-full bg-white/5 border border-white/5 text-[10px] uppercase font-bold text-zinc-500 tracking-wider">
                            Active
                          </span>
                        </div>

                        <p className="text-zinc-400 text-sm mt-0.5">
                          {alert.alertType === "program_announcement" &&
                            `Notifications for ${alert.program} ${alert.year}`}
                          {alert.alertType === "new_mentorship" &&
                            `Watching for "${alert.technology}" mentorships`}
                          {alert.alertType === "application_reminder" &&
                            `Reminder ${alert.reminderDaysBefore} days before ${alert.program} deadline`}
                        </p>
                      </div>
                    </div>

                    <button
                      onClick={() => handleDelete(alert._id)}
                      className="p-2 text-zinc-600 hover:text-red-400 hover:bg-red-500/10 rounded-lg transition-all opacity-0 group-hover:opacity-100 focus:opacity-100"
                      title="Delete Alert"
                    >
                      <X className="w-5 h-5" />
                    </button>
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
