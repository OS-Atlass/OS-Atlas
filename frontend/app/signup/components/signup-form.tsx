"use client"

import * as React from "react"
import { useRouter, useSearchParams } from "next/navigation"
import Image from "next/image"
import { motion, AnimatePresence } from "framer-motion"
import {
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
  User,
  ArrowRight,
  Check,
  CheckCircle2,
  AlertCircle,
} from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import Link from "next/link"
import { cn } from "@/lib/utils"
import {
  InputOTP,
  InputOTPGroup,
  InputOTPSlot,
} from "@/components/ui/input-otp"
import { Checkbox } from "@/components/ui/checkbox"
import Squares from "@/components/Squares"
import TextType from "@/components/TextType"

export function SignupForm() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const [isLoading, setIsLoading] = React.useState(false)
  const [showPassword, setShowPassword] = React.useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = React.useState(false)
  const [error, setError] = React.useState<string | null>(null)
  const [isPasswordFocused, setIsPasswordFocused] = React.useState(false)
  const [otpSent, setOtpSent] = React.useState(false)
  const [otp, setOtp] = React.useState("")
  const [formData, setFormData] = React.useState({
    username: "",
    email: "",
    password: "",
    confirmPassword: "",
    wantToBeMentor: false,
  })
  const [termsAccepted, setTermsAccepted] = React.useState(false)
  const [timeLeft, setTimeLeft] = React.useState(60)

  React.useEffect(() => {
    let timer: NodeJS.Timeout
    if (otpSent && timeLeft > 0) {
      timer = setInterval(() => {
        setTimeLeft((prev) => prev - 1)
      }, 1000)
    }
    return () => clearInterval(timer)
  }, [otpSent, timeLeft])

  // Calculate password criteria and strength
  const passwordCriteria = React.useMemo(() => {
    const p = formData.password
    return [
      { label: "At least 8 characters", valid: p.length >= 8 },
      { label: "At least one uppercase letter", valid: /[A-Z]/.test(p) },
      { label: "At least one lowercase letter", valid: /[a-z]/.test(p) },
      { label: "At least one number", valid: /[0-9]/.test(p) },
      {
        label: "At least one special character",
        valid: /[^A-Za-z0-9]/.test(p),
      },
    ]
  }, [formData.password])

  const strength = React.useMemo(() => {
    if (!formData.password) return 0
    return passwordCriteria.filter((c) => c.valid).length * 20
  }, [formData.password, passwordCriteria])

  const getStrengthColor = (s: number) => {
    if (s <= 20) return "bg-red-500"
    if (s <= 40) return "bg-orange-500"
    if (s <= 60) return "bg-yellow-500"
    if (s <= 80) return "bg-blue-500"
    return "bg-green-500"
  }

  const getStrengthLabel = (s: number) => {
    if (s === 0) return ""
    if (s <= 20) return "Very Weak"
    if (s <= 40) return "Weak"
    if (s <= 60) return "Medium"
    if (s <= 80) return "Strong"
    return "Very Strong"
  }

  const isUsernameValid = formData.username.length >= 3
  const isEmailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)
  const isPasswordValid = strength === 100
  const isConfirmPasswordValid =
    formData.confirmPassword.length > 0 &&
    formData.confirmPassword === formData.password

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target
    setFormData((prev) => ({ ...prev, [name]: value }))
    setError(null)
  }

  const handleSignup = async () => {
    // Email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (!emailRegex.test(formData.email)) {
      setError("Please enter a valid email address")
      setIsLoading(false)
      return
    }

    // Password validation
    const p = formData.password
    if (p.length < 8) {
      setError("Password must be at least 8 characters long")
      setIsLoading(false)
      return
    }
    if (!/[A-Z]/.test(p)) {
      setError("Password must contain at least one uppercase letter")
      setIsLoading(false)
      return
    }
    if (!/[a-z]/.test(p)) {
      setError("Password must contain at least one lowercase letter")
      setIsLoading(false)
      return
    }
    if (!/[0-9]/.test(p)) {
      setError("Password must contain at least one number")
      setIsLoading(false)
      return
    }
    if (!/[^A-Za-z0-9]/.test(p)) {
      setError("Password must contain at least one special character")
      setIsLoading(false)
      return
    }

    if (formData.password !== formData.confirmPassword) {
      setError("Passwords do not match")
      setIsLoading(false)
      return
    }

    if (!termsAccepted) {
      setError("You must accept the Terms and Conditions and Privacy Policy")
      setIsLoading(false)
      return
    }

    try {
      const { confirmPassword: _confirmPassword, ...submitData } = formData
      // Suppress unused variable warning - confirmPassword is excluded from submitData
      void _confirmPassword

      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_BASE_URL}/api/auth/signup`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(submitData),
        }
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || "Signup failed")
      }

      setOtpSent(true)
      setError(null)
      toast.success("Verification code sent to your email")
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "An unexpected error occurred"
      setError(message)
      toast.error(message)
    } finally {
      setIsLoading(false)
    }
  }

  const handleVerify = async () => {
    try {
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_BASE_URL}/api/auth/verify-email`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          credentials: "include", // Important: allows cookies to be sent/received
          body: JSON.stringify({
            email: formData.email,
            otp,
          }),
        }
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || "Verification failed")
      }

      // Tokens are now in HttpOnly cookies
      // Only store minimal non-sensitive flag
      localStorage.setItem("isAuthenticated", "true")

      toast.success("Email verified successfully!")
      // Redirect
      router.push("/dashboard")
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "An unexpected error occurred"
      setError(message)
      toast.error(message)
    } finally {
      setIsLoading(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoading(true)
    setError(null)

    if (otpSent) {
      await handleVerify()
    } else {
      await handleSignup()
    }
  }

  return (
    <div className="w-full flex flex-col lg:grid lg:min-h-[700px] lg:grid-cols-2 xl:min-h-[900px] rounded-xl overflow-hidden border border-zinc-200 dark:border-zinc-800 shadow-2xl bg-white dark:bg-zinc-950">
      {/* Left Side - New Design */}
      <div className="relative overflow-hidden bg-black flex flex-col items-center justify-center min-h-[300px] lg:min-h-auto">
        {/* Background Effects */}
        <div className="absolute inset-0 w-full h-full bg-[#060606]">
          <Squares
            direction="diagonal"
            speed={0.5}
            squareSize={40}
            borderColor="#333"
            hoverFillColor="#222"
          />
        </div>

        <div className="relative z-10 flex flex-col items-center justify-center p-8 lg:p-12 text-center">
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5 }}
            className="mb-6 lg:mb-8"
          >
            <Image
              src="/Logo_Light.png"
              alt="OS Atlas Logo"
              width={280}
              height={280}
              className="w-48 lg:w-64 h-auto object-contain drop-shadow-[0_0_15px_rgba(255,255,255,0.1)]"
            />
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3, duration: 0.5 }}
          >
            <h1 className="text-2xl lg:text-4xl font-bold tracking-tight text-white mb-3 lg:mb-4">
              <TextType
                text="Chart Your Course"
                typingSpeed={100}
                cursorCharacter="|"
                loop={false}
              />
            </h1>
            <p className="text-zinc-400 text-sm lg:text-lg max-w-md mx-auto leading-relaxed">
              Join a community of developers and explorers. Map the open source
              world and discover your next contribution.
            </p>
          </motion.div>
        </div>
      </div>

      {/* Right Side - Signup Form */}
      <div className="flex items-center justify-center py-8 lg:py-12 px-4 sm:px-6 lg:px-8 bg-white dark:bg-zinc-950">
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          className="mx-auto grid w-full max-w-[450px] gap-6"
        >
          <div className="grid gap-2 text-center">
            <h1 className="text-3xl font-bold text-zinc-950 dark:text-white">
              {otpSent ? "Verify Email" : "Sign Up"}
            </h1>
            <p className="text-balance text-zinc-500">
              {otpSent
                ? `We've sent a verification code to ${formData.email}`
                : "Enter your information to create an account"}
            </p>
          </div>

          <form onSubmit={handleSubmit} className="grid gap-4">
            <AnimatePresence mode="wait">
              {!otpSent ? (
                <motion.div
                  key="signup-fields"
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  className="grid gap-4"
                >
                  <div className="grid gap-2">
                    <Label
                      htmlFor="username"
                      className="text-zinc-950 dark:text-white"
                    >
                      Username
                    </Label>
                    <div className="relative group">
                      <User className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-500 group-focus-within:text-zinc-900 dark:group-focus-within:text-white transition-colors pointer-events-none" />
                      <Input
                        id="username"
                        name="username"
                        type="text"
                        required
                        value={formData.username}
                        onChange={handleChange}
                        placeholder="johndoe"
                        className="pl-10 pr-10 bg-zinc-50 dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800 text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-500 focus-visible:border-white focus-visible:ring-4 focus-visible:ring-white/10 transition-all outline-none"
                      />
                      {isUsernameValid && (
                        <Check className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-green-500 pointer-events-none" />
                      )}
                    </div>
                    <p className="text-xs text-zinc-500">
                      Must be at least 3 characters long.
                    </p>
                  </div>

                  <div className="grid gap-2">
                    <Label
                      htmlFor="email"
                      className="text-zinc-950 dark:text-white"
                    >
                      Email
                    </Label>
                    <div className="relative group">
                      <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-500 group-focus-within:text-zinc-900 dark:group-focus-within:text-white transition-colors pointer-events-none" />
                      <Input
                        id="email"
                        name="email"
                        type="email"
                        required
                        value={formData.email}
                        onChange={handleChange}
                        placeholder="john@example.com"
                        className="pl-10 pr-10 bg-zinc-50 dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800 text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-500 focus-visible:border-white focus-visible:ring-4 focus-visible:ring-white/10 transition-all outline-none"
                      />
                      {isEmailValid && (
                        <Check className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-green-500 pointer-events-none" />
                      )}
                    </div>
                  </div>

                  <div className="grid gap-2">
                    <Label
                      htmlFor="password"
                      className="text-zinc-950 dark:text-white"
                    >
                      Password
                    </Label>
                    <div className="relative group">
                      <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-500 group-focus-within:text-zinc-900 dark:group-focus-within:text-white transition-colors pointer-events-none" />
                      <Input
                        id="password"
                        name="password"
                        type={showPassword ? "text" : "password"}
                        required
                        value={formData.password}
                        onChange={handleChange}
                        onFocus={() => setIsPasswordFocused(true)}
                        onBlur={() => setIsPasswordFocused(false)}
                        placeholder="••••••••"
                        className="pl-10 pr-20 bg-zinc-50 dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800 text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-500 focus-visible:border-white focus-visible:ring-4 focus-visible:ring-white/10 transition-all outline-none"
                      />
                      {isPasswordValid && (
                        <Check className="absolute right-12 top-1/2 -translate-y-1/2 h-4 w-4 text-green-500 pointer-events-none" />
                      )}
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
                    <AnimatePresence>
                      {(isPasswordFocused || formData.password.length > 0) && (
                        <motion.div
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: "auto" }}
                          exit={{ opacity: 0, height: 0 }}
                          className="space-y-1.5 mt-2 overflow-hidden"
                        >
                          {passwordCriteria.map((item, index) => (
                            <div
                              key={index}
                              className="flex items-center gap-2 text-xs"
                            >
                              {item.valid ? (
                                <Check className="h-3 w-3 text-green-500 shrink-0" />
                              ) : (
                                <div className="h-3 w-3 rounded-full border border-zinc-400 dark:border-zinc-600 shrink-0" />
                              )}
                              <span
                                className={
                                  item.valid
                                    ? "text-zinc-700 dark:text-zinc-300 transition-colors"
                                    : "text-zinc-500 transition-colors"
                                }
                              >
                                {item.label}
                              </span>
                            </div>
                          ))}
                        </motion.div>
                      )}
                    </AnimatePresence>

                    {/* Password Strength Indicator */}
                    {formData.password && (
                      <div className="space-y-2">
                        <div className="flex justify-between text-xs">
                          <span className="text-zinc-500">
                            Password strength
                          </span>
                          <span
                            className={cn(
                              "font-medium",
                              getStrengthColor(strength).replace("bg-", "text-")
                            )}
                          >
                            {getStrengthLabel(strength)}
                          </span>
                        </div>
                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-zinc-100 dark:bg-zinc-800">
                          <motion.div
                            className={cn("h-full", getStrengthColor(strength))}
                            initial={{ width: 0 }}
                            animate={{ width: `${strength}%` }}
                            transition={{ duration: 0.3 }}
                          />
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="grid gap-2">
                    <Label
                      htmlFor="confirmPassword"
                      className="text-zinc-950 dark:text-white"
                    >
                      Confirm Password
                    </Label>
                    <div className="relative group">
                      <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-500 group-focus-within:text-zinc-900 dark:group-focus-within:text-white transition-colors pointer-events-none" />
                      <Input
                        id="confirmPassword"
                        name="confirmPassword"
                        type={showConfirmPassword ? "text" : "password"}
                        required
                        value={formData.confirmPassword}
                        onChange={handleChange}
                        placeholder="••••••••"
                        className="pl-10 pr-20 bg-zinc-50 dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800 text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-500 focus-visible:border-white focus-visible:ring-4 focus-visible:ring-white/10 transition-all outline-none"
                      />
                      {isConfirmPasswordValid && (
                        <Check className="absolute right-12 top-1/2 -translate-y-1/2 h-4 w-4 text-green-500 pointer-events-none" />
                      )}
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100"
                        onClick={() =>
                          setShowConfirmPassword(!showConfirmPassword)
                        }
                      >
                        {showConfirmPassword ? (
                          <EyeOff className="h-4 w-4" />
                        ) : (
                          <Eye className="h-4 w-4" />
                        )}
                      </Button>
                    </div>
                    <div className="space-y-1.5 mt-2">
                      <div className="flex items-center gap-2 text-xs">
                        {isConfirmPasswordValid ? (
                          <Check className="h-3 w-3 text-green-500 shrink-0" />
                        ) : (
                          <div className="h-3 w-3 rounded-full border border-zinc-400 dark:border-zinc-600 shrink-0" />
                        )}
                        <span
                          className={
                            isConfirmPasswordValid
                              ? "text-zinc-700 dark:text-zinc-300 transition-colors"
                              : "text-zinc-500 transition-colors"
                          }
                        >
                          Passwords match
                        </span>
                      </div>
                    </div>
                  </div>
                </motion.div>
              ) : (
                <motion.div
                  key="otp-field"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 20 }}
                  className="grid gap-4"
                >
                  <div className="grid gap-2">
                    <Label
                      htmlFor="otp"
                      className="text-zinc-950 dark:text-white"
                    >
                      Verification Code
                    </Label>
                    <div className="flex justify-center py-2">
                      <InputOTP
                        maxLength={6}
                        value={otp}
                        onChange={(value) => setOtp(value)}
                      >
                        <InputOTPGroup className="gap-2">
                          <InputOTPSlot
                            index={0}
                            className="h-12 w-12 text-lg rounded-md border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900"
                          />
                          <InputOTPSlot
                            index={1}
                            className="h-12 w-12 text-lg rounded-md border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900"
                          />
                          <InputOTPSlot
                            index={2}
                            className="h-12 w-12 text-lg rounded-md border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900"
                          />
                          <InputOTPSlot
                            index={3}
                            className="h-12 w-12 text-lg rounded-md border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900"
                          />
                          <InputOTPSlot
                            index={4}
                            className="h-12 w-12 text-lg rounded-md border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900"
                          />
                          <InputOTPSlot
                            index={5}
                            className="h-12 w-12 text-lg rounded-md border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900"
                          />
                        </InputOTPGroup>
                      </InputOTP>
                    </div>
                    <p className="text-xs text-zinc-500">
                      Check your email for the verification code.
                    </p>
                  </div>

                  <div className="flex justify-between items-center">
                    <Button
                      type="button"
                      variant="link"
                      className="text-zinc-900 dark:text-zinc-100 hover:text-zinc-700 dark:hover:text-zinc-300 p-0 h-auto justify-start"
                      onClick={() => {
                        setOtpSent(false)
                        setTimeLeft(60)
                      }}
                    >
                      Change email
                    </Button>
                    <Button
                      type="button"
                      variant="link"
                      className="text-zinc-900 dark:text-zinc-100 hover:text-zinc-700 dark:hover:text-zinc-300 p-0 h-auto justify-end disabled:opacity-50 disabled:cursor-not-allowed"
                      disabled={isLoading || timeLeft > 0}
                      onClick={async () => {
                        setIsLoading(true)
                        setError(null)
                        try {
                          const response = await fetch(
                            `${process.env.NEXT_PUBLIC_API_BASE_URL}/api/auth/resend-otp`,
                            {
                              method: "POST",
                              headers: {
                                "Content-Type": "application/json",
                              },
                              body: JSON.stringify({ email: formData.email }),
                            }
                          )
                          const data = await response.json()
                          if (!response.ok) {
                            throw new Error(
                              data.error || "Failed to resend code"
                            )
                          }
                          // Reset timer on success
                          setTimeLeft(60)
                          setError(null)
                        } catch (err) {
                          if (err instanceof Error) {
                            setError(err.message)
                          }
                        } finally {
                          setIsLoading(false)
                        }
                      }}
                    >
                      {isLoading
                        ? "Sending..."
                        : timeLeft > 0
                          ? `Resend code (${timeLeft}s)`
                          : "Resend code"}
                    </Button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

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

            {!otpSent && (
              <div className="flex items-start space-x-2">
                <Checkbox
                  id="terms"
                  checked={termsAccepted}
                  onCheckedChange={(checked) =>
                    setTermsAccepted(checked as boolean)
                  }
                  className="data-[state=checked]:bg-white data-[state=checked]:text-black dark:data-[state=checked]:bg-white dark:data-[state=checked]:text-black border-zinc-200 dark:border-zinc-800"
                />
                <div className="grid gap-1.5 leading-none">
                  <label
                    htmlFor="terms"
                    className="text-xs text-zinc-500 leading-relaxed cursor-pointer"
                  >
                    By signing up, you consent to communication from OS Atlas.{" "}
                    <Link
                      href="/terms-and-conditions"
                      className="text-zinc-900 dark:text-zinc-100 hover:underline"
                      target="_blank"
                    >
                      T&C
                    </Link>{" "}
                    and{" "}
                    <Link
                      href="/privacy-policy"
                      className="text-zinc-900 dark:text-zinc-100 hover:underline"
                      target="_blank"
                    >
                      Privacy Policy
                    </Link>{" "}
                    apply.
                  </label>
                </div>
              </div>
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
                  {otpSent ? "Verify Email" : "Create Account"}
                  <ArrowRight className="ml-2 h-4 w-4" />
                </>
              )}
            </Button>

            {!otpSent && (
              <>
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
                        if (redirectParam) {
                          localStorage.setItem("auth_redirect", redirectParam)
                        } else {
                          // Default to dashboard if no redirect specified
                          localStorage.setItem("auth_redirect", "/dashboard")
                        }

                        const { signInWithOAuth } = await import(
                          "@/lib/supabaseAuth"
                        )
                        await signInWithOAuth("github", true) // true = signup, not login
                      } catch (err) {
                        console.error("GitHub OAuth error:", err)
                        setError(
                          err instanceof Error
                            ? err.message
                            : "GitHub signup failed"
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
                        if (redirectParam) {
                          localStorage.setItem("auth_redirect", redirectParam)
                        } else {
                          // Default to dashboard if no redirect specified
                          localStorage.setItem("auth_redirect", "/dashboard")
                        }

                        const { signInWithOAuth } = await import(
                          "@/lib/supabaseAuth"
                        )
                        await signInWithOAuth("google", true) // true = signup, not login
                      } catch (err) {
                        console.error("Google OAuth error:", err)
                        setError(
                          err instanceof Error
                            ? err.message
                            : "Google signup failed"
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
                  Want to mentor students? Click below to fill out a
                  comprehensive mentor application form.
                </p>

                <Link href="/mentor/register">
                  <Button
                    type="button"
                    variant="outline"
                    className="w-full bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800 text-zinc-900 dark:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-800 hover:border-zinc-300 dark:hover:border-zinc-700 hover:text-zinc-900 dark:hover:text-zinc-100"
                  >
                    Become a Mentor
                  </Button>
                </Link>
              </>
            )}
          </form>

          <div className="mt-4 text-center text-sm text-zinc-500">
            Already have an account?{" "}
            <Link
              href="/login"
              className="underline hover:text-zinc-900 dark:hover:text-white transition-colors"
            >
              Login
            </Link>
          </div>
        </motion.div>
      </div>
    </div>
  )
}
