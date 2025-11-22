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
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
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
    <div className="min-h-screen bg-gradient-to-b from-[#0A0416] via-[#1A0B2E] to-[#0A0416] p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-6 flex items-center justify-between">
          <div>
            <button
              onClick={() => router.push("/pgpnsn")}
              className="text-purple-400 hover:text-purple-300 mb-2 flex items-center gap-2"
            >
              <ChevronLeft className="w-4 h-4" />
              Back to Admin Dashboard
            </button>
            <h1 className="text-4xl font-bold text-white mb-2">
              User Management
            </h1>
            <p className="text-gray-400">View and manage all users</p>
          </div>
        </div>

        {/* Filters */}
        <Card className="backdrop-blur-3xl bg-gradient-to-b from-white/10 to-black/20 border-white/10 shadow-2xl mb-6">
          <CardContent className="p-4">
            <div className="flex gap-4">
              <div className="flex-1 relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                <Input
                  placeholder="Search by username or email..."
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value)
                    setPage(1)
                  }}
                  className="pl-10 bg-white/5 border-white/10 text-white"
                />
              </div>
              <select
                value={provider}
                onChange={(e) => {
                  setProvider(e.target.value)
                  setPage(1)
                }}
                className="px-4 py-2 bg-white/5 border border-white/10 rounded-lg text-white"
              >
                <option value="">All Providers</option>
                <option value="github">GitHub</option>
                <option value="google">Google</option>
                <option value="local">Local</option>
              </select>
            </div>
          </CardContent>
        </Card>

        {/* Users Table */}
        <Card className="backdrop-blur-3xl bg-gradient-to-b from-white/10 to-black/20 border-white/10 shadow-2xl">
          <CardHeader>
            <CardTitle className="text-white">Users</CardTitle>
            <CardDescription className="text-gray-400">
              {users.length} user(s) found
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="border-white/10">
                    <TableHead className="text-gray-300">User</TableHead>
                    <TableHead className="text-gray-300">Email</TableHead>
                    <TableHead className="text-gray-300">Provider</TableHead>
                    <TableHead className="text-gray-300">Verified</TableHead>
                    <TableHead className="text-gray-300">Created</TableHead>
                    <TableHead className="text-gray-300">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {users.map((user) => (
                    <TableRow key={user._id} className="border-white/10">
                      <TableCell>
                        <div className="flex items-center gap-3">
                          <div className="relative w-10 h-10 rounded-full overflow-hidden">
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
                      <TableCell className="text-gray-300">
                        {user.email}
                      </TableCell>
                      <TableCell>
                        <Badge
                          className={
                            user.provider === "github"
                              ? "bg-gray-800 text-gray-200"
                              : user.provider === "google"
                                ? "bg-red-500/20 text-red-300"
                                : "bg-blue-500/20 text-blue-300"
                          }
                        >
                          {user.provider}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        {user.isEmailVerified ? (
                          <Badge className="bg-green-500/20 text-green-300">
                            Verified
                          </Badge>
                        ) : (
                          <Badge className="bg-yellow-500/20 text-yellow-300">
                            Unverified
                          </Badge>
                        )}
                      </TableCell>
                      <TableCell className="text-gray-400 text-sm">
                        {new Date(user.createdAt).toLocaleDateString()}
                      </TableCell>
                      <TableCell>
                        <div className="flex gap-2">
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => {
                              setSelectedUser(user)
                              loadUserDetail(user._id)
                              setEditDialogOpen(true)
                            }}
                            className="text-blue-400 hover:text-blue-300"
                          >
                            <Eye className="w-4 h-4 mr-1" />
                            View
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => {
                              setSelectedUser(user)
                              loadUserDetail(user._id)
                              setEditDialogOpen(true)
                            }}
                            className="text-purple-400 hover:text-purple-300"
                          >
                            <Edit className="w-4 h-4" />
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => {
                              setSelectedUser(user)
                              setDeleteDialogOpen(true)
                            }}
                            className="text-red-400 hover:text-red-300"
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
            <div className="flex items-center justify-between mt-4">
              <p className="text-gray-400 text-sm">
                Page {page} of {totalPages}
              </p>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={page === 1}
                  className="border-white/10 text-white"
                >
                  <ChevronLeft className="w-4 h-4" />
                </Button>
                <Button
                  variant="outline"
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  disabled={page === totalPages}
                  className="border-white/10 text-white"
                >
                  <ChevronRight className="w-4 h-4" />
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Edit User Dialog */}
        <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
          <DialogContent className="backdrop-blur-3xl bg-gradient-to-b from-white/10 to-black/20 border-white/10">
            <DialogHeader>
              <DialogTitle className="text-white">Edit User</DialogTitle>
              <DialogDescription className="text-gray-400">
                {selectedUser?.username}
              </DialogDescription>
            </DialogHeader>
            {userDetail && (
              <div className="space-y-4">
                <div>
                  <label className="text-sm text-gray-300 mb-1 block">
                    Username
                  </label>
                  <Input
                    value={editForm.username}
                    onChange={(e) =>
                      setEditForm({ ...editForm, username: e.target.value })
                    }
                    className="bg-white/5 border-white/10 text-white"
                  />
                </div>
                <div>
                  <label className="text-sm text-gray-300 mb-1 block">
                    Email
                  </label>
                  <Input
                    value={editForm.email}
                    onChange={(e) =>
                      setEditForm({ ...editForm, email: e.target.value })
                    }
                    className="bg-white/5 border-white/10 text-white"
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
                    className="w-4 h-4"
                  />
                  <label className="text-sm text-gray-300">
                    Email Verified
                  </label>
                </div>
                <div className="bg-white/5 p-4 rounded-lg border border-white/10">
                  <p className="text-sm text-gray-400 mb-2">Statistics:</p>
                  <div className="grid grid-cols-3 gap-2 text-sm">
                    <div>
                      <span className="text-gray-400">Sessions:</span>{" "}
                      <span className="text-white">
                        {userDetail.stats.sessionsCount}
                      </span>
                    </div>
                    <div>
                      <span className="text-gray-400">Wishlist:</span>{" "}
                      <span className="text-white">
                        {userDetail.stats.wishlistCount}
                      </span>
                    </div>
                    <div>
                      <span className="text-gray-400">Alerts:</span>{" "}
                      <span className="text-white">
                        {userDetail.stats.emailAlertsCount}
                      </span>
                    </div>
                  </div>
                </div>
                <div className="flex gap-2 justify-end">
                  <Button
                    variant="outline"
                    onClick={() => setEditDialogOpen(false)}
                    className="border-white/10 text-white"
                  >
                    Cancel
                  </Button>
                  <Button
                    onClick={handleUpdateUser}
                    className="bg-purple-600 hover:bg-purple-700"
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
          <DialogContent className="backdrop-blur-3xl bg-gradient-to-b from-white/10 to-black/20 border-white/10">
            <DialogHeader>
              <DialogTitle className="text-white">Delete User</DialogTitle>
              <DialogDescription className="text-gray-400">
                Are you sure you want to delete {selectedUser?.username}? This
                action cannot be undone.
              </DialogDescription>
            </DialogHeader>
            <div className="flex gap-2 justify-end">
              <Button
                variant="outline"
                onClick={() => setDeleteDialogOpen(false)}
                className="border-white/10 text-white"
              >
                Cancel
              </Button>
              <Button
                onClick={() => handleDeleteUser(false)}
                className="bg-red-600 hover:bg-red-700"
              >
                Delete
              </Button>
              <Button
                onClick={() => handleDeleteUser(true)}
                className="bg-red-800 hover:bg-red-900"
              >
                Hard Delete
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  )
}
