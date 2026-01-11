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
import {
  CheckCircle,
  Clock,
  XCircle,
  User,
  Layers,
  Github,
  Linkedin,
} from "lucide-react"
import { CompassLoader } from "@/components/ui/compass-loader"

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
      <div className="flex items-center justify-center min-h-screen bg-zinc-50 dark:bg-zinc-950">
        <CompassLoader size={64} />
      </div>
    )
  }

  if (application) {
    return (
      <div className="min-h-screen w-full bg-zinc-50 dark:bg-zinc-950 flex items-center justify-center p-4 md:p-6">
        <Card className="w-full max-w-2xl bg-white dark:bg-zinc-950 border-zinc-200 dark:border-zinc-800 shadow-2xl">
          <CardHeader>
            <CardTitle className="text-zinc-950 dark:text-white">
              Mentor Application Status
            </CardTitle>
            <CardDescription className="text-zinc-500">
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
                    <div className="text-sm text-zinc-500">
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
                    <div className="text-sm text-zinc-500">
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
                    <div className="text-sm text-zinc-500">
                      {application.reviewNotes ||
                        "Your application was not approved at this time."}
                    </div>
                  </div>
                </>
              )}
            </div>
            <div className="pt-4 border-t border-zinc-200 dark:border-zinc-800">
              <div className="space-y-2 text-zinc-700 dark:text-zinc-300">
                <div>
                  <strong className="text-zinc-900 dark:text-zinc-100">
                    Full Name:
                  </strong>{" "}
                  {application.fullName}
                </div>
                <div>
                  <strong className="text-zinc-900 dark:text-zinc-100">
                    Bio:
                  </strong>{" "}
                  {application.bio}
                </div>
                <div>
                  <strong className="text-zinc-900 dark:text-zinc-100">
                    Expertise:
                  </strong>{" "}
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
    <div className="min-h-screen w-full bg-zinc-50 dark:bg-zinc-950 flex items-center justify-center p-4 md:p-6">
      <Card className="w-full max-w-2xl bg-white dark:bg-zinc-950 border-zinc-200 dark:border-zinc-800 shadow-2xl">
        <CardHeader>
          <CardTitle className="text-zinc-950 dark:text-white">
            Become a Mentor
          </CardTitle>
          <CardDescription className="text-zinc-500">
            Apply to become a mentor and help students in their open source
            journey
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label
                htmlFor="fullName"
                className="text-zinc-950 dark:text-white"
              >
                Full Name *
              </Label>
              <div className="relative">
                <User className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-500 pointer-events-none" />
                <Input
                  id="fullName"
                  value={formData.fullName}
                  onChange={(e) =>
                    setFormData({ ...formData, fullName: e.target.value })
                  }
                  required
                  className="pl-10 bg-zinc-50 dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800 text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-500 focus-visible:border-white focus-visible:ring-4 focus-visible:ring-white/10 transition-all outline-none"
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="bio" className="text-zinc-950 dark:text-white">
                Bio *
              </Label>
              <Textarea
                id="bio"
                value={formData.bio}
                onChange={(e) =>
                  setFormData({ ...formData, bio: e.target.value })
                }
                required
                rows={3}
                className="bg-zinc-50 dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800 text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-500 focus-visible:border-white focus-visible:ring-4 focus-visible:ring-white/10 transition-all outline-none"
              />
            </div>

            <div className="space-y-2">
              <Label
                htmlFor="expertise"
                className="text-zinc-950 dark:text-white"
              >
                Expertise (comma-separated) *
              </Label>
              <div className="relative">
                <Layers className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-500 pointer-events-none" />
                <Input
                  id="expertise"
                  value={formData.expertise}
                  onChange={(e) =>
                    setFormData({ ...formData, expertise: e.target.value })
                  }
                  placeholder="e.g., React, Node.js, Python"
                  required
                  className="pl-10 bg-zinc-50 dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800 text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-500 focus-visible:border-white focus-visible:ring-4 focus-visible:ring-white/10 transition-all outline-none"
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label
                htmlFor="experience"
                className="text-zinc-950 dark:text-white"
              >
                Experience *
              </Label>
              <Textarea
                id="experience"
                value={formData.experience}
                onChange={(e) =>
                  setFormData({ ...formData, experience: e.target.value })
                }
                required
                rows={3}
                className="bg-zinc-50 dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800 text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-500 focus-visible:border-white focus-visible:ring-4 focus-visible:ring-white/10 transition-all outline-none"
              />
            </div>

            <div className="space-y-2">
              <Label
                htmlFor="githubUrl"
                className="text-zinc-950 dark:text-white"
              >
                GitHub URL
              </Label>
              <div className="relative">
                <Github className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-500 pointer-events-none" />
                <Input
                  id="githubUrl"
                  type="url"
                  value={formData.githubUrl}
                  onChange={(e) =>
                    setFormData({ ...formData, githubUrl: e.target.value })
                  }
                  placeholder="https://github.com/username"
                  className="pl-10 bg-zinc-50 dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800 text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-500 focus-visible:border-white focus-visible:ring-4 focus-visible:ring-white/10 transition-all outline-none"
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label
                htmlFor="linkedinUrl"
                className="text-zinc-950 dark:text-white"
              >
                LinkedIn URL
              </Label>
              <div className="relative">
                <Linkedin className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-500 pointer-events-none" />
                <Input
                  id="linkedinUrl"
                  type="url"
                  value={formData.linkedinUrl}
                  onChange={(e) =>
                    setFormData({ ...formData, linkedinUrl: e.target.value })
                  }
                  placeholder="https://linkedin.com/in/username"
                  className="pl-10 bg-zinc-50 dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800 text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-500 focus-visible:border-white focus-visible:ring-4 focus-visible:ring-white/10 transition-all outline-none"
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label
                htmlFor="whyMentor"
                className="text-zinc-950 dark:text-white"
              >
                Why do you want to mentor? *
              </Label>
              <Textarea
                id="whyMentor"
                value={formData.whyMentor}
                onChange={(e) =>
                  setFormData({ ...formData, whyMentor: e.target.value })
                }
                required
                rows={3}
                className="bg-zinc-50 dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800 text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-500 focus-visible:border-white focus-visible:ring-4 focus-visible:ring-white/10 transition-all outline-none"
              />
            </div>

            <div className="space-y-2">
              <Label
                htmlFor="weeklyAvailability"
                className="text-zinc-950 dark:text-white"
              >
                Weekly Availability *
              </Label>
              <div className="relative">
                <Clock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-500 pointer-events-none" />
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
                  className="pl-10 bg-zinc-50 dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800 text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-500 focus-visible:border-white focus-visible:ring-4 focus-visible:ring-white/10 transition-all outline-none"
                />
              </div>
            </div>

            <Button
              type="submit"
              disabled={submitting}
              className="w-full bg-white hover:bg-zinc-100 text-zinc-900 border border-zinc-200 dark:border-zinc-800 shadow-lg shadow-zinc-500/20 transition-all hover:scale-[1.02]"
            >
              {submitting ? "Submitting..." : "Submit Application"}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
