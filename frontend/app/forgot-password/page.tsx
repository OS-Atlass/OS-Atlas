"use client"

import { Suspense } from "react"
import { ForgotPasswordForm } from "./components/forgot-password-form"
import { useSearchParams } from "next/navigation"

function ForgotPasswordContent() {
  const searchParams = useSearchParams()
  const emailFromQuery = searchParams.get("email") || ""

  return (
    <div className="relative flex min-h-svh flex-col items-center justify-center p-6 md:p-10">
      {/* Dark background with subtle gradient */}
      <div className="absolute inset-0 bg-zinc-50 dark:bg-zinc-950">
        <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjAiIGhlaWdodD0iNjAiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+PGRlZnM+PHBhdHRlcm4gaWQ9ImdyaWQiIHdpZHRoPSI2MCIgaGVpZ2h0PSI2MCIgcGF0dGVyblVuaXRzPSJ1c2VyU3BhY2VPblVzZSI+PHBhdGggZD0iTSAxMCAwIEwgMCAwIDAgMTAiIGZpbGw9Im5vbmUiIHN0cm9rZT0iZ3JheSIgc3Ryb2tlLXdpZHRoPSIwLjUiIG9wYWNpdHk9IjAuMSIvPjwvcGF0dGVybj48L2RlZnM+PHJlY3Qgd2lkdGg9IjEwMCUiIGhlaWdodD0iMTAwJSIgZmlsbD0idXJsKCNncmlkKSIvPjwvc3ZnPg==')] opacity-5"></div>
      </div>

      <div className="relative z-10 flex w-full max-w-5xl flex-col gap-8">
        <ForgotPasswordForm initialEmail={emailFromQuery} />
      </div>
    </div>
  )
}

export default function ForgotPasswordPage() {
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
      <ForgotPasswordContent />
    </Suspense>
  )
}
