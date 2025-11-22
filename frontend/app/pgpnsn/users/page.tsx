"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { useAdminInactivity } from "@/hooks/useAdminInactivity"
import {
  fetchAdminUsers,
  fetchAdminUserDetail,
  updateAdminUser,
  deleteAdminUser,
  AdminUser,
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
} from "lucide-react"
import Image from "next/image"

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
  const [editForm, setEditForm] = useState({
    username: "",
    email: "",
    isEmailVerified: false,
  })
  const [adminToken, setAdminToken] = useState<string | null>(null)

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

  useEffect(() => {
    if (!adminToken) return
    loadUsers()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [adminToken, page, search, provider])

  const loadUsers = async () => {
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
      const errorMessage =
        err instanceof Error ? err.message : "Failed to load users"
      if (
        errorMessage.includes("Access denied") ||
        errorMessage.includes("403") ||
        errorMessage.includes("401")
      ) {
        localStorage.removeItem("admin_token")
        localStorage.removeItem("admin_user")
        router.push("/pgpnsn/login")
      }
    } finally {
      setLoading(false)
    }
  }

  const loadUserDetail = async (userId: string) => {
    if (!adminToken) return
    try {
      const detail = await fetchAdminUserDetail(adminToken, userId)
      setUserDetail(detail)
      setEditForm({
        username: detail.user.username,
        email: detail.user.email,
        isEmailVerified: detail.user.isEmailVerified || false,
      })
    } catch (err: unknown) {
      console.error("Error loading user detail:", err)
      const errorMessage =
        err instanceof Error ? err.message : "Failed to load user details"
      alert(errorMessage)
    }
  }

  const handleUpdateUser = async () => {
    if (!selectedUser || !adminToken) return
    try {
      await updateAdminUser(adminToken, selectedUser._id, editForm)
      setEditDialogOpen(false)
      loadUsers()
      alert("User updated successfully")
    } catch (err: unknown) {
      console.error("Error updating user:", err)
      const errorMessage =
        err instanceof Error ? err.message : "Failed to update user"
      alert(errorMessage)
    }
  }

  const handleDeleteUser = async (hardDelete: boolean = false) => {
    if (!selectedUser || !adminToken) return
    try {
      await deleteAdminUser(adminToken, selectedUser._id, hardDelete)
      setDeleteDialogOpen(false)
      loadUsers()
      alert("User deleted successfully")
    } catch (err: unknown) {
      console.error("Error deleting user:", err)
      const errorMessage =
        err instanceof Error ? err.message : "Failed to delete user"
      alert(errorMessage)
    }
  }

  if (loading && users.length === 0) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-b from-[#0A0416] via-[#1A0B2E] to-[#0A0416]">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-500 mx-auto mb-4"></div>
          <p className="text-gray-400">Loading users...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="max-w-[1600px] mx-auto px-6 py-8">
      {/* Header */}
      <div className="mb-8 flex items-center justify-between">
        <div>
          <button
            onClick={() => router.push("/pgpnsn")}
            className="text-white/40 hover:text-white mb-4 flex items-center gap-2 text-sm transition-colors"
          >
            <ChevronLeft className="w-4 h-4" />
            Back to Dashboard
          </button>
          <h1 className="text-3xl font-bold text-white mb-2">
            User Management
          </h1>
          <p className="text-white/40">View and manage all registered users</p>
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
          <p className="text-sm text-white/40">{users.length} user(s) found</p>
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
                  <TableCell className="text-white/60">{user.email}</TableCell>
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
                        onClick={() => {
                          setSelectedUser(user)
                          loadUserDetail(user._id)
                          setEditDialogOpen(true)
                        }}
                        className="h-8 w-8 text-white/40 hover:text-white hover:bg-white/10"
                      >
                        <Eye className="w-4 h-4" />
                      </Button>
                      <Button
                        size="icon"
                        variant="ghost"
                        onClick={() => {
                          setSelectedUser(user)
                          loadUserDetail(user._id)
                          setEditDialogOpen(true)
                        }}
                        className="h-8 w-8 text-white/40 hover:text-white hover:bg-white/10"
                      >
                        <Edit className="w-4 h-4" />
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
          {userDetail && (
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
                  className="bg-white/5 border-white/10 text-white focus:border-[#b026ff]/50"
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
                  className="bg-white/5 border-white/10 text-white focus:border-[#b026ff]/50"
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
                  className="w-4 h-4 rounded border-white/10 bg-white/5 text-[#b026ff] focus:ring-[#b026ff]/50"
                />
                <label className="text-sm text-white/60">Email Verified</label>
              </div>
              <div className="bg-white/5 p-4 rounded-xl border border-white/5">
                <p className="text-sm text-white/40 mb-3 font-medium uppercase tracking-wider">
                  Statistics
                </p>
                <div className="grid grid-cols-3 gap-4 text-sm">
                  <div className="text-center p-2 rounded-lg bg-white/5">
                    <div className="text-white/40 text-xs mb-1">Sessions</div>
                    <div className="text-white font-bold text-lg">
                      {userDetail.stats.sessionsCount}
                    </div>
                  </div>
                  <div className="text-center p-2 rounded-lg bg-white/5">
                    <div className="text-white/40 text-xs mb-1">Wishlist</div>
                    <div className="text-white font-bold text-lg">
                      {userDetail.stats.wishlistCount}
                    </div>
                  </div>
                  <div className="text-center p-2 rounded-lg bg-white/5">
                    <div className="text-white/40 text-xs mb-1">Alerts</div>
                    <div className="text-white font-bold text-lg">
                      {userDetail.stats.emailAlertsCount}
                    </div>
                  </div>
                </div>
              </div>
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
                  className="bg-[#b026ff] hover:bg-[#b026ff]/90 text-white"
                >
                  Save Changes
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Delete User Dialog */}
      <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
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
              className="bg-rose-600 hover:bg-rose-700 text-white"
            >
              Hard Delete
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
