import { useState, useEffect, useRef } from "react"
import { useRouter } from "next/navigation"
import Image from "next/image"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { forgotPassword, verifyOTP, resetPassword } from "@/lib/supabaseAuth"
import Link from "next/link"
import {
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
  ArrowRight,
  CheckCircle2,
} from "lucide-react"
import { motion, AnimatePresence } from "framer-motion"

type Step = "email" | "otp" | "password"

export function ForgotPasswordForm({
  initialEmail = "",
}: {
  initialEmail?: string
}) {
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

  const getStepTitle = () => {
    if (step === "email") return "Reset Password"
    if (step === "otp") return "Verify OTP"
    return "New Password"
  }

  const getStepDescription = () => {
    if (step === "email" && !initialEmail) {
      return "Enter your email address to receive a reset OTP"
    }
    if (step === "email" && initialEmail && loading) {
      return "Sending OTP to your email..."
    }
    if (step === "email" && initialEmail) {
      return "Enter your email address to receive a reset OTP"
    }
    if (step === "otp") {
      return `Enter the OTP sent to ${email}`
    }
    if (step === "password") {
      return "Enter your new password"
    }
    return "Enter your email address to receive a reset OTP"
  }

  return (
    <div className="w-full lg:grid lg:min-h-[600px] lg:grid-cols-2 xl:min-h-[800px] rounded-xl overflow-hidden border border-gray-200 shadow-2xl bg-white">
      {/* Left Side - Cosmic Visual */}
      <div className="hidden bg-gradient-to-br from-purple-50 to-indigo-50 lg:block relative overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-purple-100/40 via-white to-white" />
        <div className="absolute inset-0 bg-[url('https://grainy-gradients.vercel.app/noise.svg')] opacity-10 mix-blend-soft-light" />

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
          className="absolute top-1/4 left-1/4 h-96 w-96 rounded-full bg-purple-200/30 blur-3xl"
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
          className="absolute bottom-1/4 right-1/4 h-64 w-64 rounded-full bg-indigo-200/30 blur-3xl"
        />

        <div className="relative z-10 flex h-full flex-col items-center justify-center p-10 text-gray-900">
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
                className="h-56 w-56 object-contain drop-shadow-2xl"
              />
            </div>
            <h1 className="mb-4 text-4xl font-bold tracking-tight text-transparent bg-clip-text bg-gradient-to-b from-gray-900 to-gray-700">
              Reset Your Password
            </h1>
            <p className="max-w-md text-lg text-purple-600">
              Follow the steps to securely reset your password and regain access
              to your account.
            </p>
          </motion.div>
        </div>
      </div>

      {/* Right Side - Form */}
      <div className="flex items-center justify-center py-12 bg-white">
        <motion.div
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          className="mx-auto grid w-[350px] gap-6"
        >
          <div className="grid gap-2 text-center">
            <h1 className="text-3xl font-bold text-gray-900">
              {getStepTitle()}
            </h1>
            <p className="text-balance text-gray-600">{getStepDescription()}</p>
          </div>

          <AnimatePresence mode="wait">
            {error && (
              <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="p-3 text-sm text-red-600 bg-red-50 border border-red-200 rounded-md whitespace-pre-line"
              >
                {error}
              </motion.div>
            )}
            {success && (
              <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="p-3 text-sm text-green-600 bg-green-50 border border-green-200 rounded-md whitespace-pre-line"
              >
                {success}
              </motion.div>
            )}
          </AnimatePresence>

          <AnimatePresence mode="wait">
            {/* Step 1: Email */}
            {step === "email" && (
              <motion.form
                key="email-step"
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                onSubmit={handleRequestOTP}
                className="grid gap-4"
              >
                {!initialEmail || (initialEmail && !loading) ? (
                  <>
                    <div className="grid gap-2">
                      <Label htmlFor="email" className="text-gray-700">
                        Email
                      </Label>
                      <div className="relative">
                        <Mail className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                        <Input
                          id="email"
                          type="email"
                          required
                          value={email}
                          onChange={(e) => {
                            setEmail(e.target.value)
                            setError(null)
                          }}
                          disabled={loading}
                          placeholder="Enter your email"
                          className="pl-10 bg-gray-50 border-gray-300 text-gray-900 placeholder:text-gray-400 focus:border-purple-500 focus:ring-purple-500/20"
                        />
                      </div>
                      {initialEmail && (
                        <p className="text-xs text-gray-500 mt-1">
                          Email pre-filled from login form. You can edit it if
                          needed.
                        </p>
                      )}
                    </div>

                    <Button
                      type="submit"
                      className="w-full bg-purple-600 hover:bg-purple-700 text-white shadow-lg shadow-purple-500/20 transition-all hover:scale-[1.02]"
                      disabled={loading || !email.trim()}
                    >
                      {loading ? (
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      ) : (
                        <>
                          Send OTP <ArrowRight className="ml-2 h-4 w-4" />
                        </>
                      )}
                    </Button>
                  </>
                ) : (
                  <div className="text-center py-8">
                    <Loader2 className="inline-block h-8 w-8 animate-spin text-gray-600 mb-4" />
                    <p className="text-gray-600">
                      Sending OTP to {initialEmail}...
                    </p>
                  </div>
                )}
              </motion.form>
            )}

            {/* Step 2: OTP */}
            {mounted && step === "otp" && (
              <motion.form
                key="otp-step"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 20 }}
                onSubmit={handleVerifyOTP}
                className="grid gap-4"
              >
                <div className="grid gap-2">
                  <Label htmlFor="otp" className="text-gray-700">
                    Verification Code
                  </Label>
                  <div className="relative">
                    <CheckCircle2 className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                    <Input
                      id="otp"
                      type="text"
                      required
                      value={otp}
                      onChange={(e) => {
                        const value = e.target.value
                          .replace(/\D/g, "")
                          .slice(0, 6)
                        setOtp(value)
                        setError(null)
                      }}
                      maxLength={6}
                      disabled={loading}
                      placeholder="Enter 6-digit OTP"
                      className="pl-10 bg-gray-50 border-gray-300 text-gray-900 placeholder:text-gray-400 focus:border-purple-500 focus:ring-purple-500/20 tracking-widest text-lg text-center"
                    />
                  </div>
                  <p className="text-xs text-gray-500">
                    Enter the 6-digit code sent to {email}
                  </p>
                </div>

                <Button
                  type="submit"
                  className="w-full bg-purple-600 hover:bg-purple-700 text-white shadow-lg shadow-purple-500/20 transition-all hover:scale-[1.02]"
                  disabled={loading || otp.length !== 6}
                >
                  {loading ? (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  ) : (
                    <>
                      Verify OTP <ArrowRight className="ml-2 h-4 w-4" />
                    </>
                  )}
                </Button>

                <Button
                  type="button"
                  variant="outline"
                  className="bg-white border-gray-300 text-gray-700 hover:bg-gray-50 hover:text-gray-900"
                  onClick={() => {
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
              </motion.form>
            )}

            {/* Step 3: New Password */}
            {step === "password" && (
              <motion.form
                key="password-step"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 20 }}
                onSubmit={handleResetPassword}
                className="grid gap-4"
              >
                <div className="grid gap-2">
                  <Label htmlFor="newPassword" className="text-gray-700">
                    New Password
                  </Label>
                  <div className="relative">
                    <Lock className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                    <Input
                      id="newPassword"
                      type={showPassword ? "text" : "password"}
                      required
                      value={newPassword}
                      onChange={(e) => {
                        setNewPassword(e.target.value)
                        setError(null)
                      }}
                      disabled={loading}
                      placeholder="Enter new password"
                      className="pl-10 pr-10 bg-gray-50 border-gray-300 text-gray-900 placeholder:text-gray-400 focus:border-purple-500 focus:ring-purple-500/20"
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent text-gray-400 hover:text-gray-600"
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

                <div className="grid gap-2">
                  <Label htmlFor="confirmPassword" className="text-gray-700">
                    Confirm Password
                  </Label>
                  <div className="relative">
                    <Lock className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                    <Input
                      id="confirmPassword"
                      type="password"
                      required
                      value={confirmPassword}
                      onChange={(e) => {
                        setConfirmPassword(e.target.value)
                        setError(null)
                      }}
                      disabled={loading}
                      placeholder="Confirm new password"
                      className="pl-10 bg-gray-50 border-gray-300 text-gray-900 placeholder:text-gray-400 focus:border-purple-500 focus:ring-purple-500/20"
                    />
                  </div>
                </div>

                <Button
                  type="submit"
                  className="w-full bg-purple-600 hover:bg-purple-700 text-white shadow-lg shadow-purple-500/20 transition-all hover:scale-[1.02]"
                  disabled={loading || !newPassword || !confirmPassword}
                >
                  {loading ? (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  ) : (
                    <>
                      Reset Password <ArrowRight className="ml-2 h-4 w-4" />
                    </>
                  )}
                </Button>

                <Button
                  type="button"
                  variant="outline"
                  className="bg-white border-gray-300 text-gray-700 hover:bg-gray-50 hover:text-gray-900"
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
              </motion.form>
            )}
          </AnimatePresence>

          <div className="mt-4 text-center text-sm text-gray-600">
            Remember your password?{" "}
            <Link
              href="/login"
              className="underline hover:text-purple-600 transition-colors"
            >
              Sign in
            </Link>
          </div>
        </motion.div>
      </div>
    </div>
  )
}
