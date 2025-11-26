"use client"

import { useEffect, useState, useRef, useCallback } from "react"
import { useRouter } from "next/navigation"
import { useAdminInactivity } from "@/hooks/useAdminInactivity"
import {
  fetchAdminUsers,
  fetchAdminUserDetail,
  updateAdminUser,
  updateAdminUserSubscription,
  deleteAdminUser,
  AdminUser,
  fetchAdminSuggestions,
  fetchAdminShowcaseProjects,
  AuthError,
} from "@/lib/api"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Badge } from "@/components/ui/badge"
import {
  Search,
  Edit,
  Trash2,
  Eye,
  ChevronLeft,
  ChevronRight,
  Settings,
  Crown,
  XCircle,
} from "lucide-react"
import Image from "next/image"
import { AdminSidebar } from "@/components/admin/AdminSidebar"

export default function AdminUsersPage() {
  const router = useRouter()
  const [users, setUsers] = useState<AdminUser[]>([])
  const [loading, setLoading] = useState(true)
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [search, setSearch] = useState("")
  const [provider, setProvider] = useState<string>("")
  const [selectedUser, setSelectedUser] = useState<AdminUser | null>(null)
  const [userDetail, setUserDetail] = useState<{
    user: {
      username: string
      email: string
      isEmailVerified?: boolean
    }
    stats: {
      sessionsCount: number
      wishlistCount: number
      emailAlertsCount: number
    }
  } | null>(null)
  const [editDialogOpen, setEditDialogOpen] = useState(false)
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false)
  const [subscriptionDialogOpen, setSubscriptionDialogOpen] = useState(false)
  const [deleteConfirmation, setDeleteConfirmation] = useState("")
  const [editForm, setEditForm] = useState({
    username: "",
    email: "",
    isEmailVerified: false,
  })
  const [loadingUserDetail, setLoadingUserDetail] = useState(false)
  const [adminToken, setAdminToken] = useState<string | null>(null)
  // Request token to prevent race conditions in async operations
  const loadUserDetailTokenRef = useRef(0)
  const updateUserTokenRef = useRef(0)
  const deleteUserTokenRef = useRef(0)
  const [pendingCount, setPendingCount] = useState(0)
  const [pendingShowcaseCount, setPendingShowcaseCount] = useState(0)

  // Monitor inactivity - logout after 10 seconds of no activity
  useAdminInactivity()

  useEffect(() => {
    const token = localStorage.getItem("admin_token")
    if (!token) {
      router.push("/pgpnsn/login")
      return
    }
    setAdminToken(token)
  }, [router])

  const loadPendingCounts = useCallback(async () => {
    if (!adminToken) return
    try {
      const [suggestionsData, showcaseData] = await Promise.all([
        fetchAdminSuggestions(adminToken, "pending").catch(() => ({
          suggestions: [],
        })),
        fetchAdminShowcaseProjects(adminToken).catch(() => ({ projects: [] })),
      ])
      setPendingCount(suggestionsData.suggestions.length)
      const pendingProjects = showcaseData.projects.filter(
        (p: { status: string; revisionCount?: number }) =>
          p.status === "pending" && (p.revisionCount || 0) === 0
      )
      setPendingShowcaseCount(pendingProjects.length)
    } catch (err) {
      console.error("Error loading pending counts:", err)
    }
  }, [adminToken])

  const loadUsers = useCallback(async () => {
    if (!adminToken) return
    try {
      setLoading(true)
      const data = await fetchAdminUsers(
        adminToken,
        page,
        50,
        search || undefined,
        provider || undefined
      )
      setUsers(data.users)
      setTotalPages(data.pagination.pages)
    } catch (err: unknown) {
      console.error("Error loading users:", err)

      // Check for authentication/authorization errors using structured error handling
      interface ErrorWithStatus extends Error {
        status?: number
        statusCode?: number
      }
      const errorWithStatus = err as ErrorWithStatus
      const isAuthError =
        err instanceof AuthError ||
        (err instanceof Error &&
          typeof errorWithStatus.status === "number" &&
          (errorWithStatus.status === 401 || errorWithStatus.status === 403)) ||
        (err instanceof Error &&
          typeof errorWithStatus.statusCode === "number" &&
          (errorWithStatus.statusCode === 401 ||
            errorWithStatus.statusCode === 403))

      if (isAuthError) {
        localStorage.removeItem("admin_token")
        localStorage.removeItem("admin_user")
        router.push("/pgpnsn/login")
      }
    } finally {
      setLoading(false)
    }
  }, [adminToken, page, search, provider, router])

  useEffect(() => {
    if (!adminToken) return
    loadUsers()
    loadPendingCounts()
  }, [adminToken, page, search, provider, loadUsers, loadPendingCounts])

  // Helper to open edit dialog with immediate data seeding
  const handleOpenEditDialog = (user: AdminUser) => {
    // Increment request token before setting state to prevent race conditions
    loadUserDetailTokenRef.current += 1
    const currentToken = loadUserDetailTokenRef.current

    setSelectedUser(user)
    // Immediately seed form with available data from the row
    setEditForm({
      username: user.username,
      email: user.email,
      isEmailVerified: user.isEmailVerified || false,
    })
    setUserDetail(null) // Clear previous detail
    setLoadingUserDetail(true)
    setEditDialogOpen(true)
    // Load full detail asynchronously
    loadUserDetail(user._id, currentToken)
  }

  const loadUserDetail = async (userId: string, requestToken: number) => {
    if (!adminToken) return
    try {
      setLoadingUserDetail(true)
      const detail = await fetchAdminUserDetail(adminToken, userId)

      // Only update state if this is still the latest request
      if (requestToken === loadUserDetailTokenRef.current) {
        setUserDetail(detail)
        setEditForm({
          username: detail.user.username,
          email: detail.user.email,
          isEmailVerified: detail.user.isEmailVerified || false,
        })
      }
    } catch (err: unknown) {
      // Only show error if this is still the latest request
      if (requestToken === loadUserDetailTokenRef.current) {
        console.error("Error loading user detail:", err)
        const errorMessage =
          err instanceof Error ? err.message : "Failed to load user details"
        alert(errorMessage)
      }
    } finally {
      // Only update loading state if this is still the latest request
      if (requestToken === loadUserDetailTokenRef.current) {
        setLoadingUserDetail(false)
      }
    }
  }

  const handleUpdateUser = async () => {
    if (!selectedUser || !adminToken || loadingUserDetail) return

    // Increment request token to prevent race conditions
    updateUserTokenRef.current += 1
    const currentToken = updateUserTokenRef.current
    const userId = selectedUser._id

    try {
      await updateAdminUser(adminToken, userId, editForm)

      // Only update state if this is still the latest request
      if (currentToken === updateUserTokenRef.current) {
        setEditDialogOpen(false)
        loadUsers()
        alert("User updated successfully")
      }
    } catch (err: unknown) {
      // Only show error if this is still the latest request
      if (currentToken === updateUserTokenRef.current) {
        console.error("Error updating user:", err)
        const errorMessage =
          err instanceof Error ? err.message : "Failed to update user"
        alert(errorMessage)
      }
    }
  }

  const handleDeleteUser = async (hardDelete: boolean = false) => {
    if (!selectedUser || !adminToken) return

    // Require confirmation for hard delete
    if (hardDelete && deleteConfirmation !== selectedUser.username) {
      alert("Please type the username to confirm hard delete")
      return
    }

    // Increment request token to prevent race conditions
    deleteUserTokenRef.current += 1
    const currentToken = deleteUserTokenRef.current
    const userId = selectedUser._id

    try {
      await deleteAdminUser(adminToken, userId, hardDelete)

      // Only update state if this is still the latest request
      if (currentToken === deleteUserTokenRef.current) {
        setDeleteDialogOpen(false)
        setDeleteConfirmation("") // Reset confirmation
        loadUsers()
        alert("User deleted successfully")
      }
    } catch (err: unknown) {
      // Only show error if this is still the latest request
      if (currentToken === deleteUserTokenRef.current) {
        console.error("Error deleting user:", err)
        const errorMessage =
          err instanceof Error ? err.message : "Failed to delete user"
        alert(errorMessage)
      }
    }
  }

  const handleUpdateSubscription = async (
    action: "cancel" | "change_plan",
    planType?: "pro" | "premium" | "free"
  ) => {
    if (!selectedUser || !adminToken) return

    try {
      const subscription =
        action === "cancel"
          ? { subscriptionPlan: null, subscriptionExpiresAt: null }
          : {
              subscriptionPlan: planType === "free" ? null : planType,
              subscriptionExpiresAt:
                planType === "free"
                  ? null
                  : new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30 days from now
            }
      await updateAdminUserSubscription(
        adminToken,
        selectedUser._id,
        subscription
      )
      setSubscriptionDialogOpen(false)
      loadUsers()
      alert(
        action === "cancel"
          ? "Subscription cancelled successfully"
          : `Subscription changed to ${planType} successfully`
      )
    } catch (err: unknown) {
      console.error("Error updating subscription:", err)
      const errorMessage =
        err instanceof Error ? err.message : "Failed to update subscription"
      alert(errorMessage)
    }
  }

  return (
    <div className="flex min-h-screen bg-[#0A0416]">
      <AdminSidebar
        pendingCount={pendingCount}
        pendingShowcaseCount={pendingShowcaseCount}
      />

      <div className="flex-1 overflow-auto ml-64">
        {loading && users.length === 0 ? (
          <div className="min-h-screen flex items-center justify-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#b026ff]"></div>
          </div>
        ) : (
          <div className="max-w-[1600px] mx-auto px-6 py-8">
            {/* Header */}
            <div className="mb-8 pb-6 border-b border-white/5">
              <div className="flex items-center justify-between">
                <div>
                  <h1 className="text-3xl font-bold bg-gradient-to-r from-white to-white/60 bg-clip-text text-transparent mb-2">
                    User Management
                  </h1>
                  <p className="text-white/50 text-sm">
                    View and manage all registered users
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => router.push("/pgpnsn/settings")}
                  aria-label="Open settings"
                  className="p-2.5 rounded-xl bg-gradient-to-br from-white/5 to-white/[0.02] border border-white/10 text-white/60 hover:text-white hover:bg-white/10 transition-all"
                >
                  <Settings className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Filters */}
            <div className="mb-6 flex gap-4">
              <div className="flex-1 relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-white/40 w-4 h-4" />
                <Input
                  placeholder="Search by username or email..."
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value)
                    setPage(1)
                  }}
                  className="pl-10 bg-[#1A1528]/60 border-white/5 text-white placeholder:text-white/20 focus:border-[#b026ff]/50 focus:ring-[#b026ff]/20 h-12 rounded-xl backdrop-blur-xl"
                />
              </div>
              <select
                value={provider}
                onChange={(e) => {
                  setProvider(e.target.value)
                  setPage(1)
                }}
                className="px-4 py-2 bg-[#1A1528]/60 border border-white/5 rounded-xl text-white/80 focus:outline-none focus:border-[#b026ff]/50 backdrop-blur-xl h-12 min-w-[150px]"
              >
                <option value="" className="bg-[#1A1528]">
                  All Providers
                </option>
                <option value="github" className="bg-[#1A1528]">
                  GitHub
                </option>
                <option value="google" className="bg-[#1A1528]">
                  Google
                </option>
                <option value="local" className="bg-[#1A1528]">
                  Local
                </option>
              </select>
            </div>

            {/* Users Table */}
            <div className="rounded-3xl bg-[#1A1528]/60 backdrop-blur-xl border border-white/5 overflow-hidden">
              <div className="p-6 border-b border-white/5">
                <h2 className="text-lg font-semibold text-white">Users</h2>
                <p className="text-sm text-white/40">
                  {users.length} user(s) found
                </p>
              </div>

              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow className="border-white/5 hover:bg-white/5">
                      <TableHead className="text-xs font-medium text-white/40 uppercase tracking-wider pl-6">
                        User
                      </TableHead>
                      <TableHead className="text-xs font-medium text-white/40 uppercase tracking-wider">
                        Email
                      </TableHead>
                      <TableHead className="text-xs font-medium text-white/40 uppercase tracking-wider">
                        Provider
                      </TableHead>
                      <TableHead className="text-xs font-medium text-white/40 uppercase tracking-wider">
                        Subscription
                      </TableHead>
                      <TableHead className="text-xs font-medium text-white/40 uppercase tracking-wider">
                        Verified
                      </TableHead>
                      <TableHead className="text-xs font-medium text-white/40 uppercase tracking-wider">
                        Created
                      </TableHead>
                      <TableHead className="text-xs font-medium text-white/40 uppercase tracking-wider text-right pr-6">
                        Actions
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {users.map((user) => (
                      <TableRow
                        key={user._id}
                        className="border-white/5 hover:bg-white/5 transition-colors"
                      >
                        <TableCell className="pl-6">
                          <div className="flex items-center gap-3">
                            <div className="relative w-10 h-10 rounded-full overflow-hidden ring-2 ring-white/10">
                              <Image
                                src={user.avatar || "/logo.png"}
                                alt={user.username}
                                fill
                                className="object-cover"
                                unoptimized
                              />
                            </div>
                            <span className="text-white font-medium">
                              {user.username}
                            </span>
                          </div>
                        </TableCell>
                        <TableCell className="text-white/60">
                          {user.email}
                        </TableCell>
                        <TableCell>
                          <Badge
                            variant="secondary"
                            className={`
                          ${user.provider === "github" ? "bg-gray-500/10 text-gray-400" : ""}
                          ${user.provider === "google" ? "bg-rose-500/10 text-rose-400" : ""}
                          ${user.provider === "local" ? "bg-blue-500/10 text-blue-400" : ""}
                          border-0
                        `}
                          >
                            {user.provider}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          {user.subscriptionPlan ? (
                            <div className="flex items-center gap-2">
                              <Badge
                                variant="secondary"
                                className={
                                  user.subscriptionPlan === "premium"
                                    ? "bg-purple-500/10 text-purple-400 border-0"
                                    : "bg-blue-500/10 text-blue-400 border-0"
                                }
                              >
                                {user.subscriptionPlan === "premium" ? (
                                  <Crown className="w-3 h-3 mr-1" />
                                ) : null}
                                {user.subscriptionPlan.charAt(0).toUpperCase() +
                                  user.subscriptionPlan.slice(1)}
                              </Badge>
                              {user.subscriptionExpiresAt &&
                              new Date(user.subscriptionExpiresAt) >
                                new Date() ? (
                                <span className="text-xs text-white/40">
                                  {new Date(
                                    user.subscriptionExpiresAt
                                  ).toLocaleDateString()}
                                </span>
                              ) : null}
                            </div>
                          ) : (
                            <Badge
                              variant="secondary"
                              className="bg-gray-500/10 text-gray-400 border-0"
                            >
                              Free
                            </Badge>
                          )}
                        </TableCell>
                        <TableCell>
                          {user.isEmailVerified ? (
                            <Badge
                              variant="secondary"
                              className="bg-emerald-500/10 text-emerald-400 border-0"
                            >
                              Verified
                            </Badge>
                          ) : (
                            <Badge
                              variant="secondary"
                              className="bg-amber-500/10 text-amber-400 border-0"
                            >
                              Unverified
                            </Badge>
                          )}
                        </TableCell>
                        <TableCell className="text-white/40 text-sm">
                          {new Date(user.createdAt).toLocaleDateString()}
                        </TableCell>
                        <TableCell className="text-right pr-6">
                          <div className="flex gap-1 justify-end">
                            <Button
                              size="icon"
                              variant="ghost"
                              onClick={() => handleOpenEditDialog(user)}
                              className="h-8 w-8 text-white/40 hover:text-white hover:bg-white/10"
                            >
                              <Eye className="w-4 h-4" />
                            </Button>
                            <Button
                              size="icon"
                              variant="ghost"
                              onClick={() => handleOpenEditDialog(user)}
                              className="h-8 w-8 text-white/40 hover:text-white hover:bg-white/10"
                            >
                              <Edit className="w-4 h-4" />
                            </Button>
                            <Button
                              size="icon"
                              variant="ghost"
                              onClick={() => {
                                setSelectedUser(user)
                                setSubscriptionDialogOpen(true)
                              }}
                              className="h-8 w-8 text-white/40 hover:text-purple-400 hover:bg-purple-500/10"
                              title="Manage Subscription"
                            >
                              <Crown className="w-4 h-4" />
                            </Button>
                            <Button
                              size="icon"
                              variant="ghost"
                              onClick={() => {
                                setSelectedUser(user)
                                setDeleteDialogOpen(true)
                              }}
                              className="h-8 w-8 text-white/40 hover:text-rose-400 hover:bg-rose-500/10"
                            >
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>

              {/* Pagination */}
              <div className="flex items-center justify-between p-6 border-t border-white/5">
                <p className="text-white/40 text-sm">
                  Page {page} of {totalPages}
                </p>
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="icon"
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    disabled={page === 1}
                    className="bg-transparent border-white/10 text-white hover:bg-white/5 disabled:opacity-30"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </Button>
                  <Button
                    variant="outline"
                    size="icon"
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    disabled={page === totalPages}
                    className="bg-transparent border-white/10 text-white hover:bg-white/5 disabled:opacity-30"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            </div>

            {/* Edit User Dialog */}
            <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
              <DialogContent className="bg-[#1A1528]/90 backdrop-blur-xl border-white/10 text-white">
                <DialogHeader>
                  <DialogTitle>Edit User</DialogTitle>
                  <DialogDescription className="text-white/40">
                    {selectedUser?.username}
                  </DialogDescription>
                </DialogHeader>
                <div className="space-y-4">
                  <div>
                    <label className="text-sm text-white/60 mb-1 block">
                      Username
                    </label>
                    <Input
                      value={editForm.username}
                      onChange={(e) =>
                        setEditForm({ ...editForm, username: e.target.value })
                      }
                      disabled={loadingUserDetail}
                      className="bg-white/5 border-white/10 text-white focus:border-[#b026ff]/50 disabled:opacity-50"
                    />
                  </div>
                  <div>
                    <label className="text-sm text-white/60 mb-1 block">
                      Email
                    </label>
                    <Input
                      value={editForm.email}
                      onChange={(e) =>
                        setEditForm({ ...editForm, email: e.target.value })
                      }
                      disabled={loadingUserDetail}
                      className="bg-white/5 border-white/10 text-white focus:border-[#b026ff]/50 disabled:opacity-50"
                    />
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={editForm.isEmailVerified}
                      onChange={(e) =>
                        setEditForm({
                          ...editForm,
                          isEmailVerified: e.target.checked,
                        })
                      }
                      disabled={loadingUserDetail}
                      className="w-4 h-4 rounded border-white/10 bg-white/5 text-[#b026ff] focus:ring-[#b026ff]/50 disabled:opacity-50"
                    />
                    <label className="text-sm text-white/60">
                      Email Verified
                    </label>
                  </div>
                  {loadingUserDetail ? (
                    <div className="bg-white/5 p-4 rounded-xl border border-white/5">
                      <p className="text-sm text-white/40 text-center">
                        Loading statistics...
                      </p>
                    </div>
                  ) : userDetail ? (
                    <div className="bg-white/5 p-4 rounded-xl border border-white/5">
                      <p className="text-sm text-white/40 mb-3 font-medium uppercase tracking-wider">
                        Statistics
                      </p>
                      <div className="grid grid-cols-3 gap-4 text-sm">
                        <div className="text-center p-2 rounded-lg bg-white/5">
                          <div className="text-white/40 text-xs mb-1">
                            Sessions
                          </div>
                          <div className="text-white font-bold text-lg">
                            {userDetail.stats.sessionsCount}
                          </div>
                        </div>
                        <div className="text-center p-2 rounded-lg bg-white/5">
                          <div className="text-white/40 text-xs mb-1">
                            Wishlist
                          </div>
                          <div className="text-white font-bold text-lg">
                            {userDetail.stats.wishlistCount}
                          </div>
                        </div>
                        <div className="text-center p-2 rounded-lg bg-white/5">
                          <div className="text-white/40 text-xs mb-1">
                            Alerts
                          </div>
                          <div className="text-white font-bold text-lg">
                            {userDetail.stats.emailAlertsCount}
                          </div>
                        </div>
                      </div>
                    </div>
                  ) : null}
                  <div className="flex gap-2 justify-end pt-2">
                    <Button
                      variant="outline"
                      onClick={() => setEditDialogOpen(false)}
                      className="border-white/10 text-white hover:bg-white/5 bg-transparent"
                    >
                      Cancel
                    </Button>
                    <Button
                      onClick={handleUpdateUser}
                      disabled={loadingUserDetail}
                      className="bg-[#b026ff] hover:bg-[#b026ff]/90 text-white disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {loadingUserDetail ? "Loading..." : "Save Changes"}
                    </Button>
                  </div>
                </div>
              </DialogContent>
            </Dialog>

            {/* Delete User Dialog */}
            <Dialog
              open={deleteDialogOpen}
              onOpenChange={(open) => {
                setDeleteDialogOpen(open)
                if (!open) {
                  setDeleteConfirmation("") // Reset confirmation when closing
                }
              }}
            >
              <DialogContent className="bg-[#1A1528]/90 backdrop-blur-xl border-white/10 text-white">
                <DialogHeader>
                  <DialogTitle>Delete User</DialogTitle>
                  <DialogDescription className="text-white/40">
                    Are you sure you want to delete{" "}
                    <span className="text-white font-medium">
                      {selectedUser?.username}
                    </span>
                    ? This action cannot be undone.
                  </DialogDescription>
                </DialogHeader>
                <div className="py-4">
                  <label className="text-sm text-white/60 mb-2 block">
                    Type{" "}
                    <code className="text-white font-mono bg-white/10 px-2 py-1 rounded">
                      {selectedUser?.username}
                    </code>{" "}
                    to confirm hard delete:
                  </label>
                  <Input
                    value={deleteConfirmation}
                    onChange={(e) => setDeleteConfirmation(e.target.value)}
                    className="bg-white/5 border-white/10 text-white focus:border-[#b026ff]/50"
                    placeholder="Enter username"
                  />
                </div>
                <div className="flex gap-2 justify-end pt-4">
                  <Button
                    variant="outline"
                    onClick={() => setDeleteDialogOpen(false)}
                    className="border-white/10 text-white hover:bg-white/5 bg-transparent"
                  >
                    Cancel
                  </Button>
                  <Button
                    onClick={() => handleDeleteUser(false)}
                    className="bg-rose-500/10 text-rose-400 hover:bg-rose-500/20 border border-rose-500/20"
                  >
                    Soft Delete
                  </Button>
                  <Button
                    onClick={() => handleDeleteUser(true)}
                    disabled={deleteConfirmation !== selectedUser?.username}
                    className="bg-rose-600 hover:bg-rose-700 text-white disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Hard Delete
                  </Button>
                </div>
              </DialogContent>
            </Dialog>

            {/* Subscription Management Dialog */}
            <Dialog
              open={subscriptionDialogOpen}
              onOpenChange={setSubscriptionDialogOpen}
            >
              <DialogContent className="bg-[#1A1528]/90 backdrop-blur-xl border-white/10 text-white">
                <DialogHeader>
                  <DialogTitle>Manage Subscription</DialogTitle>
                  <DialogDescription className="text-white/40">
                    Manage subscription for{" "}
                    <span className="text-white font-medium">
                      {selectedUser?.username}
                    </span>
                  </DialogDescription>
                </DialogHeader>
                <div className="py-4 space-y-4">
                  <div className="bg-white/5 p-4 rounded-xl border border-white/10">
                    <p className="text-sm text-white/60 mb-2">
                      Current Status:
                    </p>
                    <div className="flex items-center gap-2">
                      {selectedUser?.subscriptionPlan ? (
                        <>
                          <Badge
                            variant="secondary"
                            className={
                              selectedUser.subscriptionPlan === "premium"
                                ? "bg-purple-500/10 text-purple-400 border-0"
                                : "bg-blue-500/10 text-blue-400 border-0"
                            }
                          >
                            {selectedUser.subscriptionPlan === "premium" ? (
                              <Crown className="w-3 h-3 mr-1" />
                            ) : null}
                            {selectedUser.subscriptionPlan
                              .charAt(0)
                              .toUpperCase() +
                              selectedUser.subscriptionPlan.slice(1)}
                          </Badge>
                          {selectedUser.subscriptionExpiresAt && (
                            <span className="text-xs text-white/40">
                              Expires:{" "}
                              {new Date(
                                selectedUser.subscriptionExpiresAt
                              ).toLocaleDateString()}
                            </span>
                          )}
                        </>
                      ) : (
                        <Badge
                          variant="secondary"
                          className="bg-gray-500/10 text-gray-400 border-0"
                        >
                          Free
                        </Badge>
                      )}
                    </div>
                  </div>

                  <div className="space-y-3">
                    <p className="text-sm font-medium text-white/80">
                      Actions:
                    </p>

                    {selectedUser?.subscriptionPlan && (
                      <Button
                        onClick={() => handleUpdateSubscription("cancel")}
                        variant="destructive"
                        className="w-full"
                      >
                        <XCircle className="w-4 h-4 mr-2" />
                        Cancel Subscription
                      </Button>
                    )}

                    <div className="grid grid-cols-3 gap-2">
                      <Button
                        onClick={() =>
                          handleUpdateSubscription("change_plan", "free")
                        }
                        variant="outline"
                        className="border-white/10 text-white hover:bg-white/5"
                        disabled={!selectedUser?.subscriptionPlan}
                      >
                        Set to Free
                      </Button>
                      <Button
                        onClick={() =>
                          handleUpdateSubscription("change_plan", "pro")
                        }
                        variant="outline"
                        className="border-blue-500/30 text-blue-400 hover:bg-blue-500/10"
                        disabled={selectedUser?.subscriptionPlan === "pro"}
                      >
                        Set to Pro
                      </Button>
                      <Button
                        onClick={() =>
                          handleUpdateSubscription("change_plan", "premium")
                        }
                        variant="outline"
                        className="border-purple-500/30 text-purple-400 hover:bg-purple-500/10"
                        disabled={selectedUser?.subscriptionPlan === "premium"}
                      >
                        <Crown className="w-4 h-4 mr-1" />
                        Set to Premium
                      </Button>
                    </div>
                  </div>
                </div>
                <div className="flex gap-2 justify-end pt-2">
                  <Button
                    variant="outline"
                    onClick={() => setSubscriptionDialogOpen(false)}
                    className="border-white/10 text-white hover:bg-white/5 bg-transparent"
                  >
                    Close
                  </Button>
                </div>
              </DialogContent>
            </Dialog>
          </div>
        )}
      </div>
    </div>
  )
}
