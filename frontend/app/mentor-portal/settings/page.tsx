"use client"

import { useAuth } from "@/contexts/AuthContext"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { CheckCircle } from "lucide-react"

export default function MentorSettingsPage() {
  const { user } = useAuth()

  return (
    <div className="container mx-auto p-6 space-y-6">
      <div>
        <h1 className="text-3xl font-bold mb-2">Settings</h1>
        <p className="text-muted-foreground">
          Manage your mentor account settings
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Video Meeting Integration</CardTitle>
          <CardDescription>
            Meeting links are automatically generated using Jitsi Meet
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center gap-3">
            <CheckCircle className="h-5 w-5 text-green-600" />
            <div>
              <div className="font-medium">Jitsi Meet Enabled</div>
              <div className="text-sm text-muted-foreground">
                Meeting links are automatically generated when you accept
                sessions
              </div>
            </div>
          </div>

          <div className="p-3 bg-blue-50 dark:bg-blue-950 rounded-lg">
            <p className="text-sm text-blue-900 dark:text-blue-100">
              <strong>How it works:</strong> When you accept a mentoring
              session, a Jitsi Meet link is automatically generated.
              <br />
              No setup required - it works out of the box!
            </p>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Account Information</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            <div>
              <strong>Username:</strong> {user?.username}
            </div>
            <div>
              <strong>Email:</strong> {user?.email}
            </div>
            <div>
              <strong>Mentor Status:</strong>{" "}
              {user?.isMentor ? (
                <span className="text-green-600">Active Mentor</span>
              ) : (
                <span className="text-gray-600">Not a mentor</span>
              )}
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
