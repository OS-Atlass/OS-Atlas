"use client"

import { useState, useEffect, useMemo, useRef } from "react"
import { useRouter } from "next/navigation"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Eye, EyeOff } from "lucide-react"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  Field,
  FieldDescription,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import {
  signUpWithEmail,
  signInWithOAuth,
  clearRateLimitState,
} from "@/lib/supabaseAuth"

export function SignupForm({
  className,
  ...props
}: React.ComponentProps<"div">) {
  const router = useRouter()
  const [name, setName] = useState("")
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [confirmPassword, setConfirmPassword] = useState("")
  const [showPassword, setShowPassword] = useState(false)
  const [emailLoading, setEmailLoading] = useState(false)
  const [githubLoading, setGithubLoading] = useState(false)
  const [googleLoading, setGoogleLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [lastSignupAttempt, setLastSignupAttempt] = useState<number>(0)
  const [currentTime, setCurrentTime] = useState<number>(() => Date.now())
  const [blockedUntil, setBlockedUntil] = useState<number | null>(null)

  // Cooldown constant - matches MIN_REQUEST_INTERVAL in supabaseAuth.ts (5 seconds)
  const COOLDOWN_INTERVAL_MS = 5000

  // Use ref to prevent multiple simultaneous submissions (React Strict Mode protection)
  const isSubmittingRef = useRef(false)
  const lastAttemptedEmailRef = useRef<string>("")

  // Check for persistent rate limit state from localStorage
  useEffect(() => {
    const checkRateLimit = () => {
      try {
        const stored = localStorage.getItem("supabase_auth_rate_limit")
        if (stored) {
          const state = JSON.parse(stored)
          if (state.blockedUntil && state.blockedUntil > Date.now()) {
            setBlockedUntil(state.blockedUntil)
            const waitTime = Math.ceil((state.blockedUntil - Date.now()) / 1000)
            setError(
              `Too many signup attempts. Please wait ${waitTime} seconds before trying again.`
            )
          } else {
            setBlockedUntil(null)
          }
        }
      } catch {
        // Ignore parse errors
      }
    }

    checkRateLimit()
    const interval = setInterval(checkRateLimit, 1000) // Check every second
    return () => clearInterval(interval)
  }, [])

  // Update current time periodically to check cooldown status
  useEffect(() => {
    if (lastSignupAttempt > 0 || blockedUntil) {
      const interval = setInterval(() => {
        const now = Date.now()
        setCurrentTime(now)

        // Check if block has expired
        if (blockedUntil && blockedUntil <= now) {
          setBlockedUntil(null)
          if (error?.includes("wait")) {
            setError(null)
          }
        }

        // Clear error if cooldown period has passed (5 seconds to match rate limiting)
        if (
          lastSignupAttempt > 0 &&
          now - lastSignupAttempt >= COOLDOWN_INTERVAL_MS &&
          error?.includes("wait") &&
          !blockedUntil
        ) {
          setError(null)
        }
      }, 100) // Update every 100ms for smooth cooldown tracking

      return () => {
        clearInterval(interval)
      }
    }
  }, [lastSignupAttempt, error, currentTime, blockedUntil])

  // Calculate cooldown status based on lastSignupAttempt and blockedUntil
  const isCooldownActive = useMemo(() => {
    // Use currentTime state instead of Date.now() to avoid impure function calls
    const now = currentTime
    // 5 seconds to match MIN_REQUEST_INTERVAL in supabaseAuth.ts
    const basicCooldown =
      lastSignupAttempt > 0 && now - lastSignupAttempt < COOLDOWN_INTERVAL_MS
    const rateLimitBlock = blockedUntil && blockedUntil > now
    return basicCooldown || rateLimitBlock || false
  }, [lastSignupAttempt, blockedUntil, currentTime])

  // Calculate remaining wait time
  const remainingWaitTime = useMemo(() => {
    // Use currentTime state instead of Date.now() to avoid impure function calls
    const now = currentTime
    if (blockedUntil && blockedUntil > now) {
      return Math.ceil((blockedUntil - now) / 1000)
    }
    if (lastSignupAttempt > 0) {
      // 5 seconds to match MIN_REQUEST_INTERVAL in supabaseAuth.ts
      const remaining = COOLDOWN_INTERVAL_MS - (now - lastSignupAttempt)
      return remaining > 0 ? Math.ceil(remaining / 1000) : 0
    }
    return 0
  }, [blockedUntil, lastSignupAttempt, currentTime])

  // Debounce function to prevent rapid submissions
  const handleEmailSignup = async (e: React.FormEvent) => {
    e.preventDefault()
    e.stopPropagation() // Prevent event bubbling

    // Prevent multiple simultaneous submissions (React Strict Mode + double clicks)
    if (isSubmittingRef.current) {
      return
    }

    // Prevent if already loading or blocked
    if (emailLoading || githubLoading || googleLoading || isCooldownActive) {
      return
    }

    setError(null)

    // Check for persistent rate limit block
    try {
      const stored = localStorage.getItem("supabase_auth_rate_limit")
      if (stored) {
        const state = JSON.parse(stored)
        if (state.blockedUntil && state.blockedUntil > Date.now()) {
          const waitTime = Math.ceil((state.blockedUntil - Date.now()) / 1000)
          setError(
            `Too many signup attempts. Please wait ${waitTime} seconds before trying again.`
          )
          setBlockedUntil(state.blockedUntil)
          return
        }
      }
    } catch {
      // Ignore parse errors
    }

    // Prevent multiple rapid submissions (rate limiting protection)
    // 5 seconds to match MIN_REQUEST_INTERVAL in supabaseAuth.ts
    const now = Date.now()
    const timeSinceLastAttempt = now - lastSignupAttempt
    if (timeSinceLastAttempt < COOLDOWN_INTERVAL_MS) {
      const remainingTime = (
        (COOLDOWN_INTERVAL_MS - timeSinceLastAttempt) /
        1000
      ).toFixed(1)
      setError(`Please wait ${remainingTime} seconds before trying again.`)
      return
    }

    // Validate passwords match
    if (password !== confirmPassword) {
      setError("Passwords don't match!")
      return
    }

    // Validate password requirements
    const passwordErrors: string[] = []
    if (password.length < 8) {
      passwordErrors.push("Password must be at least 8 characters long")
    }
    if (!/[A-Z]/.test(password)) {
      passwordErrors.push("Password must contain at least one uppercase letter")
    }
    if (!/[a-z]/.test(password)) {
      passwordErrors.push("Password must contain at least one lowercase letter")
    }
    if (!/[0-9]/.test(password)) {
      passwordErrors.push("Password must contain at least one number")
    }
    if (!/[!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?]/.test(password)) {
      passwordErrors.push(
        "Password must contain at least one special character"
      )
    }

    if (passwordErrors.length > 0) {
      setError("Password requirements:\n" + passwordErrors.join("\n"))
      return
    }

    // Generate username from name (remove spaces, lowercase, keep only alphanumeric, underscore, hyphen)
    let username = name.trim().toLowerCase().replace(/\s+/g, "")
    // Remove any special characters except underscore and hyphen
    username = username.replace(/[^a-z0-9_-]/g, "")

    if (!username || username.length < 3) {
      setError(
        "Name must be at least 3 characters long and contain only letters, numbers, spaces, underscores, or hyphens"
      )
      return
    }

    if (username.length > 30) {
      setError(
        "Name is too long. Please use a shorter name (max 30 characters)."
      )
      return
    }

    // Clear rate limit state only if email is different from last signup attempt
    const trimmedEmail = email.trim()
    if (
      lastAttemptedEmailRef.current &&
      lastAttemptedEmailRef.current !== trimmedEmail
    ) {
      // User is trying to sign up with a different email - clear rate limit state
      clearRateLimitState()
      setBlockedUntil(null)
      setError(null)
      setLastSignupAttempt(0)
    }

    // Mark as submitting to prevent duplicate submissions
    isSubmittingRef.current = true
    setEmailLoading(true)
    setError(null)
    setLastSignupAttempt(now)
    lastAttemptedEmailRef.current = trimmedEmail // Track the email used in signup attempt

    try {
      await signUpWithEmail(trimmedEmail, password, username)

      // Dispatch event to notify AuthContext
      window.dispatchEvent(
        new CustomEvent("auth-token-stored", { detail: { isNewLogin: true } })
      )

      // Redirect to dashboard
      router.push("/dashboard")
    } catch (err) {
      console.error("Signup error:", err)

      const errorMessage =
        err instanceof Error ? err.message : "Signup failed. Please try again."

      // Handle rate limiting errors
      if (
        errorMessage.includes("2 seconds") ||
        errorMessage.includes("rate limit") ||
        errorMessage.includes("Too Many Requests") ||
        errorMessage.includes("security purposes") ||
        errorMessage.includes("wait")
      ) {
        setError(errorMessage)
        setEmailLoading(false)
        isSubmittingRef.current = false // Reset on error

        // Update blockedUntil from localStorage if available
        try {
          const stored = localStorage.getItem("supabase_auth_rate_limit")
          if (stored) {
            const state = JSON.parse(stored)
            if (state.blockedUntil) {
              setBlockedUntil(state.blockedUntil)
            }
          }
        } catch {
          // Ignore parse errors
        }

        // Set a longer cooldown for rate limit errors
        setLastSignupAttempt(Date.now())
        return
      }

      // If account already exists and auto-signin failed, show error
      if (
        errorMessage.includes("already exists") ||
        errorMessage.includes("already registered") ||
        errorMessage.includes("use the login page")
      ) {
        setError(
          errorMessage ||
          "An account with this email already exists. Please use the login page to sign in."
        )
        // Don't redirect automatically - let user decide
        setEmailLoading(false)
        isSubmittingRef.current = false // Reset on error
        return
      }

      setError(errorMessage)
      setEmailLoading(false)
      isSubmittingRef.current = false // Reset on error
    }
    // Note: No finally block needed - all error paths reset isSubmittingRef immediately,
    // and on success we redirect (router.push) so the component may unmount.
    // The cooldown logic (isCooldownActive, lastSignupAttempt) already prevents rapid re-submissions.
  }

  const handleGitHubSignup = async (e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setGithubLoading(true)
    setError(null)
    try {
      // Store redirect URL before OAuth redirect (default to dashboard)
      localStorage.setItem("auth_redirect", "/dashboard")
      await signInWithOAuth("github", true) // true indicates this is signup
      // Note: signInWithOAuth redirects, so we don't need to set loading to false
    } catch (err) {
      const errorMessage =
        err instanceof Error ? err.message : "GitHub signup failed"
      setError(errorMessage)
      setGithubLoading(false)
    }
  }

  const handleGoogleSignup = async (e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setGoogleLoading(true)
    setError(null)
    try {
      // Store redirect URL before OAuth redirect (default to dashboard)
      localStorage.setItem("auth_redirect", "/dashboard")
      await signInWithOAuth("google", true) // true indicates this is signup
      // Note: signInWithOAuth redirects, so we don't need to set loading to false
    } catch (err) {
      const errorMessage =
        err instanceof Error ? err.message : "Google signup failed"
      setError(errorMessage)
      setGoogleLoading(false)
    }
  }

  return (
    <div className={cn("flex flex-col gap-6", className)} {...props}>
      <Card className="backdrop-blur-3xl bg-gradient-to-b from-white/10 to-black/20 border-white/10 shadow-2xl rounded-[32px] overflow-hidden max-w-5xl w-full mx-auto ring-1 ring-white/5">
        <div className="grid grid-cols-1 md:grid-cols-2">
          {/* Left Column: Image */}
          <div className="relative hidden md:block h-full min-h-[600px]">
            <img
              src="/logo.png"
              alt="OS Atlas Logo"
              className="absolute inset-0 w-full h-full object-contain p-20"
            />
          </div>

          {/* Right Column: Form */}
          <div className="flex flex-col justify-center p-8 md:p-10">
            <CardHeader className="space-y-1 text-left p-0 mb-8">
              <div className="md:hidden flex justify-center mb-4">
                <svg
                  className="size-8 text-[#6C5DD3]"
                  fill="currentColor"
                  viewBox="0 0 24 24"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <path d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12" />
                </svg>
              </div>
              <CardTitle className="text-3xl font-bold text-white tracking-tight">Create an Account</CardTitle>
            </CardHeader>

            <CardContent className="space-y-6 p-0">
              {error && (
                <div className="animate-in fade-in slide-in-from-top-2 rounded-lg border border-red-500/50 bg-red-500/10 px-3 py-2 text-xs text-red-100 backdrop-blur-sm whitespace-pre-line">
                  {error}
                </div>
              )}

              <form onSubmit={handleEmailSignup} className="space-y-4">
                <FieldGroup className="-space-y-4">
                  <Field>
                    <Input
                      id="name"
                      type="text"
                      placeholder="Full Name"
                      value={name}
                      onChange={(e) => {
                        setName(e.target.value)
                        setError(null)
                      }}
                      required
                      minLength={3}
                      className="bg-white/5 border-white/10 text-white placeholder:text-white/40 focus:border-white/20 focus:ring-1 focus:ring-white/20 rounded-full h-12 px-6 transition-all"
                    />
                  </Field>
                  <Field>
                    <Input
                      id="email"
                      type="email"
                      placeholder="Email Address"
                      value={email}
                      onChange={(e) => {
                        setEmail(e.target.value)
                        setError(null)
                      }}
                      required
                      className="bg-white/5 border-white/10 text-white placeholder:text-white/40 focus:border-white/20 focus:ring-1 focus:ring-white/20 rounded-full h-12 px-6 transition-all"
                    />
                  </Field>

                  <div className="grid grid-cols-2 gap-4">
                    <Field>
                      <div className="relative">
                        <Input
                          id="password"
                          type={showPassword ? "text" : "password"}
                          placeholder="Password"
                          value={password}
                          onChange={(e) => {
                            setPassword(e.target.value)
                            setError(null)
                          }}
                          required
                          minLength={8}
                          className="bg-white/5 border-white/10 text-white placeholder:text-white/40 focus:border-white/20 focus:ring-1 focus:ring-white/20 rounded-full h-12 px-6 pr-12 transition-all"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword(!showPassword)}
                          className="absolute right-4 top-1/2 -translate-y-1/2 text-white/40 hover:text-white transition-colors"
                        >
                          {showPassword ? (
                            <EyeOff className="size-5" />
                          ) : (
                            <Eye className="size-5" />
                          )}
                        </button>
                      </div>
                    </Field>

                    <Field>
                      <Input
                        id="confirmPassword"
                        type="password"
                        placeholder="Confirm Password"
                        value={confirmPassword}
                        onChange={(e) => {
                          setConfirmPassword(e.target.value)
                          setError(null)
                        }}
                        required
                        minLength={8}
                        className="bg-white/5 border-white/10 text-white placeholder:text-white/40 focus:border-white/20 focus:ring-1 focus:ring-white/20 rounded-full h-12 px-6 transition-all"
                      />
                    </Field>
                  </div>
                </FieldGroup>

                <Button
                  type="submit"
                  className="w-full bg-white text-black hover:bg-white/90 rounded-full h-12 font-medium text-base transition-all shadow-lg hover:shadow-xl transform hover:-translate-y-0.5"
                  disabled={emailLoading || githubLoading || googleLoading}
                >
                  {emailLoading ? (
                    <div className="flex items-center justify-center gap-2">
                      <div className="h-4 w-4 animate-spin rounded-full border-2 border-black border-t-transparent" />
                      Creating Account...
                    </div>
                  ) : (
                    "Create Account"
                  )}
                </Button>

                <div className="flex items-center space-x-2 mt-4">
                  <input type="checkbox" id="terms" className="rounded border-white/10 bg-white/5 text-[#6C5DD3] focus:ring-[#6C5DD3]" required />
                  <label htmlFor="terms" className="text-xs text-white/50">
                    I agree to the <a href="#" className="text-white font-medium underline">Terms & Conditions</a>
                  </label>
                </div>
              </form>

              <div className="relative py-4">
                <div className="absolute inset-0 flex items-center">
                  <span className="w-full border-t border-white/10" />
                </div>
                <div className="relative flex justify-center text-xs uppercase tracking-wider">
                  <span className="bg-[#1E1E1E] px-2 text-white/40">
                    Or continue with
                  </span>
                </div>
              </div>

              <div className="flex gap-4 w-full">
                <Button
                  variant="outline"
                  className="flex-1 bg-white/5 border-white/10 text-white hover:bg-white/10 hover:text-white h-12 rounded-full transition-all"
                  onClick={handleGoogleSignup}
                  disabled={emailLoading || githubLoading || googleLoading}
                >
                  <svg
                    className="mr-2 size-5"
                    aria-hidden="true"
                    focusable="false"
                    data-prefix="fab"
                    data-icon="google"
                    role="img"
                    xmlns="http://www.w3.org/2000/svg"
                    viewBox="0 0 48 48"
                  >
                    <path
                      fill="#FFC107"
                      d="M43.611,20.083H42V20H24v8h11.303c-1.649,4.657-6.08,8-11.303,8c-6.627,0-12-5.373-12-12c0-6.627,5.373-12,12-12c3.059,0,5.842,1.154,7.961,3.039l5.657-5.657C34.046,6.053,29.268,4,24,4C12.955,4,4,12.955,4,24c0,11.045,8.955,20,20,20c11.045,0,20-8.955,20-20C44,22.659,43.862,21.35,43.611,20.083z"
                    />
                    <path
                      fill="#FF3D00"
                      d="M6.306,14.691l6.571,4.819C14.655,15.108,18.961,12,24,12c3.059,0,5.842,1.154,7.961,3.039l5.657-5.657C34.046,6.053,29.268,4,24,4C16.318,4,9.656,8.337,6.306,14.691z"
                    />
                    <path
                      fill="#4CAF50"
                      d="M24,44c5.166,0,9.86-1.977,13.409-5.192l-6.19-5.238C29.211,35.091,26.715,36,24,36c-5.202,0-9.619-3.317-11.283-7.946l-6.522,5.025C9.505,39.556,16.227,44,24,44z"
                    />
                    <path
                      fill="#1976D2"
                      d="M43.611,20.083H42V20H24v8h11.303c-0.792,2.237-2.231,4.166-4.087,5.571c0.001-0.001,0.002-0.001,0.003-0.002l6.19,5.238C36.971,39.205,44,34,44,24C44,22.659,43.862,21.35,43.611,20.083z"
                    />
                  </svg>
                  Google
                </Button>
                <Button
                  variant="outline"
                  className="flex-1 bg-white/5 border-white/10 text-white hover:bg-white/10 hover:text-white h-12 rounded-full transition-all"
                  onClick={handleGitHubSignup}
                  disabled={emailLoading || githubLoading || googleLoading}
                >
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    viewBox="0 0 24 24"
                    className="mr-2 size-5"
                    fill="currentColor"
                  >
                    <path d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12" />
                  </svg>
                  GitHub
                </Button>
              </div>

              <div className="text-center mt-6">
                <p className="text-white/50 text-sm font-normal">
                  Already have an account? <a href="/login" className="text-white font-medium hover:underline">Log in</a>
                </p>
              </div>
            </CardContent>
          </div>
        </div>
      </Card>
    </div>
  )
}
