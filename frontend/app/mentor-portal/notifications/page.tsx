"use client"

import { useEffect, useState } from "react"
import { getToken } from "@/lib/auth"
import { getSessions, type Session } from "@/lib/api"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import {
  Bell,
  CheckCircle,
  XCircle,
  Calendar,
  Clock,
  Video,
} from "lucide-react"
import { toast } from "sonner"
import Link from "next/link"
// Helper function to format relative time
const formatRelativeTime = (date: Date): string => {
  const now = new Date()
  const diffInSeconds = Math.floor((now.getTime() - date.getTime()) / 1000)

  if (diffInSeconds < 60) return "just now"
  if (diffInSeconds < 3600)
    return `${Math.floor(diffInSeconds / 60)} minutes ago`
  if (diffInSeconds < 86400)
    return `${Math.floor(diffInSeconds / 3600)} hours ago`
  if (diffInSeconds < 604800)
    return `${Math.floor(diffInSeconds / 86400)} days ago`
  return date.toLocaleDateString()
}

interface Notification {
  id: string
  type:
    | "session_requested"
    | "session_accepted"
    | "session_rejected"
    | "session_cancelled"
    | "session_rescheduled"
  title: string
  message: string
  timestamp: Date
  session?: Session
  read: boolean
}

export default function MentorNotificationsPage() {
  const [notifications, setNotifications] = useState<Notification[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchNotifications()
  }, [])

  const fetchNotifications = async () => {
    const token = getToken()
    if (!token) return

    try {
      const response = await getSessions(token, "mentor")
      const sessions = response.sessions

      // Convert sessions to notifications
      const sessionNotifications: Notification[] = sessions
        .map((session) => {
          const student =
            typeof session.studentId === "object" ? session.studentId : null
          const studentName = student?.username || "A student"

          let notification: Notification | null = null

          if (session.status === "PENDING") {
            notification = {
              id: `pending-${session._id}`,
              type: "session_requested",
              title: "New Session Request",
              message: `${studentName} has requested a mentoring session`,
              timestamp: new Date(session.createdAt || session.startTime),
              session,
              read: false,
            }
          } else if (session.status === "ACCEPTED") {
            notification = {
              id: `accepted-${session._id}`,
              type: "session_accepted",
              title: "Session Accepted",
              message: `You accepted a session with ${studentName}`,
              timestamp: new Date(session.updatedAt || session.startTime),
              session,
              read: false,
            }
          } else if (session.status === "REJECTED") {
            notification = {
              id: `rejected-${session._id}`,
              type: "session_rejected",
              title: "Session Rejected",
              message: `You rejected a session with ${studentName}`,
              timestamp: new Date(session.updatedAt || session.startTime),
              session,
              read: false,
            }
          } else if (session.status === "CANCELLED") {
            notification = {
              id: `cancelled-${session._id}`,
              type: "session_cancelled",
              title: "Session Cancelled",
              message: `Session with ${studentName} was cancelled`,
              timestamp: new Date(session.updatedAt || session.startTime),
              session,
              read: false,
            }
          }

          return notification
        })
        .filter((n): n is Notification => n !== null)
        .sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime())

      setNotifications(sessionNotifications)
    } catch (error: unknown) {
      const errorMessage =
        error instanceof Error ? error.message : "Failed to fetch notifications"
      toast.error(errorMessage)
    } finally {
      setLoading(false)
    }
  }

  const getNotificationIcon = (type: Notification["type"]) => {
    switch (type) {
      case "session_requested":
        return <Bell className="h-5 w-5 text-blue-500" />
      case "session_accepted":
        return <CheckCircle className="h-5 w-5 text-green-500" />
      case "session_rejected":
        return <XCircle className="h-5 w-5 text-red-500" />
      case "session_cancelled":
        return <XCircle className="h-5 w-5 text-orange-500" />
      case "session_rescheduled":
        return <Calendar className="h-5 w-5 text-purple-500" />
      default:
        return <Bell className="h-5 w-5" />
    }
  }

  const getStatusBadge = (status: string) => {
    const variants: Record<string, string> = {
      PENDING: "bg-yellow-500/20 text-yellow-300 border-yellow-500/30",
      ACCEPTED: "bg-green-500/20 text-green-300 border-green-500/30",
      REJECTED: "bg-red-500/20 text-red-300 border-red-500/30",
      CANCELLED: "bg-orange-500/20 text-orange-300 border-orange-500/30",
    }
    return variants[status] || "bg-gray-500/20 text-gray-300 border-gray-500/30"
  }

  const unreadCount = notifications.filter((n) => !n.read).length

  if (loading) {
    return (
      <div className="container mx-auto p-6">
        <div className="flex items-center justify-center min-h-[400px]">
          <div className="text-lg">Loading notifications...</div>
        </div>
      </div>
    )
  }

  return (
    <div className="container mx-auto p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold mb-2">Notifications</h1>
          <p className="text-muted-foreground">
            Stay updated with your mentoring sessions and activities
          </p>
        </div>
        {unreadCount > 0 && (
          <Badge className="bg-blue-500/20 text-blue-300 border-blue-500/30">
            {unreadCount} unread
          </Badge>
        )}
      </div>

      {notifications.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <Bell className="h-12 w-12 text-muted-foreground mb-4" />
            <h3 className="text-lg font-semibold mb-2">No notifications yet</h3>
            <p className="text-muted-foreground text-center max-w-md">
              You&apos;ll see notifications here when students request sessions
              or when there are updates to your mentoring activities.
            </p>
            <Link href="/mentor-portal/sessions" className="mt-4">
              <button className="px-4 py-2 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90">
                View Sessions
              </button>
            </Link>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {notifications.map((notification) => (
            <Card
              key={notification.id}
              className={
                notification.read ? "opacity-75" : "border-blue-500/30"
              }
            >
              <CardContent className="p-4">
                <div className="flex items-start gap-4">
                  <div className="mt-1">
                    {getNotificationIcon(notification.type)}
                  </div>
                  <div className="flex-1 space-y-2">
                    <div className="flex items-start justify-between">
                      <div>
                        <h3 className="font-semibold">{notification.title}</h3>
                        <p className="text-sm text-muted-foreground mt-1">
                          {notification.message}
                        </p>
                      </div>
                      {!notification.read && (
                        <div className="h-2 w-2 rounded-full bg-blue-500" />
                      )}
                    </div>

                    {notification.session && (
                      <div className="flex items-center gap-4 text-sm text-muted-foreground pt-2 border-t">
                        <div className="flex items-center gap-2">
                          <Calendar className="h-4 w-4" />
                          <span>
                            {new Date(
                              notification.session.startTime
                            ).toLocaleDateString()}
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <Clock className="h-4 w-4" />
                          <span>
                            {new Date(
                              notification.session.startTime
                            ).toLocaleTimeString([], {
                              hour: "2-digit",
                              minute: "2-digit",
                            })}
                          </span>
                        </div>
                        <Badge
                          className={getStatusBadge(
                            notification.session.status
                          )}
                        >
                          {notification.session.status}
                        </Badge>
                        {notification.session.meetingLink && (
                          <Link
                            href={notification.session.meetingLink}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex items-center gap-1 text-primary hover:underline"
                          >
                            <Video className="h-4 w-4" />
                            <span>Join Meeting</span>
                          </Link>
                        )}
                      </div>
                    )}

                    <div className="flex items-center justify-between pt-2">
                      <span className="text-xs text-muted-foreground">
                        {formatRelativeTime(notification.timestamp)}
                      </span>
                      {notification.session && (
                        <Link
                          href="/mentor-portal/sessions"
                          className="text-xs text-primary hover:underline"
                        >
                          View Session →
                        </Link>
                      )}
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}
