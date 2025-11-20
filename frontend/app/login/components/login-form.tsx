"use client"

import { useState, Suspense } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import Image from "next/image"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Eye, EyeOff } from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Field, FieldGroup } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { signInWithEmail, signInWithOAuth } from "@/lib/supabaseAuth"
import { useAuth } from "@/contexts/AuthContext"

function LoginFormContent({
  className,
  ...props
}: React.ComponentProps<"div">) {
  const router = useRouter()
  const searchParams = useSearchParams()
  const { waitForAuth } = useAuth()
  const [showPassword, setShowPassword] = useState(false)
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [emailLoading, setEmailLoading] = useState(false)
  const [githubLoading, setGithubLoading] = useState(false)
  const [googleLoading, setGoogleLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const validateRedirectPath = (path: string | null): string => {
    if (!path) {
      return "/dashboard"
    }

    // Ensure it's an internal path: starts with '/' and doesn't start with '//' or contain '://'
    if (
      path.startsWith("/") &&
      !path.startsWith("//") &&
      !path.includes("://")
    ) {
      return path
    }

    // Invalid path, return default
    return "/dashboard"
  }

  const getRedirectUrl = () => {
    const redirect = searchParams.get("redirect")
    return validateRedirectPath(redirect)
  }

  const handleEmailLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setEmailLoading(true)

    try {
      await signInWithEmail(email.trim(), password)

      // Dispatch event to notify AuthContext with a flag to force verification
      window.dispatchEvent(
        new CustomEvent("auth-token-stored", {
          detail: { isNewLogin: true, forceVerify: true },
        })
      )

      // Wait for AuthContext to verify the token before redirecting
      // Since user is now stored immediately, this should be quick
      if (waitForAuth) {
        try {
          const authReady = await waitForAuth(2000) // Wait up to 2 seconds
          if (!authReady) {
            console.warn(
              "Auth verification timed out, but proceeding with redirect"
            )
          }
        } catch (err) {
          console.error("Auth verification failed:", err)
          // Proceed with redirect anyway - user data is already stored
        }
      } else {
        // Fallback: wait a bit if waitForAuth is not available
        await new Promise((resolve) => setTimeout(resolve, 300))
      }

      // Redirect to the redirect URL or home page
      const redirectUrl = getRedirectUrl()
      router.push(redirectUrl)
    } catch (err) {
      const errorMessage =
        err instanceof Error
          ? err.message
          : "Login failed. Please check your credentials."
      console.error("Login error:", err)
      setError(errorMessage)
      setEmailLoading(false)
    }
  }

  const handleGitHubLogin = async (e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setGithubLoading(true)
    setError(null)
    try {
      // Store redirect URL before OAuth redirect
      const redirectUrl = getRedirectUrl()
      localStorage.setItem("auth_redirect", redirectUrl)
      await signInWithOAuth("github", false) // false indicates this is login, not signup
      // Note: signInWithOAuth redirects, so we don't need to set loading to false
    } catch (err) {
      const errorMessage =
        err instanceof Error ? err.message : "GitHub login failed"
      setError(errorMessage)
      setGithubLoading(false)
    }
  }

  const handleGoogleLogin = async (e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setGoogleLoading(true)
    setError(null)
    try {
      // Store redirect URL before OAuth redirect
      const redirectUrl = getRedirectUrl()
      localStorage.setItem("auth_redirect", redirectUrl)
      await signInWithOAuth("google", false) // false indicates this is login, not signup
      // Note: signInWithOAuth redirects, so we don't need to set loading to false
    } catch (err) {
      const errorMessage =
        err instanceof Error ? err.message : "Google login failed"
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
            <Image
              src="/logo.png"
              alt="OS Atlas Logo"
              fill
              className="object-contain p-20"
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
                Welcome Back
              </CardTitle>
            </CardHeader>

            <CardContent className="space-y-6 p-0">
              {error && (
                <div className="animate-in fade-in slide-in-from-top-2 rounded-lg border border-red-500/50 bg-red-500/10 px-3 py-2 text-xs text-red-100 backdrop-blur-sm">
                  {error}
                </div>
              )}

              <form onSubmit={handleEmailLogin} className="space-y-4">
                <FieldGroup className="-space-y-4">
                  <Field>
                    <Input
                      name="email"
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
                  <Field>
                    <div className="relative">
                      <Input
                        name="password"
                        type={showPassword ? "text" : "password"}
                        placeholder="Password"
                        value={password}
                        onChange={(e) => {
                          setPassword(e.target.value)
                          setError(null)
                        }}
                        required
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
                </FieldGroup>
                <div className="flex justify-end mt-2">
                  <a
                    href="/forgot-password"
                    className="text-xs text-white/50 hover:text-white transition-colors"
                  >
                    Forgot Password?
                  </a>
                </div>

                <Button
                  type="submit"
                  className="w-full bg-white text-black hover:bg-white/90 font-medium shadow-lg hover:shadow-xl transition-all duration-200 h-12 rounded-full mt-4"
                  disabled={emailLoading || githubLoading || googleLoading}
                >
                  {emailLoading ? (
                    <>
                      <svg
                        className="animate-spin -ml-1 mr-2 h-4 w-4 text-black"
                        xmlns="http://www.w3.org/2000/svg"
                        fill="none"
                        viewBox="0 0 24 24"
                      >
                        <circle
                          className="opacity-25"
                          cx="12"
                          cy="12"
                          r="10"
                          stroke="currentColor"
                          strokeWidth="4"
                        ></circle>
                        <path
                          className="opacity-75"
                          fill="currentColor"
                          d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                        ></path>
                      </svg>
                      Signing in...
                    </>
                  ) : (
                    "Continue with email"
                  )}
                </Button>
              </form>

              <div className="relative py-4">
                <div className="absolute inset-0 flex items-center">
                  <span className="w-full border-t border-white/10" />
                </div>
                <div className="relative flex justify-center text-xs uppercase tracking-wider">
                  <span className="bg-[#1E1E1E] px-2 text-white/40">
                    or continue with
                  </span>
                </div>
              </div>

              <div className="flex gap-4 flex-wrap">
                <Button
                  variant="outline"
                  type="button"
                  className="flex-1 min-w-[140px] bg-white/5 border-white/10 text-white hover:bg-white/10 hover:border-white/20 rounded-full h-12 font-normal text-sm transition-all"
                  onClick={handleGoogleLogin}
                  disabled={emailLoading || githubLoading || googleLoading}
                >
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    viewBox="0 0 48 48"
                    className="mr-2 size-5"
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
                  type="button"
                  className="flex-1 min-w-[140px] bg-white/5 border-white/10 text-white hover:bg-white/10 hover:border-white/20 rounded-full h-12 font-normal text-sm transition-all"
                  onClick={handleGitHubLogin}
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
                  Don&apos;t have an account?{" "}
                  <a
                    href="/signup"
                    className="text-white font-medium hover:underline"
                  >
                    Sign up
                  </a>
                </p>
              </div>
            </CardContent>
          </div>
        </div>
      </Card>
    </div>
  )
}

export function LoginForm(props: React.ComponentProps<"div">) {
  return (
    <Suspense
      fallback={
        <div className={cn("flex flex-col gap-6", props.className)}>
          <div className="text-center">
            <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-orange-600"></div>
            <p className="mt-4 text-gray-600">Loading...</p>
          </div>
        </div>
      }
    >
      <LoginFormContent {...props} />
    </Suspense>
  )
}
