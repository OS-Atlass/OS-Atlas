"use client"

import * as React from "react"
import { useSearchParams } from "next/navigation"
import Image from "next/image"
import { motion } from "framer-motion"
import { AlertCircle } from "lucide-react"
import { Button } from "@/components/ui/button"
import Link from "next/link"
import Squares from "@/components/Squares"
import TextType from "@/components/TextType"

export function LoginForm() {
  const searchParams = useSearchParams()
  const [error, setError] = React.useState<string | null>(null)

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
                text="Resume Your Mission"
                typingSpeed={100}
                cursorCharacter="|"
                loop={false}
              />
            </h1>
            <p className="text-zinc-400 text-sm lg:text-lg max-w-md mx-auto leading-relaxed">
              Log in to access your personalized command center and continue
              your impact in open source.
            </p>
          </motion.div>
        </div>
      </div>

      {/* Right Side - Login Form */}
      <div className="flex items-center justify-center py-8 lg:py-12 px-4 sm:px-6 lg:px-8 bg-white dark:bg-zinc-950">
        <motion.div
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          className="mx-auto grid w-full max-w-[450px] gap-6"
        >
          <div className="grid gap-2 text-center">
            <h1 className="text-3xl font-bold text-zinc-950 dark:text-white">
              Login
            </h1>
            <p className="text-balance text-zinc-500">
              Sign in to your account
            </p>
          </div>

          <div className="grid gap-4">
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

            <Button
              variant="outline"
              className="w-full bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800 text-zinc-900 dark:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-800 py-6"
              onClick={async () => {
                try {
                  const redirectParam = searchParams.get("redirect")
                  const storedRedirect = localStorage.getItem("auth_redirect")
                  if (redirectParam) {
                    localStorage.setItem("auth_redirect", redirectParam)
                  } else if (storedRedirect) {
                  } else {
                    localStorage.setItem("auth_redirect", "/dashboard")
                  }

                  const { signInWithOAuth } = await import("@/lib/supabaseAuth")
                  await signInWithOAuth("github", false)
                } catch (err) {
                  console.error("GitHub OAuth error:", err)
                  setError(
                    err instanceof Error ? err.message : "GitHub login failed"
                  )
                }
              }}
              type="button"
            >
              <svg
                className="mr-3 h-8 w-8"
                viewBox="0 0 24 24"
                fill="currentColor"
              >
                <path d="M12 0c-6.626 0-12 5.373-12 12 0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23.957-.266 1.983-.399 3.003-.404 1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576 4.765-1.589 8.199-6.086 8.199-11.386 0-6.627-5.373-12-12-12z" />
              </svg>
              <span className="text-lg font-medium">Continue with GitHub</span>
            </Button>

            <div className="relative my-4">
              <div className="absolute inset-0 flex items-center">
                <span className="w-full border-t border-zinc-200 dark:border-zinc-800" />
              </div>
              <div className="relative flex justify-center text-xs uppercase">
                <span className="bg-white dark:bg-zinc-950 px-2 text-zinc-500">
                  Are you a mentor?
                </span>
              </div>
            </div>

            <p className="text-xs text-center text-zinc-500 mb-2">
              Use the same email address from your mentor application.
            </p>

            <Button
              variant="outline"
              className="w-full bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800 text-zinc-900 dark:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-800 hover:border-zinc-300 dark:hover:border-zinc-700 hover:text-zinc-900 dark:hover:text-zinc-100 py-6"
              onClick={async () => {
                try {
                  localStorage.setItem("mentor_login_attempt", "true")
                  localStorage.setItem("auth_redirect", "/mentor-portal")

                  const { signInWithOAuth } = await import("@/lib/supabaseAuth")
                  await signInWithOAuth("google", false)
                } catch (err) {
                  console.error("Google OAuth error:", err)
                  setError(
                    err instanceof Error ? err.message : "Mentor login failed"
                  )
                }
              }}
              type="button"
            >
              <svg className="mr-3 h-8 w-8" viewBox="0 0 24 24">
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
              <span className="text-lg font-medium">Login as Mentor</span>
            </Button>
          </div>

          <div className="mt-4 text-center text-sm text-zinc-500">
            Don&apos;t have an account?{" "}
            <Link
              href="/signup"
              className="underline hover:text-zinc-900 dark:hover:text-white transition-colors"
            >
              Sign up
            </Link>
          </div>
        </motion.div>
      </div>
    </div>
  )
}
