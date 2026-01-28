"use client"

import React, { useState, useEffect, useRef } from "react"
import { Bell, Check, CheckCheck, Trash2, ExternalLink } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Badge } from "@/components/ui/badge"

import { Separator } from "@/components/ui/separator"
import { useAuth } from "@/contexts/AuthContext"
import { useNotifications, type Notification } from "@/hooks/useNotifications"
import { formatDistanceToNow } from "date-fns"

export function NotificationBell() {
  const { user } = useAuth()
  const {
    notifications,
    unreadCount,
    loading,
    error,
    fetchNotifications,
    fetchUnreadCount,
    markAsRead,
    markAllAsRead,
    deleteNotification,
  } = useNotifications()

  const [isOpen, setIsOpen] = useState(false)
  const [page, setPage] = useState(1)
  const [hasMore, setHasMore] = useState(true)
  const intervalRef = useRef<NodeJS.Timeout | null>(null)

  // Load more notifications
  const loadMore = async () => {
    if (hasMore && !loading) {
      try {
        const data = await fetchNotifications(page + 1, 20, true)
        if (data) {
          setHasMore(data.pagination.hasNextPage)
          setPage(page + 1)
        }
      } catch {
        // Error is handled in the hook
      }
    }
  }

  // Get notification icon based on type
  const getNotificationIcon = (type: Notification["type"]) => {
    switch (type) {
      case "pr_merged":
        return "🎉"
      case "pr_closed":
        return "❌"
      case "issue_assigned":
        return "📋"
      case "message":
        return "💬"
      case "program_update":
        return "📢"
      case "organization_update":
        return "🏢"
      default:
        return "🔔"
    }
  }

  // Get external link for notification
  const getExternalLink = (notification: Notification) => {
    const { data } = notification
    if (notification.type === "program_update") return "/dashboard/timeline"
    if (data?.prUrl) return data.prUrl
    if (data?.issueUrl) return data.issueUrl
    if (data?.repositoryUrl) return data.repositoryUrl
    return null
  }

  // Set up periodic refresh for unread count
  useEffect(() => {
    if (user) {
      // Set up periodic refresh for unread count
      intervalRef.current = setInterval(fetchUnreadCount, 30000) // Every 30 seconds
    }

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current)
      }
    }
  }, [user, fetchUnreadCount])

  // Handle dropdown open/close
  const handleDropdownOpenChange = (open: boolean) => {
    setIsOpen(open)
    if (open && user) {
      // Reset pagination and fetch fresh notifications when opening
      setPage(1)
      setHasMore(true)
      fetchNotifications()
    }
  }

  if (!user) return null

  return (
    <DropdownMenu open={isOpen} onOpenChange={handleDropdownOpenChange}>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="relative text-white hover:bg-white/10"
        >
          <Bell className="h-5 w-5" />
          {unreadCount > 0 && (
            <Badge
              variant="destructive"
              className="absolute -top-1 -right-1 h-5 w-5 flex items-center justify-center p-0 text-xs"
            >
              {unreadCount > 99 ? "99+" : unreadCount}
            </Badge>
          )}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="end"
        className="w-96 max-h-[80vh] bg-popover/95 backdrop-blur-md border-border text-popover-foreground shadow-xl"
      >
        <div className="flex items-center justify-between p-4 border-b border-border">
          <h3 className="font-semibold text-foreground">Notifications</h3>
          {unreadCount > 0 && (
            <Button
              variant="ghost"
              size="sm"
              onClick={markAllAsRead}
              className="text-xs text-muted-foreground hover:text-foreground hover:bg-muted"
            >
              <CheckCheck className="h-3 w-3 mr-1" />
              Mark all read
            </Button>
          )}
        </div>

        <div className="max-h-[60vh] overflow-y-auto custom-scrollbar">
          {loading && notifications.length === 0 ? (
            <div className="p-4 text-center text-muted-foreground">
              <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary mx-auto mb-2"></div>
              Loading notifications...
            </div>
          ) : error ? (
            <div className="p-4 text-center text-destructive">
              {error}
              <Button
                variant="ghost"
                size="sm"
                onClick={() => fetchNotifications()}
                className="mt-2 text-xs"
              >
                Retry
              </Button>
            </div>
          ) : notifications.length === 0 ? (
            <div className="p-4 text-center text-muted-foreground">
              <Bell className="h-8 w-8 mx-auto mb-2 opacity-50" />
              No notifications yet
            </div>
          ) : (
            <div className="py-2">
              {notifications.map((notification, index) => (
                <div key={notification._id}>
                  <div
                    className={`p-3 hover:bg-muted/50 transition-colors ${
                      !notification.isRead ? "bg-muted/20" : ""
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start gap-2 mb-1">
                          <span className="text-sm mt-0.5 flex-shrink-0">
                            {getNotificationIcon(notification.type)}
                          </span>
                          <h4 className="text-sm font-medium text-foreground break-words leading-tight flex-1">
                            {notification.title}
                          </h4>
                          {!notification.isRead && (
                            <div className="w-2 h-2 bg-primary rounded-full flex-shrink-0 mt-1.5" />
                          )}
                        </div>
                        <p className="text-xs text-muted-foreground mb-2 line-clamp-2">
                          {notification.message}
                        </p>
                        <div className="flex items-center justify-between">
                          <span className="text-xs text-muted-foreground/70">
                            {formatDistanceToNow(
                              new Date(notification.createdAt),
                              {
                                addSuffix: true,
                              }
                            )}
                          </span>
                          <div className="flex items-center gap-1">
                            {getExternalLink(notification) && (
                              <Button
                                variant="ghost"
                                size="sm"
                                className="h-6 w-6 p-0 text-muted-foreground hover:text-foreground hover:bg-muted"
                                onClick={() => {
                                  const link = getExternalLink(notification)
                                  if (link) window.open(link, "_blank")
                                }}
                              >
                                <ExternalLink className="h-3 w-3" />
                              </Button>
                            )}
                            {!notification.isRead && (
                              <Button
                                variant="ghost"
                                size="sm"
                                className="h-6 w-6 p-0 text-muted-foreground hover:text-foreground hover:bg-muted"
                                onClick={() => markAsRead(notification._id)}
                              >
                                <Check className="h-3 w-3" />
                              </Button>
                            )}
                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-6 w-6 p-0 text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                              onClick={() =>
                                deleteNotification(notification._id)
                              }
                            >
                              <Trash2 className="h-3 w-3" />
                            </Button>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                  {index < notifications.length - 1 && (
                    <Separator className="bg-border" />
                  )}
                </div>
              ))}

              {hasMore && (
                <div className="p-2 text-center">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={loadMore}
                    disabled={loading}
                    className="text-xs text-muted-foreground hover:text-foreground hover:bg-muted"
                  >
                    {loading ? "Loading..." : "Load more"}
                  </Button>
                </div>
              )}
            </div>
          )}
        </div>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
