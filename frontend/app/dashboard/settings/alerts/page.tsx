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
      <div className="min-h-screen bg-gradient-to-b from-[#0F0B18] via-[#1A1528] to-[#271E37] flex items-center justify-center">
        <div className="text-center">
          <div className="inline-flex flex-col items-center gap-4">
            <div className="relative">
              <div className="w-12 h-12 border-2 border-white/10 rounded-full"></div>
              <div className="absolute top-0 left-0 w-12 h-12 border-2 border-white/40 border-t-transparent rounded-full animate-spin"></div>
            </div>
            <p className="text-white/60 font-medium">Loading alerts...</p>
          </div>
        </div>
      </div>
    )
  }

  return (
    <>
      {/* Header */}
      <div className="bg-gradient-to-b from-[#0F0B18] via-[#1A1528] to-[#271E37] min-h-screen">
        <div className="w-full max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="flex items-center justify-between mb-8">
            <div>
              <h1 className="text-3xl font-bold text-white mb-2">
                Email Alerts
              </h1>
              <p className="text-white/60">
                Get notified about program announcements and opportunities
              </p>
            </div>
            <button
              onClick={() => setShowForm(!showForm)}
              className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-[#533F67] to-[#8A6FA0] hover:from-[#8A6FA0] hover:to-[#533F67] text-white rounded-lg transition-all shadow-md hover:shadow-lg"
            >
              <Plus className="w-4 h-4" />
              New Alert
            </button>
          </div>

          {error && (
            <div className="bg-red-500/20 border border-red-500/30 rounded-lg p-4 mb-6">
              <p className="text-red-300">{error}</p>
              <button
                onClick={() => setError(null)}
                className="mt-2 text-red-400 hover:text-red-300 underline"
              >
                Dismiss
              </button>
            </div>
          )}

          {/* Create Alert Form */}
          {showForm && (
            <div className="bg-[#271E37]/40 backdrop-blur-md border border-[#8A6FA0]/30 rounded-xl p-6 mb-8">
              <h2 className="text-xl font-semibold text-white mb-4">
                Create New Alert
              </h2>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="block text-white/70 text-sm font-medium mb-2">
                    Alert Type
                  </label>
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
                    className="w-full px-3 py-2 bg-[#1A1528] border border-[#8A6FA0]/30 rounded-lg text-white focus:outline-none focus:border-[#8A6FA0]/50"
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

                {(formData.alertType === "program_announcement" ||
                  formData.alertType === "application_reminder") && (
                  <div>
                    <label className="block text-white/70 text-sm font-medium mb-2">
                      Program
                    </label>
                    <select
                      value={formData.program}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          program: e.target.value as
                            | "GSoC"
                            | "LFX"
                            | "SoB"
                            | "ESoC"
                            | "",
                        })
                      }
                      className="w-full px-3 py-2 bg-[#1A1528] border border-[#8A6FA0]/30 rounded-lg text-white focus:outline-none focus:border-[#8A6FA0]/50"
                    >
                      <option value="">Select Program</option>
                      <option value="GSoC">Google Summer of Code</option>
                      <option value="LFX">LFX Mentorship</option>
                      <option value="SoB">Season of Bugs</option>
                      <option value="ESoC">ESOC</option>
                    </select>
                  </div>
                )}

                {formData.alertType === "program_announcement" && (
                  <div>
                    <label className="block text-white/70 text-sm font-medium mb-2">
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
                      min={new Date().getFullYear()}
                      max={new Date().getFullYear() + 5}
                      className="w-full px-3 py-2 bg-[#1A1528] border border-[#8A6FA0]/30 rounded-lg text-white focus:outline-none focus:border-[#8A6FA0]/50"
                    />
                  </div>
                )}

                {formData.alertType === "new_mentorship" && (
                  <div>
                    <label className="block text-white/70 text-sm font-medium mb-2">
                      Technology
                    </label>
                    <input
                      type="text"
                      value={formData.technology}
                      onChange={(e) =>
                        setFormData({ ...formData, technology: e.target.value })
                      }
                      placeholder="e.g., React, Python, Machine Learning"
                      className="w-full px-3 py-2 bg-[#1A1528] border border-[#8A6FA0]/30 rounded-lg text-white focus:outline-none focus:border-[#8A6FA0]/50"
                    />
                  </div>
                )}

                {formData.alertType === "application_reminder" && (
                  <div>
                    <label className="block text-white/70 text-sm font-medium mb-2">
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
                      min={1}
                      max={30}
                      className="w-full px-3 py-2 bg-[#1A1528] border border-[#8A6FA0]/30 rounded-lg text-white focus:outline-none focus:border-[#8A6FA0]/50"
                    />
                  </div>
                )}

                <div className="flex gap-3 pt-4">
                  <button
                    type="submit"
                    className="px-6 py-2 bg-gradient-to-r from-[#533F67] to-[#8A6FA0] hover:from-[#8A6FA0] hover:to-[#533F67] text-white rounded-lg transition-all shadow-md hover:shadow-lg"
                  >
                    Create Alert
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowForm(false)}
                    className="px-6 py-2 bg-[#1A1528] border border-[#8A6FA0]/30 text-white/70 hover:text-white hover:border-[#8A6FA0]/50 rounded-lg transition-all"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* Alerts List */}
          <>
            {alerts.length === 0 ? (
              <div className="text-center py-12">
                <Bell className="w-16 h-16 text-white/30 mx-auto mb-4" />
                <h3 className="text-xl font-semibold text-white/70 mb-2">
                  No alerts configured
                </h3>
                <p className="text-white/50 mb-6">
                  Create your first alert to get notified about opportunities
                </p>
                <button
                  onClick={() => setShowForm(true)}
                  className="px-6 py-3 bg-gradient-to-r from-[#533F67] to-[#8A6FA0] hover:from-[#8A6FA0] hover:to-[#533F67] text-white rounded-lg transition-all shadow-md hover:shadow-lg"
                >
                  Create Alert
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                <h2 className="text-xl font-semibold text-white mb-4">
                  Your Alerts ({alerts.length})
                </h2>
                {alerts.map((alert) => (
                  <div
                    key={alert._id}
                    className="bg-[#271E37]/40 backdrop-blur-md border border-[#8A6FA0]/30 rounded-xl p-6"
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <div className="flex items-center gap-3 mb-3">
                          <div className="p-2 bg-blue-500/20 rounded-lg">
                            <Mail className="w-5 h-5 text-blue-400" />
                          </div>
                          <div>
                            <h3 className="text-white font-semibold">
                              {alert.alertType === "program_announcement" &&
                                "Program Announcement"}
                              {alert.alertType === "new_mentorship" &&
                                "New Mentorship"}
                              {alert.alertType === "application_reminder" &&
                                "Application Reminder"}
                            </h3>
                            <p className="text-white/60 text-sm">
                              {alert.alertType === "program_announcement" &&
                                `${alert.program} ${alert.year}`}
                              {alert.alertType === "new_mentorship" &&
                                `Technology: ${alert.technology}`}
                              {alert.alertType === "application_reminder" &&
                                `${alert.program} - ${alert.reminderDaysBefore} days before`}
                            </p>
                          </div>
                        </div>
                        <div className="text-sm text-white/70 mt-1">
                          {alert.email || user?.email || "N/A"}
                        </div>
                      </div>
                      <button
                        onClick={() => handleDelete(alert._id)}
                        className="text-red-600 hover:text-red-700 dark:text-red-400 dark:hover:text-red-300"
                      >
                        <X className="w-5 h-5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </>
        </div>
      </div>
    </>
  )
}
