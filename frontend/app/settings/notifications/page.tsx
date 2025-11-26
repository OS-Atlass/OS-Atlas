"use client"

import { useState, useEffect, useCallback } from "react"
import { useAuth } from "@/contexts/AuthContext"
import { Bell, Check, CheckCheck, ExternalLink, Trash2 } from "lucide-react"
import {
  fetchNotifications,
  markNotificationAsRead,
  markAllNotificationsAsRead,
  deleteNotification,
  type Notification,
} from "@/lib/api"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent } from "@/components/ui/card"

export default function NotificationsPage() {
  const { token, isAuthenticated } = useAuth()
  const [notifications, setNotifications] = useState<Notification[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [markingAllAsRead, setMarkingAllAsRead] = useState(false)

  const loadNotifications = useCallback(async () => {
    if (!token || !isAuthenticated) return

    try {
      setLoading(true)
      setError(null)
      const data = await fetchNotifications(token, { limit: 50 })
      setNotifications(data.notifications)
    } catch (err: unknown) {
      console.error("Error loading notifications:", err)
      setError(err instanceof Error ? err.message : "Failed to load notifications")
    } finally {
      setLoading(false)
    }
  }, [token, isAuthenticated])

  useEffect(() => {
    loadNotifications()
  }, [token, isAuthenticated, loadNotifications])

  const handleMarkAsRead = async (notificationId: string) => {
    if (!token) return

    try {
      await markNotificationAsRead(token, notificationId)
      setNotifications(prev =>
        prev.map(notification =>
          notification._id === notificationId
            ? { ...notification, isRead: true }
            : notification
        )
      )
    } catch (err: unknown) {
      console.error("Error marking notification as read:", err)
    }
  }

  const handleMarkAllAsRead = async () => {
    if (!token) return

    try {
      setMarkingAllAsRead(true)
      await markAllNotificationsAsRead(token)
      setNotifications(prev =>
        prev.map(notification => ({ ...notification, isRead: true }))
      )
    } catch (err: unknown) {
      console.error("Error marking all notifications as read:", err)
    } finally {
      setMarkingAllAsRead(false)
    }
  }

  const handleDeleteNotification = async (notificationId: string) => {
    if (!token) return

    try {
      await deleteNotification(token, notificationId)
      setNotifications(prev =>
        prev.filter(notification => notification._id !== notificationId)
      )
    } catch (err: unknown) {
      console.error("Error deleting notification:", err)
    }
  }

  const getNotificationIcon = (type: string) => {
    switch (type) {
      case "pr_merged":
      case "pr_opened":
      case "pr_closed":
        return "🔀"
      case "issue_opened":
      case "issue_closed":
      case "issue_assigned":
        return "📋"
      case "upcoming_program":
        return "📅"
      case "program_announcement":
        return "📢"
      case "alert":
        return "🔔"
      default:
        return "📬"
    }
  }

  const formatDate = (dateString: string) => {
    const date = new Date(dateString)
    const now = new Date()
    const diffInHours = (now.getTime() - date.getTime()) / (1000 * 60 * 60)

    if (diffInHours < 1) {
      return "Just now"
    } else if (diffInHours < 24) {
      return `${Math.floor(diffInHours)}h ago`
    } else if (diffInHours < 168) {
      return `${Math.floor(diffInHours / 24)}d ago`
    } else {
      return date.toLocaleDateString()
    }
  }

  const unreadCount = notifications.filter(n => !n.isRead).length

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-[#0A0416] flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-white mb-4">Access Denied</h1>
          <p className="text-white/60">Please log in to view your notifications.</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-[#0A0416] p-6">
      <div className="max-w-4xl mx-auto">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold text-white flex items-center gap-3">
              <Bell className="h-8 w-8" />
              Notifications
            </h1>
            <p className="text-white/60 mt-2">
              Stay updated with your latest activities and announcements
            </p>
          </div>
          {unreadCount > 0 && (
            <Button
              onClick={handleMarkAllAsRead}
              disabled={markingAllAsRead}
              className="bg-[#8A6FA0] hover:bg-[#8A6FA0]/90 text-white"
            >
              <CheckCheck className="h-4 w-4 mr-2" />
              {markingAllAsRead ? "Marking..." : `Mark All Read (${unreadCount})`}
            </Button>
          )}
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-12">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#8A6FA0]"></div>
          </div>
        ) : error ? (
          <Card className="bg-red-500/10 border-red-500/20">
            <CardContent className="p-6">
              <p className="text-red-400">{error}</p>
              <Button
                onClick={loadNotifications}
                className="mt-4 bg-red-500 hover:bg-red-600 text-white"
              >
                Try Again
              </Button>
            </CardContent>
          </Card>
        ) : notifications.length === 0 ? (
          <Card className="bg-[#1A1528]/60 border-white/10">
            <CardContent className="p-12 text-center">
              <Bell className="h-16 w-16 text-white/20 mx-auto mb-4" />
              <h3 className="text-xl font-semibold text-white mb-2">No notifications yet</h3>
              <p className="text-white/60">
                When you have notifications, they&apos;ll appear here.
              </p>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-4">
            {notifications.map((notification) => (
              <Card
                key={notification._id}
                className={`bg-[#1A1528]/60 border-white/10 transition-all hover:bg-[#1A1528]/80 ${
                  !notification.isRead ? "border-[#8A6FA0]/30" : ""
                }`}
              >
                <CardContent className="p-6">
                  <div className="flex items-start justify-between">
                    <div className="flex items-start gap-4 flex-1">
                      <div className="text-2xl">{getNotificationIcon(notification.type)}</div>
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-2">
                          <h3 className="font-semibold text-white">{notification.title}</h3>
                          {!notification.isRead && (
                            <Badge className="bg-[#8A6FA0] text-white text-xs">New</Badge>
                          )}
                        </div>
                        <p className="text-white/80 mb-3">{notification.message}</p>
                        <div className="flex items-center gap-4 text-sm text-white/60">
                          <span>{formatDate(notification.createdAt)}</span>
                          <Badge variant="outline" className="text-white/60 border-white/20">
                            {notification.type.replace("_", " ")}
                          </Badge>
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 ml-4">
                      {notification.link && (
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => {
                            if (!notification.isRead) {
                              handleMarkAsRead(notification._id)
                            }
                            if (notification.link) {
                              window.open(notification.link, "_blank")
                            }
                          }}
                          className="text-white/60 hover:text-white hover:bg-white/10"
                        >
                          <ExternalLink className="h-4 w-4" />
                        </Button>
                      )}
                      {!notification.isRead && (
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => handleMarkAsRead(notification._id)}
                          className="text-white/60 hover:text-white hover:bg-white/10"
                        >
                          <Check className="h-4 w-4" />
                        </Button>
                      )}
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => handleDeleteNotification(notification._id)}
                        className="text-red-400 hover:text-red-300 hover:bg-red-500/10"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
