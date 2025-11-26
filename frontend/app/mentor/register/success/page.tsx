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
    <div className="container mx-auto p-6 max-w-2xl">
      <Card>
        <CardHeader>
          <div className="flex items-center gap-3">
            <CheckCircle className="h-8 w-8 text-green-600" />
            <div>
              <CardTitle className="text-2xl">
                Application Submitted Successfully!
              </CardTitle>
              <CardDescription>
                Your mentor registration has been received
              </CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <p>
            Thank you for your interest in becoming a mentor! Your application
            has been submitted and is now pending review by our admin team.
          </p>

          <div className="bg-blue-50 dark:bg-blue-950 p-4 rounded-lg">
            <h4 className="font-semibold mb-2">What happens next?</h4>
            <ul className="list-disc list-inside space-y-1 text-sm">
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
              <Button className="w-full">Return to Home</Button>
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
