"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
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
import { ArrowLeft, Upload, FileText } from "lucide-react"
import Link from "next/link"

export default function MentorRegisterPage() {
  const router = useRouter()
  const [submitting, setSubmitting] = useState(false)
  const [resumeFile, setResumeFile] = useState<File | null>(null)
  const [formData, setFormData] = useState({
    email: "",
    fullName: "",
    collegeName: "",
    degree: "",
    year: "",
    major: "",
    experience: "",
    openSourceContributions: "",
    githubUrl: "",
    linkedinUrl: "",
    bio: "",
    expertise: "",
    whyMentor: "",
    weeklyAvailability: "",
    additionalInfo: "",
  })

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      // Check file size (5MB limit)
      if (file.size > 5 * 1024 * 1024) {
        toast.error("File size must be less than 5MB")
        return
      }
      // Check file type
      const allowedTypes = [".pdf", ".doc", ".docx"]
      const ext = file.name.toLowerCase().substring(file.name.lastIndexOf("."))
      if (!allowedTypes.includes(ext)) {
        toast.error("Only PDF, DOC, and DOCX files are allowed")
        return
      }
      setResumeFile(file)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    // Validate required fields
    if (!formData.email || !formData.fullName || !formData.experience) {
      toast.error("Please fill in all required fields")
      return
    }

    setSubmitting(true)
    try {
      const formDataToSend = new FormData()

      // Add all form fields
      Object.entries(formData).forEach(([key, value]) => {
        if (value) {
          formDataToSend.append(key, value)
        }
      })

      // Add resume file if selected
      if (resumeFile) {
        formDataToSend.append("resume", resumeFile)
      }

      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_BASE_URL || "https://os-atlas-backend-689708011722.us-central1.run.app"}/api/mentor/register`,
        {
          method: "POST",
          body: formDataToSend,
        }
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(
          data.error || data.message || "Failed to submit registration"
        )
      }

      toast.success(
        "Registration submitted successfully! Your application will be reviewed by an admin."
      )
      router.push("/mentor/register/success")
    } catch (error: unknown) {
      const errorMessage =
        error instanceof Error ? error.message : "Failed to submit registration"
      toast.error(errorMessage)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="container mx-auto p-6 max-w-4xl">
      <Link
        href="/signup"
        className="inline-flex items-center gap-2 text-muted-foreground hover:text-foreground mb-6"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Sign Up
      </Link>

      <Card>
        <CardHeader>
          <CardTitle className="text-3xl">Become a Mentor</CardTitle>
          <CardDescription>
            Fill out this comprehensive form to apply as a mentor. Your
            application will be reviewed by our admin team.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Personal Information */}
            <div className="space-y-4">
              <h3 className="text-lg font-semibold border-b pb-2">
                Personal Information
              </h3>

              <div>
                <Label htmlFor="email">Email Address *</Label>
                <Input
                  id="email"
                  type="email"
                  value={formData.email}
                  onChange={(e) =>
                    setFormData({ ...formData, email: e.target.value })
                  }
                  required
                  placeholder="your.email@example.com"
                />
              </div>

              <div>
                <Label htmlFor="fullName">Full Name *</Label>
                <Input
                  id="fullName"
                  value={formData.fullName}
                  onChange={(e) =>
                    setFormData({ ...formData, fullName: e.target.value })
                  }
                  required
                  placeholder="John Doe"
                />
              </div>
            </div>

            {/* Education Details */}
            <div className="space-y-4">
              <h3 className="text-lg font-semibold border-b pb-2">
                Education Details
              </h3>

              <div>
                <Label htmlFor="collegeName">College/University Name</Label>
                <Input
                  id="collegeName"
                  value={formData.collegeName}
                  onChange={(e) =>
                    setFormData({ ...formData, collegeName: e.target.value })
                  }
                  placeholder="MIT, Stanford University, etc."
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <Label htmlFor="degree">Degree</Label>
                  <Input
                    id="degree"
                    value={formData.degree}
                    onChange={(e) =>
                      setFormData({ ...formData, degree: e.target.value })
                    }
                    placeholder="B.Tech, M.S., Ph.D., etc."
                  />
                </div>

                <div>
                  <Label htmlFor="year">Year</Label>
                  <Input
                    id="year"
                    value={formData.year}
                    onChange={(e) =>
                      setFormData({ ...formData, year: e.target.value })
                    }
                    placeholder="2024, 3rd Year, etc."
                  />
                </div>

                <div>
                  <Label htmlFor="major">Major</Label>
                  <Input
                    id="major"
                    value={formData.major}
                    onChange={(e) =>
                      setFormData({ ...formData, major: e.target.value })
                    }
                    placeholder="Computer Science, etc."
                  />
                </div>
              </div>
            </div>

            {/* Experience & Links */}
            <div className="space-y-4">
              <h3 className="text-lg font-semibold border-b pb-2">
                Experience & Links
              </h3>

              <div>
                <Label htmlFor="experience">Experience *</Label>
                <Textarea
                  id="experience"
                  value={formData.experience}
                  onChange={(e) =>
                    setFormData({ ...formData, experience: e.target.value })
                  }
                  required
                  rows={4}
                  placeholder="Describe your professional experience, projects, and achievements..."
                />
              </div>

              <div>
                <Label htmlFor="openSourceContributions">
                  Open Source Contributions
                </Label>
                <Textarea
                  id="openSourceContributions"
                  value={formData.openSourceContributions}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      openSourceContributions: e.target.value,
                    })
                  }
                  rows={3}
                  placeholder="Describe your open source contributions, projects you've contributed to, etc."
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="githubUrl">GitHub Profile URL</Label>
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
                  <Label htmlFor="linkedinUrl">LinkedIn Profile URL</Label>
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
              </div>

              <div>
                <Label htmlFor="resume">
                  Resume (PDF, DOC, DOCX - Max 5MB)
                </Label>
                <div className="mt-2">
                  <label className="flex flex-col items-center justify-center w-full h-32 border-2 border-dashed border-gray-300 rounded-lg cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-800">
                    <div className="flex flex-col items-center justify-center pt-5 pb-6">
                      <Upload className="w-8 h-8 mb-2 text-gray-400" />
                      <p className="mb-2 text-sm text-gray-500">
                        <span className="font-semibold">Click to upload</span>{" "}
                        or drag and drop
                      </p>
                      <p className="text-xs text-gray-500">
                        PDF, DOC, DOCX (MAX. 5MB)
                      </p>
                    </div>
                    <input
                      id="resume"
                      type="file"
                      className="hidden"
                      accept=".pdf,.doc,.docx"
                      onChange={handleFileChange}
                    />
                  </label>
                  {resumeFile && (
                    <div className="mt-2 flex items-center gap-2 text-sm text-green-600">
                      <FileText className="h-4 w-4" />
                      <span>{resumeFile.name}</span>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Additional Information */}
            <div className="space-y-4">
              <h3 className="text-lg font-semibold border-b pb-2">
                Additional Information
              </h3>

              <div>
                <Label htmlFor="bio">Bio</Label>
                <Textarea
                  id="bio"
                  value={formData.bio}
                  onChange={(e) =>
                    setFormData({ ...formData, bio: e.target.value })
                  }
                  rows={3}
                  placeholder="A brief introduction about yourself..."
                />
              </div>

              <div>
                <Label htmlFor="expertise">
                  Areas of Expertise (comma-separated)
                </Label>
                <Input
                  id="expertise"
                  value={formData.expertise}
                  onChange={(e) =>
                    setFormData({ ...formData, expertise: e.target.value })
                  }
                  placeholder="React, Node.js, Python, Machine Learning, etc."
                />
              </div>

              <div>
                <Label htmlFor="whyMentor">Why do you want to mentor?</Label>
                <Textarea
                  id="whyMentor"
                  value={formData.whyMentor}
                  onChange={(e) =>
                    setFormData({ ...formData, whyMentor: e.target.value })
                  }
                  rows={3}
                  placeholder="Share your motivation for becoming a mentor..."
                />
              </div>

              <div>
                <Label htmlFor="weeklyAvailability">Weekly Availability</Label>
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
                />
              </div>

              <div>
                <Label htmlFor="additionalInfo">Additional Information</Label>
                <Textarea
                  id="additionalInfo"
                  value={formData.additionalInfo}
                  onChange={(e) =>
                    setFormData({ ...formData, additionalInfo: e.target.value })
                  }
                  rows={3}
                  placeholder="Any other information that would help us evaluate your application..."
                />
              </div>
            </div>

            <div className="flex gap-4 pt-4">
              <Button type="submit" disabled={submitting} className="flex-1">
                {submitting ? "Submitting..." : "Submit Application"}
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => router.back()}
                disabled={submitting}
              >
                Cancel
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
