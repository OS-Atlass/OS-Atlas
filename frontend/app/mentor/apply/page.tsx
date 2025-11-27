"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { useAuth } from "@/contexts/AuthContext"
import { getToken } from "@/lib/auth"
import {
  submitMentorApplication,
  getMentorApplicationStatus,
  type MentorApplication,
} from "@/lib/api"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { toast } from "sonner"
import { CheckCircle, Clock, XCircle } from "lucide-react"

export default function MentorApplyPage() {
  const { isAuthenticated } = useAuth()
  const router = useRouter()
  const [application, setApplication] = useState<MentorApplication | null>(null)
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [formData, setFormData] = useState({
    fullName: "",
    bio: "",
    expertise: "",
    experience: "",
    githubUrl: "",
    linkedinUrl: "",
    whyMentor: "",
    weeklyAvailability: "",
  })

  useEffect(() => {
    if (!isAuthenticated) {
      router.push("/login?redirect=/mentor/apply")
      return
    }

    const fetchApplication = async () => {
      const token = getToken()
      if (!token) return

      try {
        const response = await getMentorApplicationStatus(token)
        if (response.application) {
          setApplication(response.application)
        }
      } catch {
        // Application doesn't exist yet, that's fine
      } finally {
        setLoading(false)
      }
    }

    fetchApplication()
  }, [isAuthenticated, router])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    const token = getToken()
    if (!token) {
      router.push("/login")
      return
    }

    setSubmitting(true)
    try {
      const expertiseArray = formData.expertise
        .split(",")
        .map((e) => e.trim())
        .filter(Boolean)

      await submitMentorApplication(token, {
        fullName: formData.fullName,
        bio: formData.bio,
        expertise: expertiseArray,
        experience: formData.experience,
        githubUrl: formData.githubUrl || undefined,
        linkedinUrl: formData.linkedinUrl || undefined,
        whyMentor: formData.whyMentor,
        weeklyAvailability: formData.weeklyAvailability,
      })

      toast.success("Application submitted successfully!")
      router.push("/dashboard")
    } catch (error: unknown) {
      const errorMessage =
        error instanceof Error ? error.message : "Failed to submit application"
      toast.error(errorMessage)
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-lg">Loading...</div>
      </div>
    )
  }

  if (application) {
    return (
      <div className="container mx-auto p-6 max-w-2xl">
        <Card>
          <CardHeader>
            <CardTitle>Mentor Application Status</CardTitle>
            <CardDescription>
              Your application has been submitted
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center gap-3">
              {application.status === "APPROVED" && (
                <>
                  <CheckCircle className="h-6 w-6 text-green-600" />
                  <div>
                    <div className="font-semibold text-green-600">Approved</div>
                    <div className="text-sm text-muted-foreground">
                      Congratulations! You are now a mentor.
                    </div>
                  </div>
                </>
              )}
              {application.status === "PENDING" && (
                <>
                  <Clock className="h-6 w-6 text-yellow-600" />
                  <div>
                    <div className="font-semibold text-yellow-600">
                      Pending Review
                    </div>
                    <div className="text-sm text-muted-foreground">
                      Your application is under review. We&apos;ll notify you
                      once it&apos;s processed.
                    </div>
                  </div>
                </>
              )}
              {application.status === "REJECTED" && (
                <>
                  <XCircle className="h-6 w-6 text-red-600" />
                  <div>
                    <div className="font-semibold text-red-600">Rejected</div>
                    <div className="text-sm text-muted-foreground">
                      {application.reviewNotes ||
                        "Your application was not approved at this time."}
                    </div>
                  </div>
                </>
              )}
            </div>
            <div className="pt-4 border-t">
              <div className="space-y-2">
                <div>
                  <strong>Full Name:</strong> {application.fullName}
                </div>
                <div>
                  <strong>Bio:</strong> {application.bio}
                </div>
                <div>
                  <strong>Expertise:</strong>{" "}
                  {application.expertise?.join(", ") || "Not provided"}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="container mx-auto p-6 max-w-2xl">
      <Card>
        <CardHeader>
          <CardTitle>Become a Mentor</CardTitle>
          <CardDescription>
            Apply to become a mentor and help students in their open source
            journey
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <Label htmlFor="fullName">Full Name *</Label>
              <Input
                id="fullName"
                value={formData.fullName}
                onChange={(e) =>
                  setFormData({ ...formData, fullName: e.target.value })
                }
                required
              />
            </div>

            <div>
              <Label htmlFor="bio">Bio *</Label>
              <Textarea
                id="bio"
                value={formData.bio}
                onChange={(e) =>
                  setFormData({ ...formData, bio: e.target.value })
                }
                required
                rows={3}
              />
            </div>

            <div>
              <Label htmlFor="expertise">Expertise (comma-separated) *</Label>
              <Input
                id="expertise"
                value={formData.expertise}
                onChange={(e) =>
                  setFormData({ ...formData, expertise: e.target.value })
                }
                placeholder="e.g., React, Node.js, Python"
                required
              />
            </div>

            <div>
              <Label htmlFor="experience">Experience *</Label>
              <Textarea
                id="experience"
                value={formData.experience}
                onChange={(e) =>
                  setFormData({ ...formData, experience: e.target.value })
                }
                required
                rows={3}
              />
            </div>

            <div>
              <Label htmlFor="githubUrl">GitHub URL</Label>
              <Input
                id="githubUrl"
                type="url"
                value={formData.githubUrl}
                onChange={(e) =>
                  setFormData({ ...formData, githubUrl: e.target.value })
                }
                placeholder="https://github.com/username"
              />
            </div>

            <div>
              <Label htmlFor="linkedinUrl">LinkedIn URL</Label>
              <Input
                id="linkedinUrl"
                type="url"
                value={formData.linkedinUrl}
                onChange={(e) =>
                  setFormData({ ...formData, linkedinUrl: e.target.value })
                }
                placeholder="https://linkedin.com/in/username"
              />
            </div>

            <div>
              <Label htmlFor="whyMentor">Why do you want to mentor? *</Label>
              <Textarea
                id="whyMentor"
                value={formData.whyMentor}
                onChange={(e) =>
                  setFormData({ ...formData, whyMentor: e.target.value })
                }
                required
                rows={3}
              />
            </div>

            <div>
              <Label htmlFor="weeklyAvailability">Weekly Availability *</Label>
              <Input
                id="weeklyAvailability"
                value={formData.weeklyAvailability}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    weeklyAvailability: e.target.value,
                  })
                }
                placeholder="e.g., Weekends, 2-3 hours per week"
                required
              />
            </div>

            <Button type="submit" disabled={submitting} className="w-full">
              {submitting ? "Submitting..." : "Submit Application"}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
