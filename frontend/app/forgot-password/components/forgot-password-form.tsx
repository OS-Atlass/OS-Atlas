import { useState, useEffect, useRef } from "react"
import { useRouter } from "next/navigation"
import Image from "next/image"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Field, FieldDescription, FieldGroup } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { forgotPassword, verifyOTP, resetPassword } from "@/lib/supabaseAuth"
import Link from "next/link"
import { Eye, EyeOff } from "lucide-react"
import { motion } from "framer-motion"

type Step = "email" | "otp" | "password"

export function ForgotPasswordForm({
  className,
  initialEmail = "",
  ..._props
}: React.ComponentProps<"div"> & { initialEmail?: string }) {
  // Suppress unused variable warning - props spread for extensibility
  void _props
  const router = useRouter()
  const [mounted, setMounted] = useState(false)
  const [step, setStep] = useState<Step>("email")
  const [email, setEmail] = useState(initialEmail)
  const [otp, setOtp] = useState("")
  const [newPassword, setNewPassword] = useState("")
  const [confirmPassword, setConfirmPassword] = useState("")
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)

  // Guard to prevent concurrent OTP sends and track if auto-send was attempted
  const isSendingRef = useRef(false)
  const hasAutoSentRef = useRef(false)
  const abortControllerRef = useRef<AbortController | null>(null)
  const transitioningToOtpRef = useRef(false)
  const redirectTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  // Prevent hydration mismatch
  useEffect(() => {
    setMounted(true)
  }, [])

  // Update email when initialEmail changes (from query param)
  useEffect(() => {
    if (initialEmail) {
      setEmail(initialEmail)
    }
  }, [initialEmail])

  // Cleanup timeout on unmount to prevent router.push after component unmounts
  useEffect(() => {
    return () => {
      if (redirectTimeoutRef.current) {
        clearTimeout(redirectTimeoutRef.current)
        redirectTimeoutRef.current = null
      }
    }
  }, [])

  // Auto-send OTP if email is provided from login form
  useEffect(() => {
    // Check if we should send OTP
    if (
      !mounted ||
      !initialEmail ||
      !initialEmail.trim() ||
      step !== "email" ||
      loading ||
      isSendingRef.current ||
      hasAutoSentRef.current
    ) {
      return
    }

    // Set guard to prevent concurrent sends and mark that we've attempted auto-send
    isSendingRef.current = true
    hasAutoSentRef.current = true

    // Create AbortController for this request
    const abortController = new AbortController()
    abortControllerRef.current = abortController

    // Automatically send OTP when email comes from login form
    const sendOTP = async () => {
      // Check if component is still mounted and not aborted
      if (abortController.signal.aborted) {
        return
      }

      // Mark that we're transitioning to prevent cleanup from aborting
      // This must be set BEFORE changing loading state to prevent useEffect re-run from aborting
      transitioningToOtpRef.current = true

      setError(null)
      setSuccess(null)
      setLoading(true)

      try {
        await forgotPassword(initialEmail.trim())

        // Check again if aborted before updating state
        if (abortController.signal.aborted) {
          return
        }

        setSuccess("OTP has been sent to your email. Please check your inbox.")

        // Update step and loading state together
        // React will batch these updates
        // transitioningToOtpRef is already set above to prevent cleanup abort
        setLoading(false)
        setStep("otp")
      } catch (err) {
        // Check if aborted before updating state
        if (abortController.signal.aborted) {
          return
        }

        const errorMessage =
          err instanceof Error
            ? err.message
            : "Failed to send OTP. Please try again."
        setError(errorMessage)
        setLoading(false)
        // Reset refs on error so user can retry
        hasAutoSentRef.current = false
        transitioningToOtpRef.current = false
      } finally {
        isSendingRef.current = false
      }
    }

    sendOTP()

    // Cleanup function to cancel ongoing request on unmount or dependency change
    return () => {
      // Only abort if we're not transitioning to OTP step
      if (!transitioningToOtpRef.current) {
        abortController.abort()
      }
      isSendingRef.current = false
      abortControllerRef.current = null
    }
  }, [mounted, initialEmail, step, loading])

  const handleRequestOTP = async (e: React.FormEvent) => {
    e.preventDefault()

    setError(null)
    setSuccess(null)
    setLoading(true)

    try {
      await forgotPassword(email.trim())
      setSuccess("OTP has been sent to your email. Please check your inbox.")
      setStep("otp")
    } catch (err) {
      const errorMessage =
        err instanceof Error
          ? err.message
          : "Failed to send OTP. Please try again."
      setError(errorMessage)
    } finally {
      setLoading(false)
    }
  }

  const handleVerifyOTP = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setSuccess(null)
    setLoading(true)

    try {
      await verifyOTP(email.trim(), otp.trim())
      setSuccess("OTP verified successfully!")
      setStep("password")
    } catch (err) {
      const errorMessage =
        err instanceof Error ? err.message : "Invalid OTP. Please try again."
      setError(errorMessage)
    } finally {
      setLoading(false)
    }
  }

  // Client-side password validation function
  const validatePassword = (
    password: string
  ): { isValid: boolean; errors: string[] } => {
    const errors: string[] = []

    if (!password) {
      return {
        isValid: false,
        errors: ["Password is required"],
      }
    }

    if (password.length < 8) {
      errors.push("Password must be at least 8 characters long")
    }

    if (!/[A-Z]/.test(password)) {
      errors.push("Password must contain at least one uppercase letter")
    }

    if (!/[a-z]/.test(password)) {
      errors.push("Password must contain at least one lowercase letter")
    }

    if (!/[0-9]/.test(password)) {
      errors.push("Password must contain at least one number")
    }

    if (!/[!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?]/.test(password)) {
      errors.push("Password must contain at least one special character")
    }

    return {
      isValid: errors.length === 0,
      errors,
    }
  }

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setSuccess(null)

    // Clear any existing redirect timeout
    if (redirectTimeoutRef.current) {
      clearTimeout(redirectTimeoutRef.current)
      redirectTimeoutRef.current = null
    }

    // Validate passwords match
    if (newPassword !== confirmPassword) {
      setError("Passwords do not match")
      return
    }

    // Validate password requirements
    const passwordValidation = validatePassword(newPassword)
    if (!passwordValidation.isValid) {
      setError(passwordValidation.errors.join(". "))
      return
    }

    setLoading(true)

    try {
      await resetPassword(email.trim(), otp.trim(), newPassword)
      setSuccess("Password reset successful! Redirecting to login...")
      setLoading(false)
      // Store timeout ID in ref and clear it on unmount
      redirectTimeoutRef.current = setTimeout(() => {
        redirectTimeoutRef.current = null
        router.push("/login")
      }, 2000)
    } catch (err) {
      const errorMessage =
        err instanceof Error
          ? err.message
          : "Failed to reset password. Please try again."
      setError(errorMessage)
      setLoading(false)
      // Clear timeout on error
      if (redirectTimeoutRef.current) {
        clearTimeout(redirectTimeoutRef.current)
        redirectTimeoutRef.current = null
      }
    }
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      className={cn("flex flex-col gap-6", className)}
    >
      <Card className="backdrop-blur-3xl bg-gradient-to-b from-white/10 to-black/20 border-white/10 shadow-2xl rounded-[32px] overflow-hidden max-w-5xl w-full mx-auto ring-1 ring-white/5">
        <div className="grid grid-cols-1 md:grid-cols-2">
          {/* Left Column: Image */}
          <div className="relative hidden md:block h-full min-h-[600px]">
            <Image
              fill
              className="object-contain p-20"
              alt="OS Atlas Logo"
              src="/logo.png"
              sizes="(max-width: 640px) 100vw, 50vw"
              preload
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
              <CardTitle className="text-3xl font-bold text-white tracking-tight">
                Reset Password
              </CardTitle>
              <CardDescription className="text-white/50 text-sm font-normal">
                {mounted &&
                  step === "email" &&
                  !initialEmail &&
                  "Enter your email address to receive a reset OTP"}
                {mounted &&
                  step === "email" &&
                  initialEmail &&
                  !loading &&
                  "Enter your email address to receive a reset OTP"}
                {mounted &&
                  step === "email" &&
                  initialEmail &&
                  loading &&
                  "Sending OTP to your email..."}
                {mounted &&
                  step === "otp" &&
                  "Enter the OTP sent to your email"}
                {mounted && step === "password" && "Enter your new password"}
                {!mounted && "Enter your email address to receive a reset OTP"}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6 p-0">
              {error && (
                <div className="animate-in fade-in slide-in-from-top-2 rounded-lg border border-red-500/50 bg-red-500/10 px-3 py-2 text-xs text-red-100 backdrop-blur-sm whitespace-pre-line">
                  {error}
                </div>
              )}
              {success && (
                <div className="animate-in fade-in slide-in-from-top-2 rounded-lg border border-green-500/50 bg-green-500/10 px-3 py-2 text-xs text-green-100 backdrop-blur-sm whitespace-pre-line">
                  {success}
                </div>
              )}

              {/* Step 1: Email - Show if email not provided from login OR if auto-send failed */}
              {step === "email" &&
                (!initialEmail || (initialEmail && !loading)) && (
                  <form onSubmit={handleRequestOTP} className="space-y-4">
                    <FieldGroup className="space-y-4">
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
                          disabled={loading}
                          className="bg-white/5 border-white/10 text-white placeholder:text-white/40 focus:border-white/20 focus:ring-1 focus:ring-white/20 rounded-full h-12 px-6 transition-all"
                        />
                        {initialEmail && (
                          <FieldDescription className="text-white/40 text-xs mt-2 ml-2">
                            Email pre-filled from login form. You can edit it if
                            needed.
                          </FieldDescription>
                        )}
                      </Field>
                      <Button
                        type="submit"
                        className="w-full bg-white text-black hover:bg-white/90 rounded-full h-12 font-medium text-base transition-all shadow-lg hover:shadow-xl transform hover:-translate-y-0.5"
                        disabled={loading || !email.trim()}
                      >
                        {loading ? (
                          <div className="flex items-center justify-center gap-2">
                            <div className="h-4 w-4 animate-spin rounded-full border-2 border-black border-t-transparent" />
                            Sending OTP...
                          </div>
                        ) : (
                          "Send OTP"
                        )}
                      </Button>
                    </FieldGroup>
                  </form>
                )}

              {/* Show loading state when auto-sending OTP from login */}
              {step === "email" && initialEmail && loading && (
                <div className="text-center py-8">
                  <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-white mb-4"></div>
                  <p className="text-white/60">
                    Sending OTP to {initialEmail}...
                  </p>
                </div>
              )}

              {/* Step 2: OTP */}
              {mounted && step === "otp" && (
                <form onSubmit={handleVerifyOTP} className="space-y-4">
                  <FieldGroup className="space-y-4">
                    <Field>
                      <Input
                        id="otp"
                        type="text"
                        placeholder="Enter 6-digit OTP"
                        value={otp}
                        onChange={(e) => {
                          const value = e.target.value
                            .replace(/\D/g, "")
                            .slice(0, 6)
                          setOtp(value)
                          setError(null)
                        }}
                        maxLength={6}
                        required
                        disabled={loading}
                        className="bg-white/5 border-white/10 text-white placeholder:text-white/40 focus:border-white/20 focus:ring-1 focus:ring-white/20 rounded-full h-12 px-6 text-center text-2xl tracking-widest transition-all"
                      />
                      <FieldDescription className="text-white/40 text-xs mt-2 ml-2">
                        Enter the 6-digit code sent to {email}
                      </FieldDescription>
                    </Field>
                    <Button
                      type="submit"
                      className="w-full bg-white text-black hover:bg-white/90 rounded-full h-12 font-medium text-base transition-all shadow-lg hover:shadow-xl transform hover:-translate-y-0.5"
                      disabled={loading || otp.length !== 6}
                    >
                      {loading ? (
                        <div className="flex items-center justify-center gap-2">
                          <div className="h-4 w-4 animate-spin rounded-full border-2 border-black border-t-transparent" />
                          Verifying...
                        </div>
                      ) : (
                        "Verify OTP"
                      )}
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      className="w-full bg-white/5 border-white/10 text-white hover:bg-white/10 hover:text-white h-12 rounded-full transition-all"
                      onClick={() => {
                        // If initialEmail was provided, clear it to show the email form
                        if (initialEmail) {
                          router.push("/forgot-password")
                          return
                        }
                        setStep("email")
                        setOtp("")
                        setError(null)
                        setSuccess(null)
                      }}
                      disabled={loading}
                    >
                      Back to Email
                    </Button>
                  </FieldGroup>
                </form>
              )}

              {/* Step 3: New Password */}
              {step === "password" && (
                <form onSubmit={handleResetPassword} className="space-y-4">
                  <FieldGroup className="space-y-4">
                    <Field>
                      <div className="relative">
                        <Input
                          id="newPassword"
                          type={showPassword ? "text" : "password"}
                          placeholder="New Password"
                          value={newPassword}
                          onChange={(e) => {
                            setNewPassword(e.target.value)
                            setError(null)
                          }}
                          required
                          disabled={loading}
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
                        disabled={loading}
                        className="bg-white/5 border-white/10 text-white placeholder:text-white/40 focus:border-white/20 focus:ring-1 focus:ring-white/20 rounded-full h-12 px-6 transition-all"
                      />
                    </Field>
                    <Button
                      type="submit"
                      className="w-full bg-white text-black hover:bg-white/90 rounded-full h-12 font-medium text-base transition-all shadow-lg hover:shadow-xl transform hover:-translate-y-0.5"
                      disabled={loading || !newPassword || !confirmPassword}
                    >
                      {loading ? (
                        <div className="flex items-center justify-center gap-2">
                          <div className="h-4 w-4 animate-spin rounded-full border-2 border-black border-t-transparent" />
                          Resetting...
                        </div>
                      ) : (
                        "Reset Password"
                      )}
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      className="w-full bg-white/5 border-white/10 text-white hover:bg-white/10 hover:text-white h-12 rounded-full transition-all"
                      onClick={() => {
                        setStep("otp")
                        setNewPassword("")
                        setConfirmPassword("")
                        setError(null)
                        setSuccess(null)
                      }}
                      disabled={loading}
                    >
                      Back to OTP
                    </Button>
                  </FieldGroup>
                </form>
              )}

              <div className="text-center mt-6">
                <p className="text-white/50 text-sm font-normal">
                  Remember your password?{" "}
                  <Link
                    href="/login"
                    className="text-white font-medium hover:underline"
                  >
                    Sign in
                  </Link>
                </p>
              </div>
            </CardContent>
          </div>
        </div>
      </Card>
    </motion.div>
  )
}
