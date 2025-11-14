"use client"

import { useState, useEffect } from "react"
import { useAuth } from "@/contexts/AuthContext"
import { Bell, X, Plus, Mail } from "lucide-react"
import Header from "@/components/Header"
import {
  fetchEmailAlerts,
  createEmailAlert,
  deleteEmailAlert,
  EmailAlert,
} from "@/lib/api"
import Link from "next/link"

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
      <div>
        <Header />
        <div className="min-h-screen bg-background pt-20">
          <div className="max-w-4xl mx-auto p-6">
            <div className="text-center py-12">
              <p className="text-muted-foreground mb-4">
                Please log in to manage email alerts
              </p>
              <Link
                href="/login"
                className="inline-block px-4 py-2 bg-primary text-primary-foreground rounded-lg hover:opacity-90"
              >
                Log In
              </Link>
            </div>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div>
      <Header />
      <div className="min-h-screen bg-background pt-20">
        <div className="max-w-4xl mx-auto p-6">
          <div className="mb-6">
            <h1 className="text-3xl font-bold text-foreground mb-2 flex items-center gap-2">
              <Bell className="w-8 h-8" />
              Email Alerts
            </h1>
            <p className="text-muted-foreground">
              Get notified about program announcements, new mentorships, and
              application deadlines
            </p>
          </div>

          {error && (
            <div className="mb-4 p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg text-red-800 dark:text-red-200">
              {error}
            </div>
          )}

          {!showForm ? (
            <button
              onClick={() => setShowForm(true)}
              className="mb-6 px-4 py-2 bg-primary text-primary-foreground rounded-lg hover:opacity-90 flex items-center gap-2"
            >
              <Plus className="w-4 h-4" />
              Create New Alert
            </button>
          ) : (
            <div className="mb-6 p-6 bg-card border border-border rounded-lg">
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

          {loading ? (
            <div className="text-center py-12">
              <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
            </div>
          ) : alerts.length === 0 ? (
            <div className="text-center py-12 bg-card border border-border rounded-lg">
              <Mail className="w-12 h-12 mx-auto mb-4 text-muted-foreground" />
              <p className="text-muted-foreground">
                No email alerts configured
              </p>
              <p className="text-sm text-muted-foreground mt-2">
                Create an alert to get notified about programs and opportunities
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {alerts.map((alert) => (
                <div
                  key={alert._id}
                  className="p-4 bg-card border border-border rounded-lg flex items-center justify-between"
                >
                  <div>
                    <div className="font-semibold text-foreground">
                      {alert.alertType === "program_announcement" &&
                        `${alert.program} ${alert.year} Announcement`}
                      {alert.alertType === "new_mentorship" &&
                        `New ${alert.technology} Mentorships`}
                      {alert.alertType === "application_reminder" &&
                        `${alert.program} Application Reminder (${alert.reminderDaysBefore} days before)`}
                    </div>
                    <div className="text-sm text-muted-foreground mt-1">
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
        </div>
      </div>
    </div>
  )
}
