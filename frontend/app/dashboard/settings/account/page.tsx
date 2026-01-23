"use client"

import { useState, useEffect, useCallback } from "react"
import { useAuth } from "@/contexts/AuthContext"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { cn } from "@/lib/utils"
import { Badge } from "@/components/ui/badge"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { getEffectivePlan } from "@/lib/featureAccess"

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
  BadgeCheck,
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
  trialStartDate?: string
  trialEndDate?: string
  trialUsed?: boolean
  subscriptionPlan?: "free" | "pro" | "premium"
  subscriptionStatus?: "active" | "pending" | "cancelled" | "expired"
  subscriptionExpiry?: string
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

  const calculateTrialDaysRemaining = () => {
    if (!accountData?.trialEndDate) return 0
    const now = new Date()
    const endDate = new Date(accountData.trialEndDate)
    const diffTime = endDate.getTime() - now.getTime()
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24))
    return Math.max(0, diffDays)
  }

  const isTrialActive = () => {
    if (!accountData?.trialEndDate || !accountData?.trialUsed) return false
    const daysRemaining = calculateTrialDaysRemaining()
    return daysRemaining > 0
  }

  const getCurrentPlan = () => {
    return getEffectivePlan(accountData)
  }

  if (loading) {
    return (
      <div className="container mx-auto p-6 space-y-6">
        <div className="animate-pulse space-y-6">
          <div className="h-8 bg-muted rounded w-1/4"></div>
          <div className="h-32 bg-muted rounded"></div>
          <div className="h-48 bg-muted rounded"></div>
        </div>
        <p className="text-center text-muted-foreground">
          Loading account settings...
        </p>
      </div>
    )
  }

  if (!accountData) {
    return (
      <div className="container mx-auto p-6">
        <div className="text-center py-12">
          <p className="text-muted-foreground">Failed to load account data</p>
          <p className="text-sm text-muted-foreground mt-2">
            Please make sure you&apos;re logged in and try again.
          </p>
          <Button onClick={fetchAccountData} className="mt-4">
            Retry
          </Button>
        </div>
      </div>
    )
  }

  return (
    <div className="relative min-h-screen bg-black overflow-hidden font-sans selection:bg-cyan-500/30">
      {/* Background Elements */}
      <div className="absolute inset-0 z-0 pointer-events-none">
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#80808012_1px,transparent_1px),linear-gradient(to_bottom,#80808012_1px,transparent_1px)] bg-[size:40px_40px]" />
        <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-cyan-500/10 rounded-full blur-[100px] pointer-events-none opacity-50" />
        <div className="absolute bottom-0 left-0 w-[500px] h-[500px] bg-purple-500/5 rounded-full blur-[100px] pointer-events-none opacity-30" />
      </div>

      <div className="w-full px-6 sm:px-8 lg:px-12 py-12 relative z-10 space-y-8">
        {/* Header */}
        <div className="space-y-2">
          <h1 className="text-4xl font-black tracking-tight text-white">
            Account{" "}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 via-white to-purple-400 animate-gradient-x">
              Settings
            </span>
          </h1>
          <p className="text-zinc-400 text-lg max-w-2xl">
            Manage your personal profile, security preferences, and connected
            accounts.
          </p>
        </div>

        {/* Profile Information */}
        <div className="rounded-3xl border border-white/10 bg-zinc-900/40 backdrop-blur-xl p-6 md:p-8 space-y-8 relative overflow-hidden group hover:border-cyan-500/30 transition-all duration-500">
          <div className="absolute inset-0 bg-gradient-to-br from-cyan-500/5 via-transparent to-purple-500/5 opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none" />

          <div className="flex items-center gap-3 relative z-10">
            <div className="p-2.5 bg-cyan-500/10 rounded-xl border border-cyan-500/20">
              <User className="h-5 w-5 text-cyan-400" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-white">
                Profile Information
              </h2>
              <p className="text-zinc-500 text-sm">
                Update your public identity
              </p>
            </div>
          </div>

          <div className="flex flex-col md:flex-row gap-8 items-start relative z-10">
            {/* Avatar Section */}
            <div className="flex flex-col items-center gap-4 shrink-0">
              <div className="relative">
                <div className="absolute inset-0 bg-gradient-to-br from-cyan-500/20 to-purple-500/20 rounded-full blur-xl animate-pulse" />
                <Avatar className="h-32 w-32 border-4 border-black ring-4 ring-white/5 shadow-2xl">
                  <AvatarImage src={formData.avatar} alt={formData.username} />
                  <AvatarFallback className="text-3xl bg-zinc-800 text-zinc-400 font-bold">
                    {getInitials(formData.username)}
                  </AvatarFallback>
                </Avatar>
                <div className="absolute bottom-1 right-1 p-2 bg-zinc-900 rounded-full border border-white/10 text-cyan-400 shadow-xl">
                  {getProviderIcon(accountData.provider)}
                </div>
              </div>
            </div>

            <div className="flex-1 space-y-6 w-full">
              <div className="space-y-2">
                <Label htmlFor="avatar" className="text-zinc-400">
                  Profile Picture URL
                </Label>
                <div className="relative">
                  <Input
                    id="avatar"
                    value={formData.avatar}
                    onChange={(e) =>
                      setFormData((prev) => ({
                        ...prev,
                        avatar: e.target.value,
                      }))
                    }
                    placeholder="https://example.com/avatar.jpg"
                    className="bg-black/40 border-white/10 text-zinc-200 focus:border-cyan-500/50 focus:ring-cyan-500/20 rounded-xl"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {(accountData.provider !== "local" || accountData.fullName) && (
                  <div className="space-y-2">
                    <Label htmlFor="fullName" className="text-zinc-400">
                      Full Name
                    </Label>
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
                      className="bg-black/40 border-white/10 text-zinc-200 focus:border-cyan-500/50 focus:ring-cyan-500/20 rounded-xl"
                    />
                  </div>
                )}

                <div className="space-y-2">
                  <Label
                    htmlFor="username"
                    className="text-zinc-400 flex items-center justify-between"
                  >
                    Username
                    {accountData.provider !== "local" && (
                      <span className="text-xs text-zinc-500 uppercase tracking-wider font-semibold">
                        Via {getProviderName(accountData.provider)}
                      </span>
                    )}
                  </Label>
                  <Input
                    id="username"
                    value={formData.username}
                    onChange={(e) =>
                      setFormData((prev) => ({
                        ...prev,
                        username: e.target.value,
                      }))
                    }
                    disabled={accountData.provider !== "local"}
                    className={cn(
                      "rounded-xl",
                      accountData.provider !== "local"
                        ? "bg-white/5 border-white/5 text-zinc-500 cursor-not-allowed"
                        : "bg-black/40 border-white/10 text-zinc-200 focus:border-cyan-500/50 focus:ring-cyan-500/20"
                    )}
                  />
                </div>

                <div className="space-y-2 md:col-span-2">
                  <Label
                    htmlFor="email"
                    className="text-zinc-400 flex items-center justify-between"
                  >
                    Email Address
                    <div className="flex items-center gap-2">
                      <Badge
                        variant={
                          accountData.isEmailVerified
                            ? "default"
                            : "destructive"
                        }
                        className="bg-emerald-500/10 text-emerald-400 hover:bg-emerald-500/20 border-emerald-500/20"
                      >
                        {accountData.isEmailVerified
                          ? "Verified"
                          : "Unverified"}
                      </Badge>
                      {accountData.provider !== "local" && (
                        <span className="text-xs text-zinc-500 uppercase tracking-wider font-semibold">
                          Via {getProviderName(accountData.provider)}
                        </span>
                      )}
                    </div>
                  </Label>
                  <Input
                    id="email"
                    type="email"
                    value={formData.email}
                    onChange={(e) =>
                      setFormData((prev) => ({
                        ...prev,
                        email: e.target.value,
                      }))
                    }
                    disabled={accountData.provider !== "local"}
                    className={cn(
                      "rounded-xl",
                      accountData.provider !== "local"
                        ? "bg-white/5 border-white/5 text-zinc-500 cursor-not-allowed"
                        : "bg-black/40 border-white/10 text-zinc-200 focus:border-cyan-500/50 focus:ring-cyan-500/20"
                    )}
                  />
                </div>
              </div>

              <div className="flex justify-end pt-4">
                <Button
                  onClick={handleSave}
                  disabled={saving}
                  className="bg-cyan-500 text-black hover:bg-cyan-400 font-bold rounded-xl px-8 shadow-[0_0_20px_rgba(6,182,212,0.2)] hover:shadow-[0_0_30px_rgba(6,182,212,0.4)] transition-all duration-300"
                >
                  {saving ? (
                    <>
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-black mr-2"></div>
                      Saving...
                    </>
                  ) : (
                    <>
                      <Save className="h-4 w-4 mr-2" />
                      Save Changes
                    </>
                  )}
                </Button>
              </div>
            </div>
          </div>
        </div>

        {/* GitHub Profile Information */}
        {accountData.provider === "github" && githubProfile && (
          <div className="rounded-3xl border border-white/10 bg-zinc-900/40 backdrop-blur-xl p-6 md:p-8 space-y-6 relative overflow-hidden group hover:border-cyan-500/30 transition-all duration-500">
            <div className="absolute inset-0 bg-gradient-to-br from-purple-500/5 via-transparent to-cyan-500/5 opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none" />

            <div className="flex items-center gap-3 relative z-10">
              <div className="p-2.5 bg-zinc-800 rounded-xl border border-white/10">
                <Github className="h-5 w-5 text-white" />
              </div>
              <div>
                <h2 className="text-xl font-bold text-white">GitHub Profile</h2>
                <p className="text-zinc-500 text-sm">
                  Synced from your GitHub account
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 relative z-10">
              <div className="space-y-4">
                <div className="p-4 rounded-2xl bg-black/40 border border-white/5 space-y-1">
                  <span className="text-xs font-bold text-zinc-500 uppercase tracking-wider">
                    Bio
                  </span>
                  <p className="text-zinc-300 text-sm leading-relaxed">
                    {githubProfile.bio || "No bio available"}
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="p-4 rounded-2xl bg-black/40 border border-white/5">
                    <span className="text-xs font-bold text-zinc-500 uppercase tracking-wider block mb-1">
                      Location
                    </span>
                    <p className="text-white font-medium">
                      {githubProfile.location || "N/A"}
                    </p>
                  </div>
                  <div className="p-4 rounded-2xl bg-black/40 border border-white/5">
                    <span className="text-xs font-bold text-zinc-500 uppercase tracking-wider block mb-1">
                      Company
                    </span>
                    <p className="text-white font-medium">
                      {githubProfile.company || "N/A"}
                    </p>
                  </div>
                </div>
              </div>

              <div className="space-y-4">
                <div className="grid grid-cols-3 gap-3">
                  <div className="p-3 rounded-2xl bg-black/40 border border-white/5 text-center">
                    <span className="text-2xl font-bold text-white block">
                      {githubProfile.publicRepos}
                    </span>
                    <span className="text-[10px] uppercase tracking-wider text-zinc-500 font-bold">
                      Repos
                    </span>
                  </div>
                  <div className="p-3 rounded-2xl bg-black/40 border border-white/5 text-center">
                    <span className="text-2xl font-bold text-white block">
                      {githubProfile.followers}
                    </span>
                    <span className="text-[10px] uppercase tracking-wider text-zinc-500 font-bold">
                      Followers
                    </span>
                  </div>
                  <div className="p-3 rounded-2xl bg-black/40 border border-white/5 text-center">
                    <span className="text-2xl font-bold text-white block">
                      {githubProfile.following}
                    </span>
                    <span className="text-[10px] uppercase tracking-wider text-zinc-500 font-bold">
                      Following
                    </span>
                  </div>
                </div>

                <div className="p-4 rounded-2xl bg-black/40 border border-white/5 flex items-center justify-between">
                  <div>
                    <span className="text-xs font-bold text-zinc-500 uppercase tracking-wider block mb-0.5">
                      Member Since
                    </span>
                    <p className="text-white font-medium">
                      {new Date(githubProfile.createdAt).toLocaleDateString()}
                    </p>
                  </div>
                  {githubProfile.blog && (
                    <a
                      href={
                        githubProfile.blog.startsWith("http")
                          ? githubProfile.blog
                          : `https://${githubProfile.blog}`
                      }
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-4 py-2 rounded-xl bg-white/5 hover:bg-white/10 text-cyan-400 text-xs font-bold transition-all flex items-center gap-2"
                    >
                      Visit Website
                      <Chrome className="w-3 h-3" />
                    </a>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Password Change - Only for local users */}
        {accountData.provider === "local" && (
          <div className="rounded-3xl border border-white/10 bg-zinc-900/40 backdrop-blur-xl p-6 md:p-8 space-y-6 relative overflow-hidden group hover:border-cyan-500/30 transition-all duration-500">
            <PasswordChangeForm />
          </div>
        )}

        {/* Credit Card Management */}
        <div className="rounded-3xl border border-white/10 bg-zinc-900/40 backdrop-blur-xl p-6 md:p-8 space-y-6 relative overflow-hidden group hover:border-cyan-500/30 transition-all duration-500">
          <div className="absolute inset-0 bg-gradient-to-br from-emerald-500/5 via-transparent to-cyan-500/5 opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none" />

          <div className="flex items-center gap-3 relative z-10">
            <div className="p-2.5 bg-emerald-500/10 rounded-xl border border-emerald-500/20">
              <CreditCard className="h-5 w-5 text-emerald-400" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-white">Payment Methods</h2>
              <p className="text-zinc-500 text-sm">
                Manage your billing details
              </p>
            </div>
          </div>
          <div className="relative z-10">
            <CreditCardManager />
          </div>
        </div>

        {/* Account Status Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="rounded-2xl border border-white/10 bg-zinc-900/40 p-5 flex items-center gap-4">
            <div className="p-3 bg-white/5 rounded-xl">
              <Shield className="w-5 h-5 text-zinc-400" />
            </div>
            <div>
              <span className="text-xs text-zinc-500 uppercase tracking-wider font-bold">
                Account Status
              </span>
              <div className="flex items-center gap-2 mt-1">
                <span className="text-white font-semibold">Active</span>
                <div
                  className={cn(
                    "w-2 h-2 rounded-full shadow-[0_0_10px_rgba(16,185,129,0.5)]",
                    "bg-emerald-500"
                  )}
                ></div>
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-white/10 bg-zinc-900/40 p-5 flex items-center gap-4">
            <div className="p-3 bg-white/5 rounded-xl">
              <UserCheck
                className={cn(
                  "w-5 h-5",
                  accountData.isMentor ? "text-cyan-400" : "text-zinc-400"
                )}
              />
            </div>
            <div>
              <span className="text-xs text-zinc-500 uppercase tracking-wider font-bold">
                Role
              </span>
              <p
                className={cn(
                  "text-white font-semibold mt-1",
                  accountData.isMentor && "text-cyan-400"
                )}
              >
                {accountData.isMentor ? "Mentor" : "Regular User"}
              </p>
            </div>
          </div>

          {/* Trial/Subscription Status */}
          <div className="rounded-2xl border border-white/10 bg-zinc-900/40 p-5 flex items-center gap-4">
            <div className="p-3 bg-white/5 rounded-xl">
              <BadgeCheck className="w-5 h-5 text-cyan-400" />
            </div>
            <div className="flex-1">
              <span className="text-xs text-zinc-500 uppercase tracking-wider font-bold">
                Plan
              </span>
              <div className="flex items-center gap-2 mt-1">
                <p className="text-white font-semibold capitalize">
                  {getCurrentPlan()} Plan
                </p>
                {isTrialActive() ? (
                  <Badge
                    variant="outline"
                    className="text-[10px] h-5 border-cyan-500/20 text-cyan-400 bg-cyan-500/10"
                  >
                    {calculateTrialDaysRemaining()} days left
                  </Badge>
                ) : (
                  accountData.subscriptionStatus === "active" &&
                  accountData.subscriptionExpiry && (
                    <Badge
                      variant="outline"
                      className="text-[10px] h-5 border-cyan-500/20 text-cyan-400 bg-cyan-500/10"
                    >
                      Expires{" "}
                      {new Date(
                        accountData.subscriptionExpiry
                      ).toLocaleDateString()}
                    </Badge>
                  )
                )}
              </div>
              {isTrialActive() && (
                <p className="text-xs text-zinc-500 mt-1">
                  Trial ends on{" "}
                  {new Date(accountData.trialEndDate!).toLocaleDateString()}
                </p>
              )}
              {accountData.subscriptionStatus === "active" &&
                accountData.subscriptionExpiry &&
                !isTrialActive() && (
                  <p className="text-xs text-zinc-500 mt-1">
                    Renews on{" "}
                    {new Date(
                      accountData.subscriptionExpiry
                    ).toLocaleDateString()}
                  </p>
                )}
            </div>
          </div>

          <div className="rounded-2xl border border-white/10 bg-zinc-900/40 p-5 flex items-center gap-4">
            <div className="p-3 bg-white/5 rounded-xl">
              <Activity className="w-5 h-5 text-purple-400" />
            </div>
            <div>
              <span className="text-xs text-zinc-500 uppercase tracking-wider font-bold">
                Active Time
              </span>
              <p className="text-white font-semibold mt-1">
                {accountData.totalActiveTimeFormatted}
              </p>
            </div>
          </div>
        </div>

        <div className="flex justify-center pt-8 pb-4">
          <p className="text-zinc-600 text-xs text-center max-w-sm">
            Account created on{" "}
            {new Date(accountData.createdAt).toLocaleDateString()}. Last updated
            on {new Date(accountData.updatedAt).toLocaleDateString()}.
          </p>
        </div>
      </div>
    </div>
  )
}
