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
import {
  ArrowLeft,
  Upload,
  FileText,
  Mail,
  User,
  Building2,
  GraduationCap,
  Calendar,
  BookOpen,
  Briefcase,
  Github,
  Linkedin,
  Clock,
  Layers,
  HelpCircle,
  Info,
} from "lucide-react"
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
    <div className="min-h-screen w-full bg-zinc-50 dark:bg-zinc-950 flex items-center justify-center p-4 md:p-6">
      <div className="w-full max-w-4xl space-y-6">
        <Link
          href="/signup"
          className="inline-flex items-center gap-2 text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100 transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Sign Up
        </Link>

        <Card className="bg-white dark:bg-zinc-950 border-zinc-200 dark:border-zinc-800 shadow-2xl overflow-hidden">
          <CardHeader className="space-y-1">
            <CardTitle className="text-2xl md:text-3xl text-zinc-950 dark:text-white">
              Become a Mentor
            </CardTitle>
            <CardDescription className="text-zinc-500">
              Fill out this comprehensive form to apply as a mentor. Your
              application will be reviewed by our admin team.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-8">
              {/* Personal Information */}
              <div className="space-y-4">
                <h3 className="text-lg font-semibold border-b border-zinc-200 dark:border-zinc-800 pb-2 text-zinc-950 dark:text-white flex items-center gap-2">
                  <User className="h-5 w-5 text-zinc-500" />
                  Personal Information
                </h3>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label
                      htmlFor="email"
                      className="text-zinc-950 dark:text-white"
                    >
                      Email Address *
                    </Label>
                    <div className="relative">
                      <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-500 pointer-events-none" />
                      <Input
                        id="email"
                        type="email"
                        value={formData.email}
                        onChange={(e) =>
                          setFormData({ ...formData, email: e.target.value })
                        }
                        required
                        placeholder="your.email@example.com"
                        className="pl-10 bg-zinc-50 dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800 text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-500 focus-visible:border-white focus-visible:ring-4 focus-visible:ring-white/10 transition-all outline-none"
                      />
                    </div>
                  </div>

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
                        placeholder="John Doe"
                        className="pl-10 bg-zinc-50 dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800 text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-500 focus-visible:border-white focus-visible:ring-4 focus-visible:ring-white/10 transition-all outline-none"
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Education Details */}
              <div className="space-y-4">
                <h3 className="text-lg font-semibold border-b border-zinc-200 dark:border-zinc-800 pb-2 text-zinc-950 dark:text-white flex items-center gap-2">
                  <GraduationCap className="h-5 w-5 text-zinc-500" />
                  Education Details
                </h3>

                <div className="space-y-2">
                  <Label
                    htmlFor="collegeName"
                    className="text-zinc-950 dark:text-white"
                  >
                    College/University Name
                  </Label>
                  <div className="relative">
                    <Building2 className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-500 pointer-events-none" />
                    <Input
                      id="collegeName"
                      value={formData.collegeName}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          collegeName: e.target.value,
                        })
                      }
                      placeholder="MIT, Stanford University, etc."
                      className="pl-10 bg-zinc-50 dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800 text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-500 focus-visible:border-white focus-visible:ring-4 focus-visible:ring-white/10 transition-all outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="space-y-2">
                    <Label
                      htmlFor="degree"
                      className="text-zinc-950 dark:text-white"
                    >
                      Degree
                    </Label>
                    <div className="relative">
                      <GraduationCap className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-500 pointer-events-none" />
                      <Input
                        id="degree"
                        value={formData.degree}
                        onChange={(e) =>
                          setFormData({ ...formData, degree: e.target.value })
                        }
                        placeholder="B.Tech, M.S."
                        className="pl-10 bg-zinc-50 dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800 text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-500 focus-visible:border-white focus-visible:ring-4 focus-visible:ring-white/10 transition-all outline-none"
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label
                      htmlFor="year"
                      className="text-zinc-950 dark:text-white"
                    >
                      Year
                    </Label>
                    <div className="relative">
                      <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-500 pointer-events-none" />
                      <Input
                        id="year"
                        value={formData.year}
                        onChange={(e) =>
                          setFormData({ ...formData, year: e.target.value })
                        }
                        placeholder="2024"
                        className="pl-10 bg-zinc-50 dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800 text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-500 focus-visible:border-white focus-visible:ring-4 focus-visible:ring-white/10 transition-all outline-none"
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label
                      htmlFor="major"
                      className="text-zinc-950 dark:text-white"
                    >
                      Major
                    </Label>
                    <div className="relative">
                      <BookOpen className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-500 pointer-events-none" />
                      <Input
                        id="major"
                        value={formData.major}
                        onChange={(e) =>
                          setFormData({ ...formData, major: e.target.value })
                        }
                        placeholder="Computer Science"
                        className="pl-10 bg-zinc-50 dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800 text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-500 focus-visible:border-white focus-visible:ring-4 focus-visible:ring-white/10 transition-all outline-none"
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Experience & Links */}
              <div className="space-y-4">
                <h3 className="text-lg font-semibold border-b border-zinc-200 dark:border-zinc-800 pb-2 text-zinc-950 dark:text-white flex items-center gap-2">
                  <Briefcase className="h-5 w-5 text-zinc-500" />
                  Experience & Links
                </h3>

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
                    rows={4}
                    placeholder="Describe your professional experience, projects, and achievements..."
                    className="bg-zinc-50 dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800 text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-500 focus-visible:border-white focus-visible:ring-4 focus-visible:ring-white/10 transition-all outline-none"
                  />
                </div>

                <div className="space-y-2">
                  <Label
                    htmlFor="openSourceContributions"
                    className="text-zinc-950 dark:text-white"
                  >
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
                    className="bg-zinc-50 dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800 text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-500 focus-visible:border-white focus-visible:ring-4 focus-visible:ring-white/10 transition-all outline-none"
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label
                      htmlFor="githubUrl"
                      className="text-zinc-950 dark:text-white"
                    >
                      GitHub Profile URL
                    </Label>
                    <div className="relative">
                      <Github className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-500 pointer-events-none" />
                      <Input
                        id="githubUrl"
                        type="url"
                        value={formData.githubUrl}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            githubUrl: e.target.value,
                          })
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
                      LinkedIn Profile URL
                    </Label>
                    <div className="relative">
                      <Linkedin className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-500 pointer-events-none" />
                      <Input
                        id="linkedinUrl"
                        type="url"
                        value={formData.linkedinUrl}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            linkedinUrl: e.target.value,
                          })
                        }
                        placeholder="https://linkedin.com/in/username"
                        className="pl-10 bg-zinc-50 dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800 text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-500 focus-visible:border-white focus-visible:ring-4 focus-visible:ring-white/10 transition-all outline-none"
                      />
                    </div>
                  </div>
                </div>

                <div className="space-y-2">
                  <Label
                    htmlFor="resume"
                    className="text-zinc-950 dark:text-white"
                  >
                    Resume (PDF, DOC, DOCX - Max 5MB)
                  </Label>
                  <div className="mt-2">
                    <label className="flex flex-col items-center justify-center w-full h-32 border-2 border-dashed border-zinc-200 dark:border-zinc-800 rounded-lg cursor-pointer hover:bg-zinc-50 dark:hover:bg-zinc-900 transition-colors group">
                      <div className="flex flex-col items-center justify-center pt-5 pb-6">
                        <Upload className="w-8 h-8 mb-2 text-zinc-400 group-hover:text-zinc-600 dark:group-hover:text-zinc-300 transition-colors" />
                        <p className="mb-2 text-sm text-zinc-500 group-hover:text-zinc-600 dark:group-hover:text-zinc-300 transition-colors">
                          <span className="font-semibold">Click to upload</span>{" "}
                          or drag and drop
                        </p>
                        <p className="text-xs text-zinc-500">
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
                <h3 className="text-lg font-semibold border-b border-zinc-200 dark:border-zinc-800 pb-2 text-zinc-950 dark:text-white flex items-center gap-2">
                  <Info className="h-5 w-5 text-zinc-500" />
                  Additional Information
                </h3>

                <div className="space-y-2">
                  <Label
                    htmlFor="bio"
                    className="text-zinc-950 dark:text-white"
                  >
                    Bio
                  </Label>
                  <Textarea
                    id="bio"
                    value={formData.bio}
                    onChange={(e) =>
                      setFormData({ ...formData, bio: e.target.value })
                    }
                    rows={3}
                    placeholder="A brief introduction about yourself..."
                    className="bg-zinc-50 dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800 text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-500 focus-visible:border-white focus-visible:ring-4 focus-visible:ring-white/10 transition-all outline-none"
                  />
                </div>

                <div className="space-y-2">
                  <Label
                    htmlFor="expertise"
                    className="text-zinc-950 dark:text-white"
                  >
                    Areas of Expertise (comma-separated)
                  </Label>
                  <div className="relative">
                    <Layers className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-500 pointer-events-none" />
                    <Input
                      id="expertise"
                      value={formData.expertise}
                      onChange={(e) =>
                        setFormData({ ...formData, expertise: e.target.value })
                      }
                      placeholder="React, Node.js, Python, Machine Learning, etc."
                      className="pl-10 bg-zinc-50 dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800 text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-500 focus-visible:border-white focus-visible:ring-4 focus-visible:ring-white/10 transition-all outline-none"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label
                    htmlFor="whyMentor"
                    className="text-zinc-950 dark:text-white"
                  >
                    Why do you want to mentor?
                  </Label>
                  <Textarea
                    id="whyMentor"
                    value={formData.whyMentor}
                    onChange={(e) =>
                      setFormData({ ...formData, whyMentor: e.target.value })
                    }
                    rows={3}
                    placeholder="Share your motivation for becoming a mentor..."
                    className="bg-zinc-50 dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800 text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-500 focus-visible:border-white focus-visible:ring-4 focus-visible:ring-white/10 transition-all outline-none"
                  />
                </div>

                <div className="space-y-2">
                  <Label
                    htmlFor="weeklyAvailability"
                    className="text-zinc-950 dark:text-white"
                  >
                    Weekly Availability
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
                      className="pl-10 bg-zinc-50 dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800 text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-500 focus-visible:border-white focus-visible:ring-4 focus-visible:ring-white/10 transition-all outline-none"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label
                    htmlFor="additionalInfo"
                    className="text-zinc-950 dark:text-white"
                  >
                    Additional Information
                  </Label>
                  <Textarea
                    id="additionalInfo"
                    value={formData.additionalInfo}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        additionalInfo: e.target.value,
                      })
                    }
                    rows={3}
                    placeholder="Any other information that would help us evaluate your application..."
                    className="bg-zinc-50 dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800 text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-500 focus-visible:border-white focus-visible:ring-4 focus-visible:ring-white/10 transition-all outline-none"
                  />
                </div>
              </div>

              <div className="flex gap-4 pt-4">
                <Button
                  type="submit"
                  disabled={submitting}
                  className="flex-1 bg-white hover:bg-zinc-100 text-zinc-900 border border-zinc-200 dark:border-zinc-800 shadow-lg shadow-zinc-500/20 transition-all hover:scale-[1.02]"
                >
                  {submitting ? "Submitting..." : "Submit Application"}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => router.back()}
                  disabled={submitting}
                  className="bg-transparent hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100 border-zinc-200 dark:border-zinc-800"
                >
                  Cancel
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
