"use client"

import { useMemo, Suspense, useEffect } from "react"
import { useSearchParams } from "next/navigation"
import { LoginForm } from "@/app/login/components/login-form"
import { toast } from "sonner"
import { AlertCircle } from "lucide-react"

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
      <div className="absolute inset-0 bg-zinc-50 dark:bg-zinc-950">
        <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjAiIGhlaWdodD0iNjAiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+PGRlZnM+PHBhdHRlcm4gaWQ9ImdyaWQiIHdpZHRoPSI2MCIgaGVpZ2h0PSI2MCIgcGF0dGVyblVuaXRzPSJ1c2VyU3BhY2VPblVzZSI+PHBhdGggZD0iTSAxMCAwIEwgMCAwIDAgMTAiIGZpbGw9Im5vbmUiIHN0cm9rZT0iZ3JheSIgc3Ryb2tlLXdpZHRoPSIwLjUiIG9wYWNpdHk9IjAuMSIvPjwvcGF0dGVybj48L2RlZnM+PHJlY3Qgd2lkdGg9IjEwMCUiIGhlaWdodD0iMTAwJSIgZmlsbD0idXJsKCNncmlkKSIvPjwvc3ZnPg==')] opacity-5"></div>
      </div>

      <div className="relative z-10 flex w-full max-w-7xl flex-col gap-8">
        {/* Error message (if any global error exists outside form) */}
        {error && (
          <div className="animate-in fade-in slide-in-from-top-2 rounded-xl border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/30 px-4 py-3 text-sm text-red-600 dark:text-red-400 backdrop-blur-sm shadow-lg">
            <div className="flex items-center gap-2">
              <AlertCircle className="size-5 shrink-0" />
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
          <div className="absolute inset-0 bg-zinc-50 dark:bg-zinc-950"></div>
          <div className="relative z-10 flex w-full max-w-sm flex-col items-center gap-6">
            <div className="inline-block h-8 w-8 animate-spin rounded-full border-2 border-zinc-200 dark:border-zinc-800 border-t-zinc-900 dark:border-t-zinc-50"></div>
          </div>
        </div>
      }
    >
      <LoginPageContent />
    </Suspense>
  )
}
