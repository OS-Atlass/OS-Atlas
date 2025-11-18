"use client"

import { useState, useEffect, useRef } from "react"
import { useRouter } from "next/navigation"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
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
import { forgotPassword, verifyOTP, resetPassword } from "@/lib/supabaseAuth"
import Link from "next/link"

type Step = "email" | "otp" | "password"

export function ForgotPasswordForm({
  className,
  initialEmail = "",
  ...props
}: React.ComponentProps<"div"> & { initialEmail?: string }) {
  const router = useRouter()
  const [mounted, setMounted] = useState(false)
  const [step, setStep] = useState<Step>("email")
  const [email, setEmail] = useState(initialEmail)
  const [otp, setOtp] = useState("")
  const [newPassword, setNewPassword] = useState("")
  const [confirmPassword, setConfirmPassword] = useState("")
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

      setError(null)
      setSuccess(null)
      setLoading(true)

      try {
        const response = await forgotPassword(initialEmail.trim())

        // Check again if aborted before updating state
        if (abortController.signal.aborted) {
          return
        }

        // In development mode, show OTP if provided
        if (response.devMode && response.otp) {
          setSuccess(
            `OTP has been sent! Development mode: Your OTP is ${response.otp}. Check your email or backend console.`
          )
        } else {
          setSuccess(
            "OTP has been sent to your email. Please check your inbox."
          )
        }

        // Update step and loading state together
        // React will batch these updates
        // Mark that we're transitioning to OTP to prevent cleanup from interfering
        transitioningToOtpRef.current = true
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
      const response = await forgotPassword(email.trim())
      // In development mode, show OTP if provided
      if (response.devMode && response.otp) {
        setSuccess(
          `OTP has been sent! Development mode: Your OTP is ${response.otp}. Check your email or backend console.`
        )
      } else {
        setSuccess("OTP has been sent to your email. Please check your inbox.")
      }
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
    <div className={cn("flex flex-col gap-6", className)} {...props}>
      <Card>
        <CardHeader>
          <CardTitle>Reset Your Password</CardTitle>
          <CardDescription>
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
            {mounted && step === "otp" && "Enter the OTP sent to your email"}
            {mounted && step === "password" && "Enter your new password"}
            {!mounted && "Enter your email address to receive a reset OTP"}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {error && (
            <div className="mb-4 p-3 bg-red-50 border border-red-200 text-red-800 rounded-lg text-sm">
              {error}
            </div>
          )}
          {success && (
            <div className="mb-4 p-3 bg-green-50 border border-green-200 text-green-800 rounded-lg text-sm">
              {success}
            </div>
          )}

          {/* Step 1: Email - Show if email not provided from login OR if auto-send failed */}
          {step === "email" &&
            (!initialEmail || (initialEmail && !loading)) && (
              <form onSubmit={handleRequestOTP}>
                <FieldGroup>
                  <Field>
                    <FieldLabel htmlFor="email">Email</FieldLabel>
                    <Input
                      id="email"
                      type="email"
                      placeholder="Enter your email address"
                      value={email}
                      onChange={(e) => {
                        setEmail(e.target.value)
                        setError(null)
                      }}
                      required
                      disabled={loading}
                    />
                    {initialEmail && (
                      <FieldDescription>
                        Email pre-filled from login form. You can edit it if
                        needed.
                      </FieldDescription>
                    )}
                  </Field>
                  <Field>
                    <Button
                      type="submit"
                      className="w-full"
                      disabled={loading || !email.trim()}
                    >
                      {loading ? "Sending OTP..." : "Send OTP"}
                    </Button>
                  </Field>
                </FieldGroup>
              </form>
            )}

          {/* Show loading state when auto-sending OTP from login */}
          {step === "email" && initialEmail && loading && (
            <div className="text-center py-8">
              <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-primary mb-4"></div>
              <p className="text-muted-foreground">
                Sending OTP to {initialEmail}...
              </p>
            </div>
          )}

          {/* Step 2: OTP */}
          {mounted && step === "otp" && (
            <form onSubmit={handleVerifyOTP}>
              <FieldGroup>
                <Field>
                  <FieldLabel htmlFor="otp">OTP</FieldLabel>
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
                    className="text-center text-2xl tracking-widest"
                  />
                  <FieldDescription>
                    Enter the 6-digit code sent to {email}
                  </FieldDescription>
                </Field>
                <Field>
                  <Button
                    type="submit"
                    className="w-full"
                    disabled={loading || otp.length !== 6}
                  >
                    {loading ? "Verifying..." : "Verify OTP"}
                  </Button>
                </Field>
                <Field>
                  <Button
                    type="button"
                    variant="outline"
                    className="w-full"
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
                </Field>
              </FieldGroup>
            </form>
          )}

          {/* Step 3: New Password */}
          {step === "password" && (
            <form onSubmit={handleResetPassword}>
              <FieldGroup>
                <Field>
                  <FieldLabel htmlFor="newPassword">New Password</FieldLabel>
                  <Input
                    id="newPassword"
                    type="password"
                    placeholder="Enter your new password"
                    value={newPassword}
                    onChange={(e) => {
                      setNewPassword(e.target.value)
                      setError(null)
                    }}
                    required
                    disabled={loading}
                  />
                  <FieldDescription>
                    Password must be at least 8 characters with uppercase,
                    lowercase, number, and special character
                  </FieldDescription>
                </Field>
                <Field>
                  <FieldLabel htmlFor="confirmPassword">
                    Confirm Password
                  </FieldLabel>
                  <Input
                    id="confirmPassword"
                    type="password"
                    placeholder="Confirm your new password"
                    value={confirmPassword}
                    onChange={(e) => {
                      setConfirmPassword(e.target.value)
                      setError(null)
                    }}
                    required
                    disabled={loading}
                  />
                </Field>
                <Field>
                  <Button
                    type="submit"
                    className="w-full"
                    disabled={loading || !newPassword || !confirmPassword}
                  >
                    {loading ? "Resetting Password..." : "Reset Password"}
                  </Button>
                </Field>
                <Field>
                  <Button
                    type="button"
                    variant="outline"
                    className="w-full"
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
                </Field>
              </FieldGroup>
            </form>
          )}

          <FieldDescription className="text-center mt-4">
            Remember your password?{" "}
            <Link href="/login" className="underline underline-offset-4">
              Sign in
            </Link>
          </FieldDescription>
        </CardContent>
      </Card>
    </div>
  )
}
