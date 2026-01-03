"use client"

import { useState, useEffect, useCallback } from "react"
import { useAuth } from "@/contexts/AuthContext"

interface NotificationData {
  organizationId?: string
  organizationName?: string
  repositoryUrl?: string
  prNumber?: number
  issueNumber?: number
  prUrl?: string
  issueUrl?: string
  messageId?: string
  senderId?: string
  senderName?: string
}

export interface Notification {
  _id: string
  type:
    | "pr_merged"
    | "pr_closed"
    | "issue_assigned"
    | "message"
    | "program_update"
    | "organization_update"
  title: string
  message: string
  data?: NotificationData
  isRead: boolean
  createdAt: string
  updatedAt: string
}

interface NotificationResponse {
  notifications: Notification[]
  pagination: {
    page: number
    limit: number
    totalCount: number
    totalPages: number
    hasNextPage: boolean
    hasPrevPage: boolean
  }
  unreadCount: number
}

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL ||
  "https://os-atlas-backend-689708011722.us-central1.run.app"

export function useNotifications() {
  const { user, token } = useAuth()
  const [notifications, setNotifications] = useState<Notification[]>([])
  const [unreadCount, setUnreadCount] = useState(0)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Fetch notifications
  const fetchNotifications = useCallback(
    async (page = 1, limit = 20, append = false) => {
      if (!token || !user) return

      try {
        setLoading(true)
        setError(null)

        const response = await fetch(
          `${API_BASE_URL}/api/notifications?page=${page}&limit=${limit}`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
              "Content-Type": "application/json",
            },
            credentials: "include",
          }
        )

        if (!response.ok) {
          throw new Error(`HTTP error! status: ${response.status}`)
        }

        const data: NotificationResponse = await response.json()

        if (append) {
          setNotifications((prev) => [...prev, ...data.notifications])
        } else {
          setNotifications(data.notifications)
        }

        setUnreadCount(data.unreadCount)
        return data
      } catch (err) {
        console.error("Error fetching notifications:", err)
        setError("Failed to load notifications")
        throw err
      } finally {
        setLoading(false)
      }
    },
    [token, user]
  )

  // Fetch unread count only
  const fetchUnreadCount = useCallback(async () => {
    if (!token || !user) return

    try {
      const response = await fetch(
        `${API_BASE_URL}/api/notifications/unread-count`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
          credentials: "include",
        }
      )

      if (response.ok) {
        const data = await response.json()
        setUnreadCount(data.unreadCount)
        return data.unreadCount
      }
    } catch (err) {
      console.error("Error fetching unread count:", err)
    }
  }, [token, user])

  // Mark notification as read
  const markAsRead = useCallback(
    async (notificationId: string) => {
      if (!token) return

      try {
        const response = await fetch(
          `${API_BASE_URL}/api/notifications/${notificationId}/read`,
          {
            method: "PATCH",
            headers: {
              Authorization: `Bearer ${token}`,
              "Content-Type": "application/json",
            },
            credentials: "include",
          }
        )

        if (response.ok) {
          setNotifications((prev) =>
            prev.map((notif) =>
              notif._id === notificationId ? { ...notif, isRead: true } : notif
            )
          )
          setUnreadCount((prev) => Math.max(0, prev - 1))
          return true
        }
        return false
      } catch (err) {
        console.error("Error marking notification as read:", err)
        return false
      }
    },
    [token]
  )

  // Mark all as read
  const markAllAsRead = useCallback(async () => {
    if (!token) return

    try {
      const response = await fetch(
        `${API_BASE_URL}/api/notifications/mark-all-read`,
        {
          method: "PATCH",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
          credentials: "include",
        }
      )

      if (response.ok) {
        setNotifications((prev) =>
          prev.map((notif) => ({ ...notif, isRead: true }))
        )
        setUnreadCount(0)
        return true
      }
      return false
    } catch (err) {
      console.error("Error marking all as read:", err)
      return false
    }
  }, [token])

  // Delete notification
  const deleteNotification = useCallback(
    async (notificationId: string) => {
      if (!token) return

      try {
        const response = await fetch(
          `${API_BASE_URL}/api/notifications/${notificationId}`,
          {
            method: "DELETE",
            headers: {
              Authorization: `Bearer ${token}`,
              "Content-Type": "application/json",
            },
            credentials: "include",
          }
        )

        if (response.ok) {
          const wasUnread =
            notifications.find((n) => n._id === notificationId)?.isRead ===
            false
          setNotifications((prev) =>
            prev.filter((notif) => notif._id !== notificationId)
          )
          if (wasUnread) {
            setUnreadCount((prev) => Math.max(0, prev - 1))
          }
          return true
        }
        return false
      } catch (err) {
        console.error("Error deleting notification:", err)
        return false
      }
    },
    [token, notifications]
  )

  // Create notification (for testing)
  const createNotification = useCallback(
    async (
      type: Notification["type"],
      title: string,
      message: string,
      data?: NotificationData
    ) => {
      if (!token) return

      try {
        const response = await fetch(`${API_BASE_URL}/api/notifications`, {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
          credentials: "include",
          body: JSON.stringify({ type, title, message, data }),
        })

        if (response.ok) {
          const result = await response.json()
          // Refresh notifications to include the new one
          await fetchNotifications()
          return result.notification
        }
        return null
      } catch (err) {
        console.error("Error creating notification:", err)
        return null
      }
    },
    [token, fetchNotifications]
  )

  // Initial load
  useEffect(() => {
    if (user && token) {
      fetchNotifications()
    }
  }, [user, token, fetchNotifications])

  return {
    notifications,
    unreadCount,
    loading,
    error,
    fetchNotifications,
    fetchUnreadCount,
    markAsRead,
    markAllAsRead,
    deleteNotification,
    createNotification,
    refresh: () => fetchNotifications(),
  }
}
