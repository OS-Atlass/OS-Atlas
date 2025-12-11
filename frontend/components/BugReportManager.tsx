"use client"

import { useState, useEffect, useCallback } from "react"
import Image from "next/image"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import { toast } from "sonner"
import {
  Bug,
  Eye,
  CheckCircle,
  XCircle,
  Clock,
  AlertTriangle,
  ExternalLink,
  Filter,
  Search,
  Github,
  Trash2,
  Edit,
} from "lucide-react"

type BugReportStatus =
  | "pending"
  | "approved"
  | "in_progress"
  | "resolved"
  | "closed"
  | "rejected"

interface BugReport {
  _id: string
  title: string
  description: string
  stepsToReproduce?: string
  expectedBehavior?: string
  actualBehavior?: string
  browserInfo?: string
  osInfo?: string
  priority: "low" | "medium" | "high" | "critical"
  category: "ui" | "functionality" | "performance" | "security" | "other"
  status: BugReportStatus
  userId: {
    _id: string
    username: string
    email: string
    avatar: string
  }
  adminId?: {
    _id: string
    username: string
    email: string
  }
  githubIssueNumber?: number
  githubIssueUrl?: string
  adminNotes?: string
  attachments?: string[]
  createdAt: string
  updatedAt: string
  approvedAt?: string
  resolvedAt?: string
  closedAt?: string
}

interface BugReportStats {
  total: number
  byStatus: Array<{ _id: string; count: number }>
  byPriority: Array<{ _id: string; count: number }>
  byCategory: Array<{ _id: string; count: number }>
}

