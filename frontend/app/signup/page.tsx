"use client"

import { useMemo, Suspense } from "react"
import { useSearchParams } from "next/navigation"
import { SignupForm } from "./components/signup-form"

function SignupPageContent() {
  const searchParams = useSearchParams()

  const error = useMemo(() => {
    const errorParam = searchParams.get("error")
    const errorMessage = searchParams.get("message")

    if (errorMessage) {
      return decodeURIComponent(errorMessage)
    }

    if (!errorParam) return null

    const errorMessages: Record<string, string> = {
      account_exists:
        "An account with this email already exists. Please use the login page to sign in.",
      github_auth_failed: "GitHub authentication failed. Please try again.",
      google_auth_failed: "Google authentication failed. Please try again.",
      authentication_failed: "Authentication failed. Please try again.",
      no_token: "No authentication token received. Please try again.",
    }
    return (
      errorMessages[errorParam] || "An error occurred during authentication."
    )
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

        <SignupForm />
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
      <SignupPageContent />
    </Suspense>
  )
}
