"use client"

import { useState, useEffect, useCallback } from "react"
import { useAuth } from "@/contexts/AuthContext"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Separator } from "@/components/ui/separator"
import { CreditCardManager } from "@/components/CreditCardManager"
import { PasswordChangeForm } from "@/components/PasswordChangeForm"
import { toast } from "sonner"
import {
  User,
  Shield,
  Save,
  Github,
  CreditCard,
  Chrome,
  UserCheck,
  Activity,
} from "lucide-react"

interface UserAccountData {
  _id: string
  username: string
  fullName?: string
  email: string
  avatar: string
  provider: "github" | "google" | "local"
  isEmailVerified: boolean
  isMentor: boolean
  googleCalendarConnected: boolean
  createdAt: string
  updatedAt: string
  totalActiveTime: number
  totalActiveTimeFormatted: string
}

interface GitHubProfileData {
  fullName?: string
  bio?: string
  location?: string
  company?: string
  blog?: string
  publicRepos: number
  followers: number
  following: number
  createdAt: string
}

export default function AccountSettingsPage() {
  const { token } = useAuth()
  const [accountData, setAccountData] = useState<UserAccountData | null>(null)
  const [githubProfile, setGithubProfile] = useState<GitHubProfileData | null>(
    null
  )
  const [loading, setLoading] = useState(true)
  const [loadingGithub, setLoadingGithub] = useState(false)
  const [saving, setSaving] = useState(false)

  // Form state
  const [formData, setFormData] = useState({
    username: "",
    fullName: "",
    email: "",
    avatar: "",
  })

  const fetchGithubProfile = useCallback(async () => {
    if (!token) return

    setLoadingGithub(true)
    try {
      console.log("🔄 Fetching GitHub profile data...")
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_BASE_URL || process.env.NEXT_PUBLIC_API_URL || "https://os-atlas-backend-689708011722.us-central1.run.app"}/user/github-profile`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
        }
      )

      if (response.ok) {
        const data = await response.json()
        console.log("✅ GitHub profile data received:", data)
        setGithubProfile(data)

        // Update form data with GitHub full name if available
        if (data.fullName && !formData.fullName) {
          setFormData((prev) => ({ ...prev, fullName: data.fullName }))
        }
      } else {
        console.log("⚠️ GitHub profile data not available")
      }
    } catch (error) {
      console.error("❌ Error fetching GitHub profile:", error)
    } finally {
      setLoadingGithub(false)
    }
  }, [token, formData.fullName])

  const fetchAccountData = useCallback(async () => {
    try {
      console.log("🔄 Fetching account data...")
      if (!token) {
        console.log("❌ No token found in auth context")
        toast.error("Authentication required")
        return
      }
      console.log("✅ Token found, making API request...")

      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_BASE_URL || process.env.NEXT_PUBLIC_API_URL || "https://os-atlas-backend-689708011722.us-central1.run.app"}/user/account-settings`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
        }
      )

      if (!response.ok) {
        throw new Error("Failed to fetch account data")
      }

      const data = await response.json()
      console.log("✅ Account data received:", data)
      setAccountData(data.user)
      setFormData({
        username: data.user.username,
        fullName: data.user.fullName || "",
        email: data.user.email,
        avatar: data.user.avatar,
      })

      // Fetch GitHub profile data if user is a GitHub user
      if (data.user.provider === "github") {
        fetchGithubProfile()
      }
    } catch (error) {
      console.error("❌ Error fetching account data:", error)
      toast.error("Failed to load account data")
    } finally {
      setLoading(false)
    }
  }, [token, fetchGithubProfile])

  // Fetch account data when component mounts or token changes
  useEffect(() => {
    if (token) {
      fetchAccountData()
    }
  }, [token, fetchAccountData])

  const handleSave = async () => {
    if (!accountData) return

    setSaving(true)
    try {
      if (!token) {
        toast.error("Authentication required")
        return
      }

      // Use different endpoints based on user provider
      const isOAuthUser = accountData.provider !== "local"
      const endpoint = isOAuthUser ? "/user/oauth-profile" : "/user/profile"

      // For OAuth users, only send allowed fields
      const dataToSend = isOAuthUser
        ? { avatar: formData.avatar, fullName: formData.fullName }
        : formData

      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_BASE_URL || process.env.NEXT_PUBLIC_API_URL || "https://os-atlas-backend-689708011722.us-central1.run.app"}${endpoint}`,
        {
          method: "PUT",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify(dataToSend),
        }
      )

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.message || "Failed to update profile")
      }

      const data = await response.json()
      setAccountData((prev) => (prev ? { ...prev, ...data.user } : null))
      toast.success("Profile updated successfully")

      // Refresh account data to get updated info
      await fetchAccountData()
    } catch (error: unknown) {
      console.error("Error updating profile:", error)
      const errorMessage =
        error instanceof Error ? error.message : "Failed to update profile"
      toast.error(errorMessage)
    } finally {
      setSaving(false)
    }
  }

  const getProviderIcon = (provider: string) => {
    switch (provider) {
      case "github":
        return <Github className="h-4 w-4" />
      case "google":
        return <Chrome className="h-4 w-4" />
      default:
        return <User className="h-4 w-4" />
    }
  }

  const getProviderName = (provider: string) => {
    switch (provider) {
      case "github":
        return "GitHub"
      case "google":
        return "Google"
      case "local":
        return "Email"
      default:
        return provider
    }
  }

  const getInitials = (name: string) => {
    if (!name || !name.trim()) return ""
    return name
      .trim()
      .split(" ")
      .filter(Boolean)
      .map((n) => n[0])
      .join("")
      .toUpperCase()
      .slice(0, 2)
  }

  if (loading) {
    return (
      <div className="container mx-auto p-6 space-y-6">
        <div className="animate-pulse space-y-6">
          <div className="h-8 bg-zinc-800 rounded w-1/4"></div>
          <div className="h-32 bg-zinc-800 rounded"></div>
          <div className="h-48 bg-zinc-800 rounded"></div>
        </div>
        <p className="text-center text-zinc-400">
          Loading account settings...
        </p>
      </div>
    )
  }

  if (!accountData) {
    return (
      <div className="container mx-auto p-6">
        <div className="text-center py-12">
          <p className="text-zinc-400">Failed to load account data</p>
          <p className="text-sm text-zinc-500 mt-2">
            Please make sure you&apos;re logged in and try again.
          </p>
          <Button onClick={fetchAccountData} className="mt-4 bg-zinc-800 hover:bg-zinc-700 text-white">
            Retry
          </Button>
        </div>
      </div>
    )
  }

  return (
    <div className="container mx-auto p-6 space-y-6 max-w-4xl">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold mb-2 text-white">Account Settings</h1>
        <p className="text-zinc-400">
          Manage your account information and preferences
        </p>
      </div>

      {/* Profile Information */}
      <div className="bg-zinc-900/60 backdrop-blur-xl border border-zinc-800 rounded-2xl p-6">
        <div className="mb-6">
          <h2 className="text-xl font-bold flex items-center gap-2 text-white">
            <User className="h-5 w-5 text-purple-400" />
            Profile Information
          </h2>
          <p className="text-zinc-400 text-sm mt-1">
            Update your personal information and profile picture
          </p>
        </div>
        <div className="space-y-6">
          {/* Avatar Section */}
          <div className="flex items-center gap-4">
            <Avatar className="h-20 w-20">
              <AvatarImage src={formData.avatar} alt={formData.username} />
              <AvatarFallback className="text-lg">
                {getInitials(formData.username)}
              </AvatarFallback>
            </Avatar>
            <div className="space-y-2">
              <Label htmlFor="avatar" className="text-zinc-300">Profile Picture URL</Label>
              <Input
                id="avatar"
                value={formData.avatar}
                onChange={(e) =>
                  setFormData((prev) => ({ ...prev, avatar: e.target.value }))
                }
                placeholder="https://example.com/avatar.jpg"
                className="w-full max-w-md bg-zinc-900/60 border-zinc-800 text-white placeholder:text-zinc-500 focus:border-purple-500/30"
              />
            </div>
          </div>

          <Separator className="bg-zinc-800" />

          {/* Form Fields */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Full Name - Show for all users, editable for OAuth users */}
            {(accountData.provider !== "local" || accountData.fullName) && (
              <div className="space-y-2">
                <Label htmlFor="fullName" className="text-zinc-300">Full Name</Label>
                <Input
                  id="fullName"
                  value={formData.fullName}
                  onChange={(e) =>
                    setFormData((prev) => ({
                      ...prev,
                      fullName: e.target.value,
                    }))
                  }
                  placeholder="Enter full name"
                  disabled={loadingGithub}
                  className="bg-zinc-900/60 border-zinc-800 text-white placeholder:text-zinc-500 focus:border-purple-500/30"
                />
                {loadingGithub && (
                  <p className="text-xs text-zinc-500">
                    Loading from GitHub...
                  </p>
                )}
              </div>
            )}

            <div className="space-y-2">
              <Label htmlFor="username" className="text-zinc-300">
                Username
                {accountData.provider !== "local" && (
                  <span className="text-xs text-zinc-500 ml-1">
                    (from {getProviderName(accountData.provider)})
                  </span>
                )}
              </Label>
              <Input
                id="username"
                value={formData.username}
                onChange={(e) =>
                  setFormData((prev) => ({ ...prev, username: e.target.value }))
                }
                placeholder="Enter username"
                disabled={accountData.provider !== "local"}
                className={accountData.provider !== "local" ? "bg-zinc-800/50 border-zinc-700 text-zinc-400" : "bg-zinc-900/60 border-zinc-800 text-white placeholder:text-zinc-500 focus:border-purple-500/30"}
              />
              {accountData.provider !== "local" && (
                <p className="text-xs text-zinc-500">
                  Username is managed by {getProviderName(accountData.provider)}{" "}
                  and cannot be changed
                </p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="email" className="text-zinc-300">
                Email
                {accountData.provider !== "local" && (
                  <span className="text-xs text-zinc-500 ml-1">
                    (from {getProviderName(accountData.provider)})
                  </span>
                )}
              </Label>
              <Input
                id="email"
                type="email"
                value={formData.email}
                onChange={(e) =>
                  setFormData((prev) => ({ ...prev, email: e.target.value }))
                }
                placeholder="Enter email"
                disabled={accountData.provider !== "local"}
                className={accountData.provider !== "local" ? "bg-zinc-800/50 border-zinc-700 text-zinc-400" : "bg-zinc-900/60 border-zinc-800 text-white placeholder:text-zinc-500 focus:border-purple-500/30"}
              />
              {accountData.provider !== "local" && (
                <p className="text-xs text-zinc-500">
                  Email is managed by {getProviderName(accountData.provider)}{" "}
                  and cannot be changed
                </p>
              )}
            </div>
          </div>

          <div className="flex justify-end">
            <Button onClick={handleSave} disabled={saving} className="bg-purple-600 hover:bg-purple-700 text-white">
              {saving ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-current mr-2"></div>
                  Saving...
                </>
              ) : (
                <>
                  <Save className="h-4 w-4 mr-2" />
                  {accountData.provider !== "local"
                    ? "Save Profile"
                    : "Save Changes"}
                </>
              )}
            </Button>
          </div>

          {accountData.provider !== "local" && (
            <div className="mt-4 p-3 bg-blue-500/10 border border-blue-500/20 rounded-lg">
              <p className="text-sm text-blue-300">
                <strong>Note:</strong> As a{" "}
                {getProviderName(accountData.provider)} user, you can only
                update your profile picture and full name. Your username and
                email are managed by {getProviderName(accountData.provider)}.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* GitHub Profile Information */}
      {accountData.provider === "github" && githubProfile && (
        <div className="bg-zinc-900/60 backdrop-blur-xl border border-zinc-800 rounded-2xl p-6">
          <div className="mb-6">
            <h2 className="text-xl font-bold flex items-center gap-2 text-white">
              <Github className="h-5 w-5 text-purple-400" />
              GitHub Profile Information
            </h2>
            <p className="text-zinc-400 text-sm mt-1">
              Additional information from your GitHub profile
            </p>
          </div>
          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-4">
                {githubProfile.bio && (
                  <div>
                    <span className="text-sm font-medium text-zinc-300">Bio</span>
                    <p className="text-sm text-zinc-400">
                      {githubProfile.bio}
                    </p>
                  </div>
                )}

                {githubProfile.location && (
                  <div>
                    <span className="text-sm font-medium text-zinc-300">Location</span>
                    <p className="text-sm text-zinc-400">
                      {githubProfile.location}
                    </p>
                  </div>
                )}

                {githubProfile.company && (
                  <div>
                    <span className="text-sm font-medium text-zinc-300">Company</span>
                    <p className="text-sm text-zinc-400">
                      {githubProfile.company}
                    </p>
                  </div>
                )}
              </div>

              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium text-zinc-300">
                    Public Repositories
                  </span>
                  <span className="text-sm text-zinc-400">
                    {githubProfile.publicRepos}
                  </span>
                </div>

                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium text-zinc-300">Followers</span>
                  <span className="text-sm text-zinc-400">
                    {githubProfile.followers}
                  </span>
                </div>

                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium text-zinc-300">Following</span>
                  <span className="text-sm text-zinc-400">
                    {githubProfile.following}
                  </span>
                </div>

                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium text-zinc-300">
                    GitHub Member Since
                  </span>
                  <span className="text-sm text-zinc-400">
                    {new Date(githubProfile.createdAt).toLocaleDateString()}
                  </span>
                </div>
              </div>
            </div>

            {githubProfile.blog && (
              <div className="pt-4 border-t border-zinc-800">
                <span className="text-sm font-medium text-zinc-300">Website</span>
                <p className="text-sm text-zinc-400">
                  <a
                    href={
                      githubProfile.blog.startsWith("http")
                        ? githubProfile.blog
                        : `https://${githubProfile.blog}`
                    }
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-purple-400 hover:underline"
                  >
                    {githubProfile.blog}
                  </a>
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Password Change - Only for local users */}
      {accountData.provider === "local" && <PasswordChangeForm />}

      {/* Credit Card Management */}
      <div className="bg-zinc-900/60 backdrop-blur-xl border border-zinc-800 rounded-2xl p-6">
        <div className="mb-6">
          <h2 className="text-xl font-bold flex items-center gap-2 text-white">
            <CreditCard className="h-5 w-5 text-purple-400" />
            Payment Methods
          </h2>
          <p className="text-zinc-400 text-sm mt-1">
            Manage your saved credit cards for payments
          </p>
        </div>
        <div>
          <CreditCardManager />
        </div>
      </div>

      {/* Account Information */}
      <div className="bg-zinc-900/60 backdrop-blur-xl border border-zinc-800 rounded-2xl p-6">
        <div className="mb-6">
          <h2 className="text-xl font-bold flex items-center gap-2 text-white">
            <Shield className="h-5 w-5 text-purple-400" />
            Account Information
          </h2>
          <p className="text-zinc-400 text-sm mt-1">
            View your account details and status
          </p>
        </div>
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium text-zinc-300">Account Provider</span>
                <Badge variant="secondary" className="flex items-center gap-1 bg-zinc-800 text-zinc-300 border-zinc-700">
                  {getProviderIcon(accountData.provider)}
                  {getProviderName(accountData.provider)}
                </Badge>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-sm font-medium text-zinc-300">Email Verified</span>
                <Badge
                  variant={
                    accountData.isEmailVerified ? "default" : "destructive"
                  }
                  className={accountData.isEmailVerified ? "bg-green-500/10 text-green-400 border-green-500/20" : "bg-red-500/10 text-red-400 border-red-500/20"}
                >
                  {accountData.isEmailVerified ? "Verified" : "Not Verified"}
                </Badge>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-sm font-medium text-zinc-300">Mentor Status</span>
                <Badge variant={accountData.isMentor ? "default" : "secondary"} className={accountData.isMentor ? "bg-purple-500/10 text-purple-400 border-purple-500/20" : "bg-zinc-800 text-zinc-300 border-zinc-700"}>
                  {accountData.isMentor ? (
                    <>
                      <UserCheck className="h-3 w-3 mr-1" />
                      Mentor
                    </>
                  ) : (
                    "Regular User"
                  )}
                </Badge>
              </div>
            </div>

            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium text-zinc-300">Member Since</span>
                <span className="text-sm text-zinc-400">
                  {new Date(accountData.createdAt).toLocaleDateString()}
                </span>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-sm font-medium text-zinc-300">Last Updated</span>
                <span className="text-sm text-zinc-400">
                  {new Date(accountData.updatedAt).toLocaleDateString()}
                </span>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-sm font-medium flex items-center gap-1 text-zinc-300">
                  <Activity className="h-3 w-3" />
                  Total Active Time
                </span>
                <span className="text-sm text-zinc-400">
                  {accountData.totalActiveTimeFormatted}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
