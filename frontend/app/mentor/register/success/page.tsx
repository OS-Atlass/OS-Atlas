"use client"

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { CheckCircle } from "lucide-react"
import Link from "next/link"

export default function MentorRegisterSuccessPage() {
  return (
    <div className="min-h-screen w-full bg-zinc-50 dark:bg-zinc-950 flex items-center justify-center p-4 md:p-6">
      <Card className="w-full max-w-2xl bg-white dark:bg-zinc-950 border-zinc-200 dark:border-zinc-800 shadow-2xl">
        <CardHeader>
          <div className="flex items-center gap-3">
            <CheckCircle className="h-8 w-8 text-green-600" />
            <div>
              <CardTitle className="text-2xl text-zinc-950 dark:text-white">
                Application Submitted Successfully!
              </CardTitle>
              <CardDescription className="text-zinc-500">
                Your mentor registration has been received
              </CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-zinc-700 dark:text-zinc-300">
            Thank you for your interest in becoming a mentor! Your application
            has been submitted and is now pending review by our admin team.
          </p>

          <div className="bg-zinc-100 dark:bg-zinc-900 p-4 rounded-lg">
            <h4 className="font-semibold mb-2 text-zinc-900 dark:text-zinc-100">
              What happens next?
            </h4>
            <ul className="list-disc list-inside space-y-1 text-sm text-zinc-600 dark:text-zinc-400">
              <li>Our admin team will review your application</li>
              <li>
                We&apos;ll check your education, experience, and links
                (LinkedIn, GitHub, resume)
              </li>
              <li>
                If approved, you&apos;ll receive an email with your login
                credentials
              </li>
              <li>You can then log in and start mentoring students</li>
            </ul>
          </div>

          <div className="pt-4">
            <Link href="/">
              <Button className="w-full bg-white hover:bg-zinc-100 text-zinc-900 border border-zinc-200 dark:border-zinc-800 shadow-lg shadow-zinc-500/20 transition-all hover:scale-[1.02]">
                Return to Home
              </Button>
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