export function BugReportManager() {
  const [bugReports, setBugReports] = useState<BugReport[]>([])
  const [stats, setStats] = useState<BugReportStats | null>(null)
  const [loading, setLoading] = useState(true)
  const [selectedReport, setSelectedReport] = useState<BugReport | null>(null)
  const [actionLoading, setActionLoading] = useState<string | null>(null)
  const [adminNotes, setAdminNotes] = useState("")
  const [editingStatus, setEditingStatus] = useState<string | null>(null)
  const [newStatus, setNewStatus] = useState<BugReportStatus>("pending")

  const API_BASE_URL =
    process.env.NEXT_PUBLIC_API_BASE_URL ||
    process.env.NEXT_PUBLIC_API_URL ||
    "https://os-atlas-backend-689708011722.us-central1.run.app"

  // Get admin token from localStorage
  const getAdminToken = () => {
    if (typeof window !== "undefined") {
      return localStorage.getItem("admin_token")
    }
    return null
  }

  // Filters
  const [filters, setFilters] = useState({
    status: "all",
    priority: "all",
    category: "all",
    search: "",
  })

  // Pagination
  const [pagination, setPagination] = useState({
    current: 1,
    pages: 1,
    total: 0,
  })

  const fetchBugReports = useCallback(
    async (page = 1) => {
      try {
        setLoading(true)
        const adminToken = getAdminToken()

        if (!adminToken) {
          console.error("No admin token found")
          setLoading(false)
          return
        }

        const params = new URLSearchParams({
          page: page.toString(),
          limit: "20",
          ...(filters.status &&
            filters.status !== "all" && { status: filters.status }),
          ...(filters.priority &&
            filters.priority !== "all" && { priority: filters.priority }),
          ...(filters.category &&
            filters.category !== "all" && { category: filters.category }),
        })

        const response = await fetch(
          `${API_BASE_URL}/api/bug-reports/admin?${params}`,
          {
            headers: {
              Authorization: `Bearer ${adminToken}`,
            },
            credentials: "include",
          }
        )

        const result = await response.json()

        if (result.success) {
          setBugReports(result.data?.bugReports || [])
          setPagination(
            result.data?.pagination || { current: 1, pages: 1, total: 0 }
          )
          console.log(
            "Fetched bug reports:",
            (result.data?.bugReports || []).length
          )
        } else {
          console.error("Failed to fetch bug reports:", result.message)
          setBugReports([])
          toast.error(result.message || "Failed to fetch bug reports")
        }
      } catch (error) {
        console.error("Error fetching bug reports:", error)
        toast.error("Failed to fetch bug reports")
      } finally {
        setLoading(false)
      }
    },
    [API_BASE_URL, filters]
  )

  const fetchStats = useCallback(async () => {
    try {
      const adminToken = getAdminToken()

      if (!adminToken) {
        console.error("No admin token found for stats")
        return
      }

      const response = await fetch(`${API_BASE_URL}/api/bug-reports/stats`, {
        headers: {
          Authorization: `Bearer ${adminToken}`,
        },
        credentials: "include",
      })

      const result = await response.json()

      if (result.success) {
        setStats(result.data)
        console.log("Fetched bug report stats:", result.data)
      } else {
        console.error("Failed to fetch stats:", result.message)
      }
    } catch (error) {
      console.error("Error fetching stats:", error)
    }
  }, [API_BASE_URL])

  useEffect(() => {
    fetchBugReports()
    fetchStats()
  }, [fetchBugReports, fetchStats])

  const handleAction = async (
    reportId: string,
    action: "approve" | "reject" | "resolve" | "close",
    notes?: string
  ) => {
    try {
      setActionLoading(action)
      const adminToken = getAdminToken()

      if (!adminToken) {
        console.error("No admin token found for action")
        setActionLoading(null)
        return
      }

      const response = await fetch(
        `${API_BASE_URL}/api/bug-reports/admin/${reportId}/${action}`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${adminToken}`,
          },
          credentials: "include",
          body: JSON.stringify({ adminNotes: notes }),
        }
      )

      const result = await response.json()

      if (result.success) {
        toast.success(`Bug report ${action}d successfully`)
        fetchBugReports(pagination.current)
        fetchStats()
        setSelectedReport(null)
        setAdminNotes("")
      } else {
        toast.error(result.message || `Failed to ${action} bug report`)
      }
    } catch (error) {
      console.error(`Error ${action}ing bug report:`, error)
      toast.error(`Failed to ${action} bug report`)
    } finally {
      setActionLoading(null)
    }
  }

  const handleDelete = async (reportId: string) => {
    if (
      !confirm(
        "Are you sure you want to delete this bug report? This action cannot be undone."
      )
    ) {
      return
    }

    try {
      setActionLoading("delete")
      const adminToken = getAdminToken()

      if (!adminToken) {
        console.error("No admin token found for delete")
        setActionLoading(null)
        return
      }

      const response = await fetch(
        `${API_BASE_URL}/api/bug-reports/admin/${reportId}`,
        {
          method: "DELETE",
          headers: {
            Authorization: `Bearer ${adminToken}`,
          },
          credentials: "include",
        }
      )

      const result = await response.json()

      if (result.success) {
        toast.success("Bug report deleted successfully")
        fetchBugReports(pagination.current)
        fetchStats()
        setSelectedReport(null)
      } else {
        toast.error(result.message || "Failed to delete bug report")
      }
    } catch (error) {
      console.error("Error deleting bug report:", error)
      toast.error("Failed to delete bug report")
    } finally {
      setActionLoading(null)
    }
  }

  const handleStatusUpdate = async (
    reportId: string,
    status: BugReportStatus
  ) => {
    try {
      setActionLoading("status-update")
      const adminToken = getAdminToken()

      if (!adminToken) {
        console.error("No admin token found for status update")
        setActionLoading(null)
        return
      }

      const response = await fetch(
        `${API_BASE_URL}/api/bug-reports/admin/${reportId}/status`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${adminToken}`,
          },
          credentials: "include",
          body: JSON.stringify({ status, adminNotes }),
        }
      )

      const result = await response.json()

      if (result.success) {
        toast.success("Status updated successfully")
        fetchBugReports(pagination.current)
        fetchStats()
        setEditingStatus(null)
        setNewStatus("pending")
        // Update selected report if it's the same one
        if (selectedReport && selectedReport._id === reportId) {
          setSelectedReport({ ...selectedReport, status })
        }
      } else {
        toast.error(result.message || "Failed to update status")
      }
    } catch (error) {
      console.error("Error updating status:", error)
      toast.error("Failed to update status")
    } finally {
      setActionLoading(null)
    }
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case "pending":
        return "bg-yellow-100 text-yellow-800"
      case "approved":
        return "bg-blue-100 text-blue-800"
      case "in_progress":
        return "bg-purple-100 text-purple-800"
      case "resolved":
        return "bg-green-100 text-green-800"
      case "closed":
        return "bg-gray-100 text-gray-800"
      case "rejected":
        return "bg-red-100 text-red-800"
      default:
        return "bg-gray-100 text-gray-800"
    }
  }

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case "low":
        return "bg-green-100 text-green-800"
      case "medium":
        return "bg-yellow-100 text-yellow-800"
      case "high":
        return "bg-orange-100 text-orange-800"
      case "critical":
        return "bg-red-100 text-red-800"
      default:
        return "bg-gray-100 text-gray-800"
    }
  }

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "pending":
        return <Clock className="h-4 w-4" />
      case "approved":
        return <CheckCircle className="h-4 w-4" />
      case "in_progress":
        return <AlertTriangle className="h-4 w-4" />
      case "resolved":
        return <CheckCircle className="h-4 w-4" />
      case "closed":
        return <XCircle className="h-4 w-4" />
      case "rejected":
        return <XCircle className="h-4 w-4" />
      default:
        return <Bug className="h-4 w-4" />
    }
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    })
  }

  const filteredReports = (bugReports || []).filter((report) => {
    if (filters.search) {
      const searchLower = filters.search.toLowerCase()
      return (
        report.title.toLowerCase().includes(searchLower) ||
        report.description.toLowerCase().includes(searchLower) ||
        (report.userId?.username &&
          report.userId.username.toLowerCase().includes(searchLower))
      )
    }
    return true
  })

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Bug className="h-6 w-6 text-red-500" />
          <h2 className="text-2xl font-bold">Bug Report Management</h2>
        </div>
      </div>

      {/* Stats Cards */}
      {stats && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card>
            <CardContent className="pt-6">
              <div className="text-2xl font-bold">{stats.total}</div>
              <p className="text-xs text-muted-foreground">Total Reports</p>
            </CardContent>
          </Card>

          {stats.byStatus.map((stat) => (
            <Card key={stat._id}>
              <CardContent className="pt-6">
                <div className="flex items-center gap-2">
                  {getStatusIcon(stat._id)}
                  <div>
                    <div className="text-2xl font-bold">{stat.count}</div>
                    <p className="text-xs text-muted-foreground capitalize">
                      {stat._id}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Filters */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Filter className="h-5 w-5" />
            Filters
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="space-y-2">
              <Label>Search</Label>
              <div className="relative">
                <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search reports..."
                  value={filters.search}
                  onChange={(e) =>
                    setFilters((prev) => ({ ...prev, search: e.target.value }))
                  }
                  className="pl-8"
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label>Status</Label>
              <Select
                value={filters.status}
                onValueChange={(value) =>
                  setFilters((prev) => ({ ...prev, status: value }))
                }
              >
                <SelectTrigger>
                  <SelectValue placeholder="All statuses" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All statuses</SelectItem>
                  <SelectItem value="pending">Pending</SelectItem>
                  <SelectItem value="approved">Approved</SelectItem>
                  <SelectItem value="in_progress">In Progress</SelectItem>
                  <SelectItem value="resolved">Resolved</SelectItem>
                  <SelectItem value="closed">Closed</SelectItem>
                  <SelectItem value="rejected">Rejected</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Priority</Label>
              <Select
                value={filters.priority}
                onValueChange={(value) =>
                  setFilters((prev) => ({ ...prev, priority: value }))
                }
              >
                <SelectTrigger>
                  <SelectValue placeholder="All priorities" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All priorities</SelectItem>
                  <SelectItem value="low">Low</SelectItem>
                  <SelectItem value="medium">Medium</SelectItem>
                  <SelectItem value="high">High</SelectItem>
                  <SelectItem value="critical">Critical</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Category</Label>
              <Select
                value={filters.category}
                onValueChange={(value) =>
                  setFilters((prev) => ({ ...prev, category: value }))
                }
              >
                <SelectTrigger>
                  <SelectValue placeholder="All categories" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All categories</SelectItem>
                  <SelectItem value="ui">UI/Design</SelectItem>
                  <SelectItem value="functionality">Functionality</SelectItem>
                  <SelectItem value="performance">Performance</SelectItem>
                  <SelectItem value="security">Security</SelectItem>
                  <SelectItem value="other">Other</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Bug Reports Table */}
      <Card>
        <CardHeader>
          <CardTitle>Bug Reports</CardTitle>
          <CardDescription>
            Manage and track bug reports from users
          </CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="text-center py-8">Loading bug reports...</div>
          ) : filteredReports.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              No bug reports found
            </div>
          ) : (
            <div className="space-y-4">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Title</TableHead>
                    <TableHead>Reporter</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Priority</TableHead>
                    <TableHead>Category</TableHead>
                    <TableHead>Created</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredReports.map((report) => (
                    <TableRow key={report._id}>
                      <TableCell>
                        <div className="space-y-1">
                          <p className="font-medium">{report.title}</p>
                          <p className="text-sm text-muted-foreground truncate max-w-xs">
                            {report.description}
                          </p>
                          {report.githubIssueUrl && (
                            <div className="flex items-center gap-1">
                              <Github className="h-3 w-3" />
                              <a
                                href={report.githubIssueUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-xs text-blue-600 hover:underline"
                              >
                                #{report.githubIssueNumber}
                              </a>
                            </div>
                          )}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          {report.userId?.avatar ? (
                            <Image
                              src={report.userId.avatar}
                              alt={report.userId.username || "User"}
                              width={24}
                              height={24}
                              className="h-6 w-6 rounded-full"
                              unoptimized
                            />
                          ) : (
                            <div className="h-6 w-6 rounded-full bg-gray-300 flex items-center justify-center">
                              <span className="text-xs text-gray-600">
                                {report.userId?.username
                                  ?.charAt(0)
                                  ?.toUpperCase() || "U"}
                              </span>
                            </div>
                          )}
                          <span className="text-sm">
                            {report.userId?.username || "Unknown User"}
                          </span>
                        </div>
                      </TableCell>
                      <TableCell>
                        {editingStatus === report._id ? (
                          <div className="flex items-center gap-2">
                            <Select
                              value={newStatus}
                              onValueChange={(value) =>
                                setNewStatus(value as BugReportStatus)
                              }
                            >
                              <SelectTrigger className="w-32">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="pending">Pending</SelectItem>
                                <SelectItem value="approved">
                                  Approved
                                </SelectItem>
                                <SelectItem value="in_progress">
                                  In Progress
                                </SelectItem>
                                <SelectItem value="resolved">
                                  Resolved
                                </SelectItem>
                                <SelectItem value="closed">Closed</SelectItem>
                                <SelectItem value="rejected">
                                  Rejected
                                </SelectItem>
                              </SelectContent>
                            </Select>
                            <Button
                              size="sm"
                              onClick={() =>
                                handleStatusUpdate(report._id, newStatus)
                              }
                              disabled={
                                !newStatus || actionLoading === "status-update"
                              }
                            >
                              {actionLoading === "status-update" ? "..." : "✓"}
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => {
                                setEditingStatus(null)
                                setNewStatus("pending")
                              }}
                            >
                              ✕
                            </Button>
                          </div>
                        ) : (
                          <div className="flex items-center gap-2">
                            <Badge className={getStatusColor(report.status)}>
                              {getStatusIcon(report.status)}
                              <span className="ml-1 capitalize">
                                {report.status.replace("_", " ")}
                              </span>
                            </Badge>
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => {
                                setEditingStatus(report._id)
                                setNewStatus(report.status)
                              }}
                              className="h-6 w-6 p-0"
                            >
                              <Edit className="h-3 w-3" />
                            </Button>
                          </div>
                        )}
                      </TableCell>
                      <TableCell>
                        <Badge className={getPriorityColor(report.priority)}>
                          {report.priority}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline" className="capitalize">
                          {report.category}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <div className="text-sm">
                          <div>{formatDate(report.createdAt)}</div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <Dialog>
                            <DialogTrigger asChild>
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => setSelectedReport(report)}
                              >
                                <Eye className="h-4 w-4" />
                              </Button>
                            </DialogTrigger>
                            <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
                              <DialogHeader>
                                <DialogTitle className="flex items-center gap-2">
                                  <Bug className="h-5 w-5" />
                                  {report.title}
                                </DialogTitle>
                                <DialogDescription>
                                  Bug report details and management actions
                                </DialogDescription>
                              </DialogHeader>

                              {selectedReport && (
                                <div className="space-y-6">
                                  {/* Report Info */}
                                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <div className="space-y-2">
                                      <Label>Reporter</Label>
                                      <div className="flex items-center gap-2">
                                        {selectedReport.userId?.avatar ? (
                                          <Image
                                            src={selectedReport.userId.avatar}
                                            alt={
                                              selectedReport.userId.username ||
                                              "User"
                                            }
                                            width={32}
                                            height={32}
                                            className="h-8 w-8 rounded-full"
                                            unoptimized
                                          />
                                        ) : (
                                          <div className="h-8 w-8 rounded-full bg-gray-300 flex items-center justify-center">
                                            <span className="text-sm text-gray-600">
                                              {selectedReport.userId?.username
                                                ?.charAt(0)
                                                ?.toUpperCase() || "U"}
                                            </span>
                                          </div>
                                        )}
                                        <div>
                                          <p className="font-medium">
                                            {selectedReport.userId?.username ||
                                              "Unknown User"}
                                          </p>
                                          <p className="text-sm text-muted-foreground">
                                            {selectedReport.userId?.email ||
                                              "No email"}
                                          </p>
                                        </div>
                                      </div>
                                    </div>

                                    <div className="space-y-2">
                                      <Label>Status & Priority</Label>
                                      <div className="flex gap-2">
                                        <Badge
                                          className={getStatusColor(
                                            selectedReport.status
                                          )}
                                        >
                                          {selectedReport.status.replace(
                                            "_",
                                            " "
                                          )}
                                        </Badge>
                                        <Badge
                                          className={getPriorityColor(
                                            selectedReport.priority
                                          )}
                                        >
                                          {selectedReport.priority}
                                        </Badge>
                                        <Badge variant="outline">
                                          {selectedReport.category}
                                        </Badge>
                                      </div>
                                    </div>
                                  </div>

                                  <Separator />

                                  {/* Description */}
                                  <div className="space-y-2">
                                    <Label>Description</Label>
                                    <p className="text-sm bg-muted p-3 rounded">
                                      {selectedReport.description}
                                    </p>
                                  </div>

                                  {/* Steps to Reproduce */}
                                  {selectedReport.stepsToReproduce && (
                                    <div className="space-y-2">
                                      <Label>Steps to Reproduce</Label>
                                      <p className="text-sm bg-muted p-3 rounded whitespace-pre-wrap">
                                        {selectedReport.stepsToReproduce}
                                      </p>
                                    </div>
                                  )}

                                  {/* Expected vs Actual */}
                                  {(selectedReport.expectedBehavior ||
                                    selectedReport.actualBehavior) && (
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                      {selectedReport.expectedBehavior && (
                                        <div className="space-y-2">
                                          <Label>Expected Behavior</Label>
                                          <p className="text-sm bg-muted p-3 rounded">
                                            {selectedReport.expectedBehavior}
                                          </p>
                                        </div>
                                      )}
                                      {selectedReport.actualBehavior && (
                                        <div className="space-y-2">
                                          <Label>Actual Behavior</Label>
                                          <p className="text-sm bg-muted p-3 rounded">
                                            {selectedReport.actualBehavior}
                                          </p>
                                        </div>
                                      )}
                                    </div>
                                  )}

                                  {/* System Info */}
                                  {(selectedReport.browserInfo ||
                                    selectedReport.osInfo) && (
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                      {selectedReport.browserInfo && (
                                        <div className="space-y-2">
                                          <Label>Browser</Label>
                                          <p className="text-sm">
                                            {selectedReport.browserInfo}
                                          </p>
                                        </div>
                                      )}
                                      {selectedReport.osInfo && (
                                        <div className="space-y-2">
                                          <Label>Operating System</Label>
                                          <p className="text-sm">
                                            {selectedReport.osInfo}
                                          </p>
                                        </div>
                                      )}
                                    </div>
                                  )}

                                  {/* GitHub Issue */}
                                  {selectedReport.githubIssueUrl && (
                                    <div className="space-y-2">
                                      <Label>GitHub Issue</Label>
                                      <a
                                        href={selectedReport.githubIssueUrl}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="flex items-center gap-2 text-blue-600 hover:underline"
                                      >
                                        <Github className="h-4 w-4" />
                                        Issue #
                                        {selectedReport.githubIssueNumber}
                                        <ExternalLink className="h-3 w-3" />
                                      </a>
                                    </div>
                                  )}

                                  {/* Admin Notes */}
                                  {selectedReport.adminNotes && (
                                    <div className="space-y-2">
                                      <Label>Admin Notes</Label>
                                      <p className="text-sm bg-muted p-3 rounded">
                                        {selectedReport.adminNotes}
                                      </p>
                                    </div>
                                  )}

                                  <Separator />

                                  {/* Status Update */}
                                  <div className="space-y-4">
                                    <Label>Update Status</Label>
                                    <div className="flex items-center gap-4">
                                      <Select
                                        value={selectedReport.status}
                                        onValueChange={(value) =>
                                          handleStatusUpdate(
                                            selectedReport._id,
                                            value as BugReportStatus
                                          )
                                        }
                                      >
                                        <SelectTrigger className="w-48">
                                          <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent>
                                          <SelectItem value="pending">
                                            Pending
                                          </SelectItem>
                                          <SelectItem value="approved">
                                            Approved
                                          </SelectItem>
                                          <SelectItem value="in_progress">
                                            In Progress
                                          </SelectItem>
                                          <SelectItem value="resolved">
                                            Resolved
                                          </SelectItem>
                                          <SelectItem value="closed">
                                            Closed
                                          </SelectItem>
                                          <SelectItem value="rejected">
                                            Rejected
                                          </SelectItem>
                                        </SelectContent>
                                      </Select>

                                      <Button
                                        variant="destructive"
                                        onClick={() =>
                                          handleDelete(selectedReport._id)
                                        }
                                        disabled={actionLoading === "delete"}
                                      >
                                        {actionLoading === "delete" ? (
                                          "Deleting..."
                                        ) : (
                                          <>
                                            <Trash2 className="h-4 w-4 mr-2" />
                                            Delete Report
                                          </>
                                        )}
                                      </Button>
                                    </div>
                                  </div>

                                  <Separator />

                                  {/* Admin Actions */}
                                  <div className="space-y-4">
                                    <Label>Admin Notes (for actions)</Label>
                                    <Textarea
                                      placeholder="Add notes about this action..."
                                      value={adminNotes}
                                      onChange={(e) =>
                                        setAdminNotes(e.target.value)
                                      }
                                      rows={3}
                                    />

                                    <div className="flex flex-wrap gap-2">
                                      {selectedReport.status === "pending" && (
                                        <>
                                          <Button
                                            onClick={() =>
                                              handleAction(
                                                selectedReport._id,
                                                "approve",
                                                adminNotes
                                              )
                                            }
                                            disabled={
                                              actionLoading === "approve"
                                            }
                                            className="bg-green-600 hover:bg-green-700"
                                          >
                                            {actionLoading === "approve"
                                              ? "Approving..."
                                              : "Approve & Create GitHub Issue"}
                                          </Button>
                                          <Button
                                            variant="destructive"
                                            onClick={() =>
                                              handleAction(
                                                selectedReport._id,
                                                "reject",
                                                adminNotes
                                              )
                                            }
                                            disabled={
                                              actionLoading === "reject"
                                            }
                                          >
                                            {actionLoading === "reject"
                                              ? "Rejecting..."
                                              : "Reject"}
                                          </Button>
                                        </>
                                      )}

                                      {["approved", "in_progress"].includes(
                                        selectedReport.status
                                      ) && (
                                        <Button
                                          onClick={() =>
                                            handleAction(
                                              selectedReport._id,
                                              "resolve",
                                              adminNotes
                                            )
                                          }
                                          disabled={actionLoading === "resolve"}
                                          className="bg-blue-600 hover:bg-blue-700"
                                        >
                                          {actionLoading === "resolve"
                                            ? "Resolving..."
                                            : "Mark as Resolved"}
                                        </Button>
                                      )}

                                      {!["closed", "rejected"].includes(
                                        selectedReport.status
                                      ) && (
                                        <Button
                                          variant="outline"
                                          onClick={() =>
                                            handleAction(
                                              selectedReport._id,
                                              "close",
                                              adminNotes
                                            )
                                          }
                                          disabled={actionLoading === "close"}
                                        >
                                          {actionLoading === "close"
                                            ? "Closing..."
                                            : "Close"}
                                        </Button>
                                      )}
                                    </div>
                                  </div>

                                  {/* Timestamps */}
                                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm text-muted-foreground">
                                    <div>
                                      <p className="font-medium">Created</p>
                                      <p>
                                        {formatDate(selectedReport.createdAt)}
                                      </p>
                                    </div>
                                    {selectedReport.approvedAt && (
                                      <div>
                                        <p className="font-medium">Approved</p>
                                        <p>
                                          {formatDate(
                                            selectedReport.approvedAt
                                          )}
                                        </p>
                                      </div>
                                    )}
                                    {selectedReport.resolvedAt && (
                                      <div>
                                        <p className="font-medium">Resolved</p>
                                        <p>
                                          {formatDate(
                                            selectedReport.resolvedAt
                                          )}
                                        </p>
                                      </div>
                                    )}
                                    {selectedReport.closedAt && (
                                      <div>
                                        <p className="font-medium">Closed</p>
                                        <p>
                                          {formatDate(selectedReport.closedAt)}
                                        </p>
                                      </div>
                                    )}
                                  </div>
                                </div>
                              )}
                            </DialogContent>
                          </Dialog>

                          <Button
                            variant="destructive"
                            size="sm"
                            onClick={() => handleDelete(report._id)}
                            disabled={actionLoading === "delete"}
                          >
                            {actionLoading === "delete" ? (
                              "..."
                            ) : (
                              <Trash2 className="h-4 w-4" />
                            )}
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>

              {/* Pagination */}
              {pagination.pages > 1 && (
                <div className="flex items-center justify-between">
                  <p className="text-sm text-muted-foreground">
                    Page {pagination.current} of {pagination.pages} (
                    {pagination.total} total)
                  </p>
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={pagination.current === 1}
                      onClick={() => fetchBugReports(pagination.current - 1)}
                    >
                      Previous
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={pagination.current === pagination.pages}
                      onClick={() => fetchBugReports(pagination.current + 1)}
                    >
                      Next
                    </Button>
                  </div>
                </div>
              )}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
