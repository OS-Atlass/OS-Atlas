"use client"

import { useMemo, Suspense } from "react"
import { useSearchParams } from "next/navigation"
import { LoginForm } from "@/app/login/components/login-form"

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
    }
    return (
      errorMessages[errorParam] || "An error occurred during authentication."
    )
  }, [searchParams])

  return (
    <div className="relative flex min-h-svh flex-col items-center justify-center p-6 md:p-10">
      {/* Dark background with subtle gradient */}
      <div className="absolute inset-0 bg-[#0F0B18]">
        <div className="absolute inset-0 bg-gradient-to-br from-[#1A1528] via-[#0F0B18] to-[#271E37] opacity-80"></div>
        <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjAiIGhlaWdodD0iNjAiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+PGRlZnM+PHBhdHRlcm4gaWQ9ImdyaWQiIHdpZHRoPSI2MCIgaGVpZ2h0PSI2MCIgcGF0dGVyblVuaXRzPSJ1c2VyU3BhY2VPblVzZSI+PHBhdGggZD0iTSAxMCAwIEwgMCAwIDAgMTAiIGZpbGw9Im5vbmUiIHN0cm9rZT0id2hpdGUiIHN0cm9rZS13aWR0aD0iMC41IiBvcGFjaXR5PSIwLjEiLz48L3BhdHRlcm4+PC9kZWZzPjxyZWN0IHdpZHRoPSIxMDAlIiBoZWlnaHQ9IjEwMCUiIGZpbGw9InVybCgjZ3JpZCkiLz48L3N2Zz4=')] opacity-10"></div>
        {/* Ambient glow effects */}
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full h-[500px] bg-[#8A6FA0] opacity-10 blur-[120px] rounded-full pointer-events-none"></div>
        <div className="absolute bottom-0 right-0 w-[500px] h-[500px] bg-[#533F67] opacity-10 blur-[100px] rounded-full pointer-events-none"></div>
      </div>

      <div className="relative z-10 flex w-full max-w-5xl flex-col gap-8">
        {/* Error message (if any global error exists outside form) */}
        {error && (
          <div className="animate-in fade-in slide-in-from-top-2 rounded-xl border border-red-500/50 bg-red-500/10 px-4 py-3 text-sm text-red-100 backdrop-blur-sm shadow-lg">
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
          <div className="absolute inset-0 bg-gradient-to-br from-[#271E37] via-[#3D2F4F] to-[#533F67] dark:from-[#0F0B18] dark:via-[#1A1528] dark:to-[#271E37]"></div>
          <div className="relative z-10 flex w-full max-w-sm flex-col items-center gap-6">
            <div className="inline-block h-8 w-8 animate-spin rounded-full border-2 border-white/30 border-t-white"></div>
          </div>
        </div>
      }
    >
      <LoginPageContent />
    </Suspense>
  )
}
