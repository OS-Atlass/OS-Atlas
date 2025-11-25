"use client"

import { useState, useEffect } from "react"
import { useAuth } from "@/contexts/AuthContext"
import {
  fetchUserProfile,
  updateUserProfile,
  changePassword,
  resendVerificationEmail,
  UserProfile,
} from "@/lib/api"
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
import { Separator } from "@/components/ui/separator"
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar"
import {
  User,
  Mail,
  Lock,
  CheckCircle2,
  XCircle,
  Loader2,
  Upload,
  Link as LinkIcon,
} from "lucide-react"

export default function AccountSettingsPage() {
  const { token, refreshUser } = useAuth()
  const [profile, setProfile] = useState<UserProfile | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)

  // Form states
  const [username, setUsername] = useState("")
  const [email, setEmail] = useState("")
  const [avatar, setAvatar] = useState("")
  const [avatarInputType, setAvatarInputType] = useState<"url" | "upload">(
    "url"
  )
  const [avatarPreview, setAvatarPreview] = useState<string>("")

  // Password form states
  const [currentPassword, setCurrentPassword] = useState("")
  const [newPassword, setNewPassword] = useState("")
  const [confirmPassword, setConfirmPassword] = useState("")

  // Loading states
  const [updatingProfile, setUpdatingProfile] = useState(false)
  const [changingPassword, setChangingPassword] = useState(false)
  const [resendingVerification, setResendingVerification] = useState(false)

  useEffect(() => {
    if (token) {
      loadProfile()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token])

  useEffect(() => {
    if (profile) {
      setUsername(profile.username)
      setEmail(profile.email)
      setAvatar(profile.avatar)
      setAvatarPreview(profile.avatar)
    }
  }, [profile])

  const loadProfile = async () => {
    if (!token) return
    try {
      setLoading(true)
      setError(null)

      // Verify and refresh token if needed
      const { verifyToken, getToken } = await import("@/lib/supabaseAuth")
      const authResponse = await verifyToken()

      if (!authResponse || !authResponse.valid) {
        setError("Your session has expired. Please log in again.")
        return
      }

      const finalToken = getToken() || token
      if (!finalToken) {
        setError("No authentication token found. Please log in again.")
        return
      }

      const userProfile = await fetchUserProfile(finalToken)
      setProfile(userProfile)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load profile")
    } finally {
      setLoading(false)
    }
  }

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!token) return

    try {
      setUpdatingProfile(true)
      setError(null)
      setSuccess(null)

      // Verify and refresh token if needed
      const { verifyToken, getToken } = await import("@/lib/supabaseAuth")
      const authResponse = await verifyToken()

      if (!authResponse || !authResponse.valid) {
        setError("Your session has expired. Please log in again.")
        return
      }

      const finalToken = getToken() || token
      if (!finalToken) {
        setError("No authentication token found. Please log in again.")
        return
      }

      const updateData: { username?: string; email?: string; avatar?: string } =
        {}

      // Only include fields that have changed
      if (username !== profile?.username) {
        updateData.username = username
      }
      if (email !== profile?.email) {
        updateData.email = email
      }
      if (avatar !== profile?.avatar) {
        updateData.avatar = avatar
      }

      // If no changes, return early
      if (Object.keys(updateData).length === 0) {
        setSuccess("No changes to save")
        return
      }

      const response = await updateUserProfile(finalToken, updateData)
      setProfile(response.user)
      setSuccess(response.message)

      // Refresh auth context to get updated user
      await refreshUser()
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update profile")
    } finally {
      setUpdatingProfile(false)
    }
  }

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!token) return

    if (newPassword !== confirmPassword) {
      setError("New passwords do not match")
      return
    }

    try {
      setChangingPassword(true)
      setError(null)
      setSuccess(null)

      // Verify and refresh token if needed
      const { verifyToken, getToken } = await import("@/lib/supabaseAuth")
      const authResponse = await verifyToken()

      if (!authResponse || !authResponse.valid) {
        setError("Your session has expired. Please log in again.")
        return
      }

      const finalToken = getToken() || token
      if (!finalToken) {
        setError("No authentication token found. Please log in again.")
        return
      }

      await changePassword(finalToken, {
        currentPassword,
        newPassword,
      })

      setSuccess("Password changed successfully")
      setCurrentPassword("")
      setNewPassword("")
      setConfirmPassword("")
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to change password")
    } finally {
      setChangingPassword(false)
    }
  }

  const handleResendVerification = async () => {
    if (!profile?.email) return

    try {
      setResendingVerification(true)
      setError(null)
      setSuccess(null)

      await resendVerificationEmail(profile.email)
      setSuccess("Verification email sent. Please check your inbox.")
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Failed to resend verification email"
      )
    } finally {
      setResendingVerification(false)
    }
  }

  const handleAvatarFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      // Validate file type
      if (!file.type.startsWith("image/")) {
        setError("Please select an image file")
        return
      }

      // Validate file size (max 5MB)
      if (file.size > 5 * 1024 * 1024) {
        setError("Image size must be less than 5MB")
        return
      }

      const reader = new FileReader()
      reader.onloadend = () => {
        const result = reader.result as string
        setAvatarPreview(result)
        // For now, we'll use a data URL. In production, you'd upload to a storage service
        setAvatar(result)
      }
      reader.readAsDataURL(file)
    }
  }

  const handleAvatarUrlChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const url = e.target.value
    setAvatar(url)
    setAvatarPreview(url)
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[calc(100vh-120px)]">
        <div className="text-center">
          <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-[#8A6FA0]"></div>
          <p className="mt-4 text-white/70">Loading your account settings...</p>
        </div>
      </div>
    )
  }

  if (!profile) {
    return (
      <div className="flex items-center justify-center min-h-[calc(100vh-120px)]">
        <div className="text-center">
          <p className="text-white/70">Failed to load profile</p>
          <Button onClick={loadProfile} className="mt-4">
            Retry
          </Button>
        </div>
      </div>
    )
  }

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      <div className="mb-8">
        <h1 className="text-4xl font-bold mb-3 flex items-center gap-3">
          <User className="w-10 h-10 text-[#B899D6]" />
          <span className="bg-gradient-to-r from-white via-[#B899D6] to-white bg-clip-text text-transparent">
            Account Settings
          </span>
        </h1>
        <p className="text-lg text-white/70">
          Manage your account information and preferences
        </p>
      </div>

      {error && (
        <div className="mb-4 p-4 bg-red-900/20 backdrop-blur-md border border-red-500/30 rounded-xl text-red-200">
          {error}
        </div>
      )}

      {success && (
        <div className="mb-4 p-4 bg-green-900/20 backdrop-blur-md border border-green-500/30 rounded-xl text-green-200">
          {success}
        </div>
      )}

      {/* Profile Information */}
      <Card className="mb-6 bg-[#271E37]/40 backdrop-blur-md border-[#8A6FA0]/30">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <User className="w-5 h-5" />
            Profile Information
          </CardTitle>
          <CardDescription>
            Update your username, email, and profile picture
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleUpdateProfile} className="space-y-6">
            {/* Avatar Section */}
            <div className="space-y-4">
              <Label>Profile Picture</Label>
              <div className="flex items-start gap-6">
                <Avatar className="w-24 h-24">
                  <AvatarImage src={avatarPreview || profile.avatar} />
                  <AvatarFallback>
                    {profile.username.charAt(0).toUpperCase()}
                  </AvatarFallback>
                </Avatar>
                <div className="flex-1 space-y-4">
                  <div className="flex gap-2">
                    <Button
                      type="button"
                      variant={
                        avatarInputType === "url" ? "default" : "outline"
                      }
                      size="sm"
                      onClick={() => setAvatarInputType("url")}
                    >
                      <LinkIcon className="w-4 h-4" />
                      URL
                    </Button>
                    <Button
                      type="button"
                      variant={
                        avatarInputType === "upload" ? "default" : "outline"
                      }
                      size="sm"
                      onClick={() => setAvatarInputType("upload")}
                    >
                      <Upload className="w-4 h-4" />
                      Upload
                    </Button>
                  </div>
                  {avatarInputType === "url" ? (
                    <Input
                      type="url"
                      placeholder="https://example.com/avatar.jpg"
                      value={avatar}
                      onChange={handleAvatarUrlChange}
                    />
                  ) : (
                    <div>
                      <Input
                        type="file"
                        accept="image/*"
                        onChange={handleAvatarFileChange}
                        className="cursor-pointer"
                      />
                      <p className="text-sm text-muted-foreground mt-2">
                        Maximum file size: 5MB
                      </p>
                    </div>
                  )}
                </div>
              </div>
            </div>

            <Separator />

            {/* Username */}
            <div className="space-y-2">
              <Label htmlFor="username">Username</Label>
              <Input
                id="username"
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                required
                minLength={3}
                maxLength={30}
              />
              <p className="text-sm text-muted-foreground">
                Your username must be unique and between 3-30 characters
              </p>
            </div>

            {/* Email */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label htmlFor="email">Email Address</Label>
                {profile.isEmailVerified ? (
                  <div className="flex items-center gap-2 text-green-500 text-sm">
                    <CheckCircle2 className="w-4 h-4" />
                    Verified
                  </div>
                ) : (
                  <div className="flex items-center gap-2">
                    <div className="flex items-center gap-2 text-yellow-500 text-sm">
                      <XCircle className="w-4 h-4" />
                      Not Verified
                    </div>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={handleResendVerification}
                      disabled={resendingVerification}
                    >
                      {resendingVerification ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" />
                          Sending...
                        </>
                      ) : (
                        <>
                          <Mail className="w-4 h-4" />
                          Resend Verification
                        </>
                      )}
                    </Button>
                  </div>
                )}
              </div>
              <Input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
              <p className="text-sm text-muted-foreground">
                {profile.isEmailVerified
                  ? "Changing your email will require verification"
                  : "Please verify your email address"}
              </p>
            </div>

            <Button type="submit" disabled={updatingProfile}>
              {updatingProfile ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Updating...
                </>
              ) : (
                "Update Profile"
              )}
            </Button>
          </form>
        </CardContent>
      </Card>

      {/* Password Change (only for local accounts) */}
      {profile.provider === "local" && (
        <Card className="bg-[#271E37]/40 backdrop-blur-md border-[#8A6FA0]/30">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Lock className="w-5 h-5" />
              Change Password
            </CardTitle>
            <CardDescription>
              Update your password to keep your account secure
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleChangePassword} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="currentPassword">Current Password</Label>
                <Input
                  id="currentPassword"
                  type="password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="newPassword">New Password</Label>
                <Input
                  id="newPassword"
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  required
                  minLength={8}
                />
                <p className="text-sm text-muted-foreground">
                  Password must be at least 8 characters long
                </p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="confirmPassword">Confirm New Password</Label>
                <Input
                  id="confirmPassword"
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  required
                  minLength={8}
                />
              </div>

              <Button type="submit" disabled={changingPassword}>
                {changingPassword ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Changing...
                  </>
                ) : (
                  "Change Password"
                )}
              </Button>
            </form>
          </CardContent>
        </Card>
      )}

      {/* OAuth Account Info */}
      {profile.provider !== "local" && (
        <Card className="mt-6 bg-[#271E37]/40 backdrop-blur-md border-[#8A6FA0]/30">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Lock className="w-5 h-5" />
              Account Type
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground">
              Your account is linked with{" "}
              {profile.provider === "github" ? "GitHub" : "Google"}. Password
              changes are not available for OAuth accounts.
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
