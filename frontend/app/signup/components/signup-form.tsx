"use client"

import * as React from "react"
import { useSearchParams } from "next/navigation"
import Image from "next/image"
import { motion } from "framer-motion"
import { Loader2, AlertCircle } from "lucide-react"
import { Button } from "@/components/ui/button"
import Link from "next/link"
import Squares from "@/components/Squares"
import TextType from "@/components/TextType"

export function SignupForm() {
  const searchParams = useSearchParams()
  const [isLoading, setIsLoading] = React.useState(false)
  const [error, setError] = React.useState<string | null>(null)

  return (
    <div className="w-full flex flex-col lg:grid lg:min-h-[700px] lg:grid-cols-2 xl:min-h-[900px] rounded-xl overflow-hidden border border-zinc-200 dark:border-zinc-800 shadow-2xl bg-white dark:bg-zinc-950">
      {/* Left Side - Design */}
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

      {/* Right Side - Signup Options */}
      <div className="flex items-center justify-center py-8 lg:py-12 px-4 sm:px-6 lg:px-8 bg-white dark:bg-zinc-950">
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          className="mx-auto grid w-full max-w-[450px] gap-6"
        >
          <div className="text-center">
            <h1 className="text-3xl font-bold text-zinc-950 dark:text-white">
              Sign Up
            </h1>
            <p className="text-balance text-zinc-500 mt-2">
              Create an account to get started
            </p>
          </div>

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

          <div className="grid gap-4">
            <Button
              variant="outline"
              className="w-full bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800 text-zinc-900 dark:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-800 h-12 text-base"
              onClick={async () => {
                try {
                  setIsLoading(true)
                  // Store redirect URL before OAuth
                  const redirectParam = searchParams.get("redirect")
                  if (redirectParam) {
                    localStorage.setItem("auth_redirect", redirectParam)
                  } else {
                    localStorage.setItem("auth_redirect", "/dashboard")
                  }

                  const { signInWithOAuth } = await import("@/lib/supabaseAuth")
                  await signInWithOAuth("github", true)
                } catch (err) {
                  console.error("GitHub OAuth error:", err)
                  setError(
                    err instanceof Error ? err.message : "GitHub signup failed"
                  )
                } finally {
                  setIsLoading(false)
                }
              }}
              disabled={isLoading}
            >
              {isLoading ? (
                <Loader2 className="mr-2 h-5 w-5 animate-spin" />
              ) : (
                <svg
                  className="mr-2 h-5 w-5"
                  viewBox="0 0 24 24"
                  fill="currentColor"
                >
                  <path d="M12 0c-6.626 0-12 5.373-12 12 0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23.957-.266 1.983-.399 3.003-.404 1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576 4.765-1.589 8.199-6.086 8.199-11.386 0-6.627-5.373-12-12-12z" />
                </svg>
              )}
              Sign up with GitHub
            </Button>

            <div className="relative py-4">
              <div className="absolute inset-0 flex items-center">
                <span className="w-full border-t border-zinc-200 dark:border-zinc-800" />
              </div>
              <div className="relative flex justify-center text-xs uppercase">
                <span className="bg-white dark:bg-zinc-950 px-2 text-zinc-500">
                  Or
                </span>
              </div>
            </div>

            <div className="text-center space-y-4">
              <p className="text-sm text-zinc-500">
                Want to mentor students? Click below to fill out a comprehensive
                mentor application form.
              </p>

              <Link href="/mentor/register" className="block w-full">
                <Button
                  variant="outline"
                  className="w-full bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800 text-zinc-900 dark:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-800 hover:border-zinc-300 dark:hover:border-zinc-700 hover:text-zinc-900 dark:hover:text-zinc-100 h-12 text-base"
                >
                  Become a Mentor
                </Button>
              </Link>
            </div>
          </div>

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
