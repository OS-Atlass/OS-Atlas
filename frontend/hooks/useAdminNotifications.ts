"use client"

import { useState, useEffect, useCallback } from "react"
import {
  fetchAdminSuggestions,
  fetchAdminShowcaseProjects,
  fetchMentorApplications,
  getAdminTickets,
  API_BASE_URL,
} from "@/lib/api"

interface AdminNotificationCounts {
  suggestions: number
  showcase: number
  mentors: number
  bugReports: number
  paymentRequests: number
  supportTickets: number
}

const POLL_INTERVAL = 10000 // 10 seconds

export function useAdminNotifications() {
  const [counts, setCounts] = useState<AdminNotificationCounts>({
    suggestions: 0,
    showcase: 0,
    mentors: 0,
    bugReports: 0,
    paymentRequests: 0,
    supportTickets: 0,
  })
  const [loading, setLoading] = useState(true)

  const fetchCounts = useCallback(async () => {
    const token = localStorage.getItem("admin_token")
    if (!token) {
      setLoading(false)
      return
    }

    try {
      // Execute fetches in parallel
      const [
        suggestionsData,
        showcaseData,
        mentorApplicationsData,
        bugReportsData,
        paymentRequestsData,
        supportTicketsData,
      ] = await Promise.all([
        fetchAdminSuggestions(token, "pending").catch(() => ({
          suggestions: [],
        })),
        fetchAdminShowcaseProjects(token).catch(() => ({
          projects: [],
        })),
        fetchMentorApplications(token, "PENDING").catch(() => ({
          applications: [],
        })),
        // Direct fetch for bug reports as there isn't a dedicated exported function for pending count only
        fetch(`${API_BASE_URL}/api/bug-reports/admin?status=pending`, {
          headers: { Authorization: `Bearer ${token}` },
        })
          .then((res) => res.json())
          .catch(() => ({ success: false, data: { bugReports: [] } })),
        // Direct fetch for payment requests
        fetch(`${API_BASE_URL}/api/payment-requests/admin?status=pending`, {
          headers: { Authorization: `Bearer ${token}` },
        })
          .then((res) => res.json())
          .catch(() => ({ requests: [] })),
        getAdminTickets(token, { status: "Open" }).catch(() => []),
      ])

      setCounts({
        suggestions: suggestionsData.suggestions?.length || 0,
        showcase:
          showcaseData.projects?.filter(
            (p: { status: string }) => p.status === "pending"
          ).length || 0,
        mentors: mentorApplicationsData.applications?.length || 0,
        bugReports: bugReportsData.success
          ? bugReportsData.data?.bugReports?.length || 0
          : 0,
        paymentRequests: paymentRequestsData.requests?.length || 0,
        supportTickets: Array.isArray(supportTicketsData)
          ? supportTicketsData.length
          : 0,
      })
    } catch (error) {
      console.error("Error fetching admin notifications:", error)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    // Initial fetch
    fetchCounts()

    // Setup polling
    const intervalId = setInterval(fetchCounts, POLL_INTERVAL)

    return () => clearInterval(intervalId)
  }, [fetchCounts])

  return { counts, loading, refresh: fetchCounts }
}
