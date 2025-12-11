"use client"

import * as React from "react"
import { useRouter, useSearchParams } from "next/navigation"
import Image from "next/image"
import { motion } from "framer-motion"
import { Eye, EyeOff, Loader2, Lock, Mail, ArrowRight, AlertCircle } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import Link from "next/link"

export function LoginForm() {
  const router = useRouter()
  const searchParams = useSearchParams()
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
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_BASE_URL}/api/auth/login`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          credentials: "include", // Important: allows cookies to be sent/received
          body: JSON.stringify(formData),
        }
      )

      const data = await response.json()

      if (!response.ok) {
        // Check if this is a mentor login required error
        if (data.error === "mentor_login_required") {
          router.push(
            `/login?error=mentor_login_required&message=${encodeURIComponent(data.message || "You are a mentor. Please use the 'Login as Mentor' button with Google OAuth.")}`
          )
          return
        }
        throw new Error(data.error || "Login failed")
      }

      // Store user data in localStorage for AuthContext
      if (data.user) {
        localStorage.setItem("user", JSON.stringify(data.user))
        // Also store a flag to indicate cookie-based auth
        localStorage.setItem("authProvider", "local")
        localStorage.setItem("isAuthenticated", "true")
      }

      // Use redirectPath from backend response if available (for mentor redirect)
      // Otherwise use redirect param, localStorage, or default to dashboard
      const redirectParam = searchParams.get("redirect")
      const storedRedirect = localStorage.getItem("auth_redirect")
      const redirectPath =
        data.redirectPath || redirectParam || storedRedirect || "/dashboard"

      // Clear stored redirect after use
      if (storedRedirect) {
        localStorage.removeItem("auth_redirect")
      }

      // Use router.push - AuthContext will detect user in localStorage and verify via cookies
      toast.success("Logged in successfully")
      router.push(redirectPath)
    } catch (err) {
      const message = err instanceof Error ? err.message : "An unexpected error occurred"
      setError(message)
      toast.error(message)
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="w-full lg:grid lg:min-h-[700px] lg:grid-cols-2 xl:min-h-[900px] rounded-xl overflow-hidden border border-zinc-200 dark:border-zinc-800 shadow-2xl bg-white dark:bg-zinc-950">
      {/* Left Side - Monochrome Visual */}
      <div className="hidden bg-zinc-900 lg:block relative overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_bottom_left,_var(--tw-gradient-stops))] from-zinc-800/50 via-zinc-900 to-black" />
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
          className="absolute top-1/4 left-1/4 h-96 w-96 rounded-full bg-white/5 blur-3xl"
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
          className="absolute bottom-1/4 right-1/4 h-64 w-64 rounded-full bg-zinc-500/10 blur-3xl"
        />

        <div className="relative z-10 flex h-full flex-col items-center justify-center p-10 text-foreground">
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
                width={180}
                height={180}
                className="h-auto w-auto max-h-48 object-contain drop-shadow-2xl"
              />
            </div>
            <h1 className="mb-4 text-4xl font-bold tracking-tight text-transparent bg-clip-text bg-gradient-to-b from-white to-zinc-400">
              Welcome Back
            </h1>
            <p className="max-w-md text-lg text-zinc-400">
              Continue tracking the open source universe. Your insights await.
            </p>
          </motion.div>
        </div>
      </div>

      {/* Right Side - Login Form */}
      <div className="flex items-center justify-center py-12 bg-white dark:bg-zinc-950">
        <motion.div
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          className="mx-auto grid w-full max-w-[450px] gap-6"
        >
          <div className="grid gap-2 text-center">
            <h1 className="text-3xl font-bold text-zinc-950 dark:text-white">Login</h1>
            <p className="text-balance text-zinc-500">
              Enter your email below to login to your account
            </p>
          </div>

          <form onSubmit={handleSubmit} className="grid gap-4">
            <div className="grid gap-2">
              <Label htmlFor="email" className="text-zinc-950 dark:text-white">
                Email
              </Label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-500 pointer-events-none" />
                <Input
                  id="email"
                  name="email"
                  type="email"
                  required
                  value={formData.email}
                  onChange={handleChange}
                  placeholder="john@example.com"
                  className="pl-10 bg-zinc-50 dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800 text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-500 focus-visible:border-white focus-visible:ring-4 focus-visible:ring-white/10 transition-all outline-none"
                />
              </div>
            </div>

            <div className="grid gap-2">
              <div className="flex items-center">
                <Label htmlFor="password" className="text-zinc-950 dark:text-white">
                  Password
                </Label>
              </div>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-500 pointer-events-none" />
                <Input
                  id="password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  required
                  value={formData.password}
                  onChange={handleChange}
                  placeholder="••••••••"
                  className="pl-10 pr-10 bg-zinc-50 dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800 text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-500 focus-visible:border-white focus-visible:ring-4 focus-visible:ring-white/10 transition-all outline-none"
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100"
                  onClick={() => setShowPassword(!showPassword)}
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </Button>
              </div>
              <Link
                href="/forgot-password"
                className="mt-2 block text-sm text-zinc-900 dark:text-zinc-100 hover:text-zinc-700 dark:hover:text-zinc-300"
              >
                Forgot your password?
              </Link>
            </div>

            {error && (
              <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                className="p-3 text-sm text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900 rounded-md flex items-center gap-2"
              >
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{error}</span>
              </motion.div>
            )}

            <Button
              type="submit"
              className="w-full bg-white hover:bg-zinc-100 text-zinc-900 border border-zinc-200 dark:border-zinc-800 shadow-lg shadow-zinc-500/20 transition-all hover:scale-[1.02]"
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
                <span className="w-full border-t border-zinc-200 dark:border-zinc-800" />
              </div>
              <div className="relative flex justify-center text-xs uppercase">
                <span className="bg-white dark:bg-zinc-950 px-2 text-zinc-500">
                  Or continue with
                </span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <Button
                variant="outline"
                className="bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800 text-zinc-900 dark:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-800"
                onClick={async () => {
                  try {
                    // Store redirect URL before OAuth
                    const redirectParam = searchParams.get("redirect")
                    const storedRedirect = localStorage.getItem("auth_redirect")
                    if (redirectParam) {
                      localStorage.setItem("auth_redirect", redirectParam)
                    } else if (storedRedirect) {
                      // Keep existing redirect from localStorage (e.g., from pricing page)
                      // Don't overwrite it
                    } else {
                      // Default to dashboard if no redirect specified
                      localStorage.setItem("auth_redirect", "/dashboard")
                    }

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
                className="bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800 text-zinc-900 dark:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-800"
                onClick={async () => {
                  try {
                    // Store redirect URL before OAuth
                    const redirectParam = searchParams.get("redirect")
                    const storedRedirect = localStorage.getItem("auth_redirect")
                    if (redirectParam) {
                      localStorage.setItem("auth_redirect", redirectParam)
                    } else if (storedRedirect) {
                      // Keep existing redirect from localStorage (e.g., from pricing page)
                      // Don't overwrite it
                    } else {
                      // Default to dashboard if no redirect specified
                      localStorage.setItem("auth_redirect", "/dashboard")
                    }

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

            <p className="text-xs text-center text-zinc-500">
              Use the same email address from your mentor application.
            </p>

            <Button
              variant="outline"
              className="w-full bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800 text-zinc-900 dark:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-800 hover:border-zinc-300 dark:hover:border-zinc-700 hover:text-zinc-900 dark:hover:text-zinc-100"
              onClick={async () => {
                try {
                  // Store flag to indicate this is a mentor login attempt
                  localStorage.setItem("mentor_login_attempt", "true")
                  // Store redirect URL before OAuth - mentors should go to mentor portal
                  localStorage.setItem("auth_redirect", "/mentor-portal")

                  const { signInWithOAuth } = await import("@/lib/supabaseAuth")
                  await signInWithOAuth("google", false) // false = login, not signup
                } catch (err) {
                  console.error("Google OAuth error:", err)
                  setError(
                    err instanceof Error ? err.message : "Mentor login failed"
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
              Login as Mentor
            </Button>
          </form>

          <div className="mt-4 text-center text-sm text-zinc-500">
            Don&apos;t have an account?{" "}
            <Link
              href="/signup"
              className="underline hover:text-zinc-900 dark:hover:text-white transition-colors"
            >
              Sign up
            </Link>
          </div>
        </motion.div>
      </div>
    </div>
  )
}
