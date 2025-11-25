"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import Image from "next/image"
import { motion } from "framer-motion"
import { Eye, EyeOff, Loader2, Lock, Mail, ArrowRight } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import Link from "next/link"

export function LoginForm() {
  const router = useRouter()
  const [isLoading, setIsLoading] = React.useState(false)
  const [showPassword, setShowPassword] = React.useState(false)
  const [error, setError] = React.useState<string | null>(null)
  const [formData, setFormData] = React.useState({
    email: "",
    password: "",
  })

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target
    setFormData((prev) => ({ ...prev, [name]: value }))
    setError(null)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoading(true)
    setError(null)

    try {
      const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:4000"
      
      // Try Supabase auth first (for mentors and Supabase users)
      let response = await fetch(
        `${API_BASE_URL}/api/supabase-auth/login`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          credentials: "include",
          body: JSON.stringify(formData),
        }
      )

      let data = await response.json()

      // If Supabase login fails, try the old MongoDB auth route (for legacy users)
      if (!response.ok) {
        response = await fetch(
          `${API_BASE_URL}/api/auth/login`,
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
            },
            credentials: "include",
            body: JSON.stringify(formData),
          }
        )

        data = await response.json()
      }

      if (!response.ok) {
        throw new Error(data.error || "Invalid email or password")
      }

      // Store tokens if provided - use auth_token key for compatibility with getToken()
      if (data.accessToken) {
        localStorage.setItem("auth_token", data.accessToken) // Use auth_token key
        localStorage.setItem("access_token", data.accessToken) // Also store as access_token for compatibility
        if (data.refreshToken) {
          localStorage.setItem("refresh_token", data.refreshToken)
        }
        if (data.supabaseSession?.access_token) {
          localStorage.setItem("supabase_session", data.supabaseSession.access_token)
        }
      }

      // Store minimal auth flag
      localStorage.setItem("isAuthenticated", "true")
      localStorage.setItem("authProvider", "local")

      // Store user data
      if (data.user) {
        // Ensure isMentor is set (check both user object and separate field for backward compatibility)
        if (data.isMentor !== undefined && !data.user.isMentor) {
          data.user.isMentor = data.isMentor
        }
        // Make sure isMentor is explicitly set
        data.user.isMentor = data.user.isMentor || data.isMentor || false
        
        console.log("🔍 Login - Raw user data from backend:", data.user)
        console.log("🔍 Login - isMentor flag:", data.user.isMentor)
        
        localStorage.setItem("user", JSON.stringify(data.user))
        
        // If isMentor is false, double-check with backend API
        let isMentor = data.user.isMentor || false
        const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:4000"
        if (!isMentor && data.accessToken) {
          // Check mentor status from backend
          try {
            const statusResponse = await fetch(`${API_BASE}/api/mentor/check-status`, {
              headers: {
                Authorization: `Bearer ${data.accessToken}`,
              },
            })
            if (statusResponse.ok) {
              const statusData = await statusResponse.json()
              isMentor = statusData.isMentor || false
              if (isMentor) {
                // Update user object with correct isMentor flag
                data.user.isMentor = true
                localStorage.setItem("user", JSON.stringify(data.user))
                console.log("✅ Updated user isMentor flag to true from backend check")
              } else {
                console.log("⚠️ User is not marked as mentor in database. Please contact admin to set isMentor: true")
              }
            }
          } catch (err) {
            console.error("Error checking mentor status:", err)
          }
        }
        
        console.log("🔍 Login - Final isMentor:", isMentor, "User data:", data.user)
        
        // Trigger AuthContext update
        window.dispatchEvent(
          new CustomEvent("auth-token-stored", {
            detail: { isNewLogin: true, forceVerify: true },
          })
        )
        
        // Redirect immediately based on isMentor flag
        if (isMentor) {
          console.log("✅ Redirecting mentor to /mentor-portal")
          // Use replace to prevent back button issues
          router.replace("/mentor-portal")
        } else {
          console.log("✅ Redirecting user to /dashboard")
          router.replace("/dashboard")
        }
      } else {
        router.push("/dashboard")
      }
    } catch (err) {
      console.error("Login error:", err)
      if (err instanceof Error) {
        // Check if it's a connection error
        if (err.message.includes("Failed to fetch") || err.message.includes("ERR_CONNECTION_REFUSED")) {
          setError("Cannot connect to server. Please make sure the backend server is running on port 4000.")
        } else {
          setError(err.message)
        }
      } else {
        setError("An unexpected error occurred")
      }
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="w-full lg:grid lg:min-h-[600px] lg:grid-cols-2 xl:min-h-[800px] rounded-xl overflow-hidden border border-[#271E37] shadow-2xl">
      {/* Left Side - Cosmic Visual */}
      <div className="hidden bg-[#0F0B18] lg:block relative overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-[#271E37]/40 via-[#0F0B18] to-[#0F0B18]" />
        <div className="absolute inset-0 bg-[url('https://grainy-gradients.vercel.app/noise.svg')] opacity-20 mix-blend-soft-light" />

        {/* Animated Orbs */}
        <motion.div
          animate={{
            scale: [1, 1.2, 1],
            opacity: [0.3, 0.5, 0.3],
          }}
          transition={{
            duration: 8,
            repeat: Infinity,
            ease: "easeInOut",
          }}
          className="absolute top-1/4 left-1/4 h-96 w-96 rounded-full bg-[#8A6FA0]/20 blur-3xl"
        />
        <motion.div
          animate={{
            scale: [1, 1.5, 1],
            opacity: [0.2, 0.4, 0.2],
          }}
          transition={{
            duration: 10,
            repeat: Infinity,
            ease: "easeInOut",
            delay: 1,
          }}
          className="absolute bottom-1/4 right-1/4 h-64 w-64 rounded-full bg-[#533F67]/20 blur-3xl"
        />

        <div className="relative z-10 flex h-full flex-col items-center justify-center p-10 text-white">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="text-center"
          >
            <div className="mb-8 flex justify-center">
              <Image
                src="/logo.png"
                alt="OS Atlas Logo"
                width={240}
                height={240}
                className="h-40 w-40 object-contain drop-shadow-2xl"
              />
            </div>
            <h1 className="mb-4 text-4xl font-bold tracking-tight text-transparent bg-clip-text bg-gradient-to-b from-white to-white/60">
              Welcome Back
            </h1>
            <p className="max-w-md text-lg text-[#8A6FA0]">
              Continue tracking the open source universe. Your insights await.
            </p>
          </motion.div>
        </div>
      </div>

      {/* Right Side - Login Form */}
      <div className="flex items-center justify-center py-12 bg-[#0F0B18]">
        <motion.div
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          className="mx-auto grid w-[350px] gap-6"
        >
          <div className="grid gap-2 text-center">
            <h1 className="text-3xl font-bold text-white">Login</h1>
            <p className="text-balance text-white/70">
              Enter your email below to login to your account
            </p>
          </div>

          <form onSubmit={handleSubmit} className="grid gap-4">
            <div className="grid gap-2">
              <Label htmlFor="email" className="text-white">
                Email
              </Label>
              <div className="relative">
                <Mail className="absolute left-3 top-3 h-4 w-4 text-white/50" />
                <Input
                  id="email"
                  name="email"
                  type="email"
                  required
                  value={formData.email}
                  onChange={handleChange}
                  className="pl-10 bg-[#1A1528]/50 border-[#271E37] text-white placeholder:text-white/50 focus:border-[#8A6FA0] focus:ring-[#8A6FA0]/20"
                />
              </div>
            </div>

            <div className="grid gap-2">
              <div className="flex items-center">
                <Label htmlFor="password" className="text-white">
                  Password
                </Label>
              </div>
              <div className="relative">
                <Lock className="absolute left-3 top-3 h-4 w-4 text-white/50" />
                <Input
                  id="password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  required
                  value={formData.password}
                  onChange={handleChange}
                  className="pl-10 pr-10 bg-[#1A1528]/50 border-[#271E37] text-white placeholder:text-white/50 focus:border-[#8A6FA0] focus:ring-[#8A6FA0]/20"
                />
                <Link
                  href="/forgot-password"
                  className="mt-2 block text-sm text-[#B899D6] hover:text-[#8A6FA0]"
                >
                  Forgot your password?
                </Link>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent text-white/50 hover:text-white"
                  onClick={() => setShowPassword(!showPassword)}
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </Button>
              </div>
            </div>

            {error && (
              <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                className="p-3 text-sm text-red-400 bg-red-950/30 border border-red-900/50 rounded-md"
              >
                {error}
              </motion.div>
            )}

            <Button
              type="submit"
              className="w-full bg-[#8A6FA0] hover:bg-[#6A4F7F] text-white shadow-lg shadow-[#8A6FA0]/20 transition-all hover:scale-[1.02]"
              disabled={isLoading}
            >
              {isLoading ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <>
                  Login <ArrowRight className="ml-2 h-4 w-4" />
                </>
              )}
            </Button>

            <div className="relative">
              <div className="absolute inset-0 flex items-center">
                <span className="w-full border-t border-[#271E37]" />
              </div>
              <div className="relative flex justify-center text-xs uppercase">
                <span className="bg-[#0F0B18] px-2 text-[#533F67]">
                  Or continue with
                </span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <Button
                variant="outline"
                className="bg-[#1A1528]/50 border-[#271E37] text-[#8A6FA0] hover:bg-[#271E37] hover:text-white"
                onClick={async () => {
                  try {
                    const { signInWithOAuth } = await import(
                      "@/lib/supabaseAuth"
                    )
                    await signInWithOAuth("github", false) // false = login, not signup
                  } catch (err) {
                    console.error("GitHub OAuth error:", err)
                    setError(
                      err instanceof Error ? err.message : "GitHub login failed"
                    )
                  }
                }}
                type="button"
              >
                <svg
                  className="mr-2 h-4 w-4"
                  viewBox="0 0 24 24"
                  fill="currentColor"
                >
                  <path d="M12 0c-6.626 0-12 5.373-12 12 0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23.957-.266 1.983-.399 3.003-.404 1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576 4.765-1.589 8.199-6.086 8.199-11.386 0-6.627-5.373-12-12-12z" />
                </svg>
                Github
              </Button>
              <Button
                variant="outline"
                className="bg-[#1A1528]/50 border-[#271E37] text-[#8A6FA0] hover:bg-[#271E37] hover:text-white"
                onClick={async () => {
                  try {
                    const { signInWithOAuth } = await import(
                      "@/lib/supabaseAuth"
                    )
                    await signInWithOAuth("google", false) // false = login, not signup
                  } catch (err) {
                    console.error("Google OAuth error:", err)
                    setError(
                      err instanceof Error ? err.message : "Google login failed"
                    )
                  }
                }}
                type="button"
              >
                <svg className="mr-2 h-4 w-4" viewBox="0 0 24 24">
                  <path
                    d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                    fill="#4285F4"
                  />
                  <path
                    d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                    fill="#34A853"
                  />
                  <path
                    d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                    fill="#FBBC05"
                  />
                  <path
                    d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                    fill="#EA4335"
                  />
                </svg>
                Google
              </Button>
            </div>
          </form>

          <div className="mt-4 text-center text-sm text-[#533F67]">
            Don&apos;t have an account?{" "}
            <Link
              href="/signup"
              className="underline hover:text-[#B899D6] transition-colors"
            >
              Sign up
            </Link>
          </div>
        </motion.div>
      </div>
    </div>
  )
}
