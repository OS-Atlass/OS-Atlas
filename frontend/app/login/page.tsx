"use client"

import { useMemo, Suspense, useEffect } from "react"
import { useSearchParams } from "next/navigation"
import { LoginForm } from "@/app/login/components/login-form"
import { toast } from "sonner"

function LoginPageContent() {
  const searchParams = useSearchParams()

  const error = useMemo(() => {
    const errorParam = searchParams.get("error")
    const errorMessage = searchParams.get("message")

    if (errorMessage) {
      return decodeURIComponent(errorMessage)
    }

    if (!errorParam) return null

    const errorMessages: Record<string, string> = {
      user_not_found: "No account found. Please sign up first.",
      github_auth_failed: "GitHub authentication failed. Please try again.",
      google_auth_failed: "Google authentication failed. Please try again.",
      authentication_failed: "Authentication failed. Please try again.",
      no_token: "No authentication token received. Please try again.",
      verification_failed: "Verification failed. Please try again.",
      not_mentor: "You are not a mentor.",
      mentor_login_required:
        "You are a mentor. Please use the 'Login as Mentor' button with Google OAuth.",
    }
    return (
      errorMessages[errorParam] || "An error occurred during authentication."
    )
  }, [searchParams])

  // Show toast for not_mentor and mentor_login_required errors
  useEffect(() => {
    const errorParam = searchParams.get("error")
    const errorMessage = searchParams.get("message")

    if (errorParam === "not_mentor") {
      const message = errorMessage
        ? decodeURIComponent(errorMessage)
        : "You are not a mentor."
      toast.error(message)
    } else if (errorParam === "mentor_login_required") {
      const message = errorMessage
        ? decodeURIComponent(errorMessage)
        : "You are a mentor. Please use the 'Login as Mentor' button with Google OAuth."
      toast.error(message)
    }
  }, [searchParams])

  return (
    <div className="relative flex min-h-svh flex-col items-center justify-center p-6 md:p-10">
      {/* Dark background with subtle gradient */}
      <div className="absolute inset-0 bg-gradient-to-br from-background via-card to-background">
        <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjAiIGhlaWdodD0iNjAiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+PGRlZnM+PHBhdHRlcm4gaWQ9ImdyaWQiIHdpZHRoPSI2MCIgaGVpZ2h0PSI2MCIgcGF0dGVyblVuaXRzPSJ1c2VyU3BhY2VPblVzZSI+PHBhdGggZD0iTSAxMCAwIEwgMCAwIDAgMTAiIGZpbGw9Im5vbmUiIHN0cm9rZT0iZ3JheSIgc3Ryb2tlLXdpZHRoPSIwLjUiIG9wYWNpdHk9IjAuMSIvPjwvcGF0dGVybj48L2RlZnM+PHJlY3Qgd2lkdGg9IjEwMCUiIGhlaWdodD0iMTAwJSIgZmlsbD0idXJsKCNncmlkKSIvPjwvc3ZnPg==')] opacity-5"></div>
        {/* Ambient glow effects */}
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full h-[500px] bg-purple-500/10 opacity-20 blur-[120px] rounded-full pointer-events-none"></div>
        <div className="absolute bottom-0 right-0 w-[500px] h-[500px] bg-indigo-500/10 opacity-20 blur-[100px] rounded-full pointer-events-none"></div>
      </div>

      <div className="relative z-10 flex w-full max-w-5xl flex-col gap-8">
        {/* Error message (if any global error exists outside form) */}
        {error && (
          <div className="animate-in fade-in slide-in-from-top-2 rounded-xl border border-destructive/20 bg-destructive/10 px-4 py-3 text-sm text-destructive backdrop-blur-sm shadow-lg">
            <div className="flex items-center gap-2">
              <svg
                className="size-5 shrink-0"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                />
              </svg>
              <span>{error}</span>
            </div>
          </div>
        )}

        <LoginForm />
      </div>
    </div>
  )
}

export default function Page() {
  return (
    <Suspense
      fallback={
        <div className="relative flex min-h-svh flex-col items-center justify-center overflow-hidden p-6 md:p-10">
          <div className="absolute inset-0 bg-gradient-to-br from-background via-card to-background"></div>
          <div className="relative z-10 flex w-full max-w-sm flex-col items-center gap-6">
            <div className="inline-block h-8 w-8 animate-spin rounded-full border-2 border-border border-t-primary"></div>
          </div>
        </div>
      }
    >
      <LoginPageContent />
    </Suspense>
  )
}
