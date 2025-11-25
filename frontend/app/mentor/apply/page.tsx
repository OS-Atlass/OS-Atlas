"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { toast } from "sonner"

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:4000"

export default function MentorApplyPage() {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [formData, setFormData] = useState({
    email: "",
    fullName: "",
    type: "" as "STUDENT" | "PROFESSIONAL" | "",
    details: {
      college: "",
      year: "",
      company: "",
      role: "",
    },
    techStack: [] as string[],
    resumeUrl: "",
    proofOfWorkUrl: "",
    githubUrl: "",
    linkedinUrl: "",
  })
  const [techStackInput, setTechStackInput] = useState("")

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)

    try {
      // Validate required fields
      if (!formData.email || !formData.fullName || !formData.type) {
        toast.error("Please fill in all required fields")
        return
      }

      if (formData.type === "STUDENT" && (!formData.details.college || !formData.details.year)) {
        toast.error("Please provide college and year for students")
        return
      }

      if (
        formData.type === "PROFESSIONAL" &&
        (!formData.details.company || !formData.details.role)
      ) {
        toast.error("Please provide company and role for professionals")
        return
      }

      const response = await fetch(`${API_BASE_URL}/api/mentor/apply`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email: formData.email,
          fullName: formData.fullName,
          type: formData.type,
          details: formData.details,
          techStack: formData.techStack,
          resumeUrl: formData.resumeUrl,
          proofOfWorkUrl: formData.proofOfWorkUrl,
          githubUrl: formData.githubUrl,
          linkedinUrl: formData.linkedinUrl,
        }),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || "Failed to submit application")
      }

      toast.success("Application submitted successfully! We'll review it and get back to you.")
      router.push("/")
    } catch (error: any) {
      console.error("Error submitting application:", error)
      toast.error(error.message || "Failed to submit application. Please try again.")
    } finally {
      setLoading(false)
    }
  }

  const addTechStack = () => {
    if (techStackInput.trim() && !formData.techStack.includes(techStackInput.trim())) {
      setFormData({
        ...formData,
        techStack: [...formData.techStack, techStackInput.trim()],
      })
      setTechStackInput("")
    }
  }

  const removeTechStack = (tech: string) => {
    setFormData({
      ...formData,
      techStack: formData.techStack.filter((t) => t !== tech),
    })
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background to-muted/20 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-3xl mx-auto">
        <Card>
          <CardHeader>
            <CardTitle className="text-3xl font-bold">Become a Mentor</CardTitle>
            <CardDescription>
              Apply to become a mentor on OS Atlas and help students grow in open source
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-6">
              {/* Basic Information */}
              <div className="space-y-4">
                <h3 className="text-lg font-semibold">Basic Information</h3>
                <div className="space-y-2">
                  <Label htmlFor="email">
                    Email <span className="text-destructive">*</span>
                  </Label>
                  <Input
                    id="email"
                    type="email"
                    required
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    placeholder="your.email@example.com"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="fullName">
                    Full Name <span className="text-destructive">*</span>
                  </Label>
                  <Input
                    id="fullName"
                    type="text"
                    required
                    value={formData.fullName}
                    onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                    placeholder="John Doe"
                  />
                </div>
              </div>

              {/* Type Selection */}
              <div className="space-y-4">
                <h3 className="text-lg font-semibold">
                  Are you a Student or Professional? <span className="text-destructive">*</span>
                </h3>
                <div className="flex gap-4">
                  <Button
                    type="button"
                    variant={formData.type === "STUDENT" ? "default" : "outline"}
                    onClick={() => setFormData({ ...formData, type: "STUDENT" })}
                  >
                    Student
                  </Button>
                  <Button
                    type="button"
                    variant={formData.type === "PROFESSIONAL" ? "default" : "outline"}
                    onClick={() => setFormData({ ...formData, type: "PROFESSIONAL" })}
                  >
                    Professional
                  </Button>
                </div>

                {/* Student Fields */}
                {formData.type === "STUDENT" && (
                  <div className="space-y-4 p-4 border rounded-lg bg-muted/50">
                    <div className="space-y-2">
                      <Label htmlFor="college">
                        College Name <span className="text-destructive">*</span>
                      </Label>
                      <Input
                        id="college"
                        type="text"
                        required
                        value={formData.details.college}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            details: { ...formData.details, college: e.target.value },
                          })
                        }
                        placeholder="Your College/University"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="year">
                        Graduation Year <span className="text-destructive">*</span>
                      </Label>
                      <Input
                        id="year"
                        type="text"
                        required
                        value={formData.details.year}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            details: { ...formData.details, year: e.target.value },
                          })
                        }
                        placeholder="2025, 2026, etc."
                      />
                    </div>
                  </div>
                )}

                {/* Professional Fields */}
                {formData.type === "PROFESSIONAL" && (
                  <div className="space-y-4 p-4 border rounded-lg bg-muted/50">
                    <div className="space-y-2">
                      <Label htmlFor="company">
                        Company Name <span className="text-destructive">*</span>
                      </Label>
                      <Input
                        id="company"
                        type="text"
                        required
                        value={formData.details.company}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            details: { ...formData.details, company: e.target.value },
                          })
                        }
                        placeholder="Your Company"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="role">
                        Job Title/Role <span className="text-destructive">*</span>
                      </Label>
                      <Input
                        id="role"
                        type="text"
                        required
                        value={formData.details.role}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            details: { ...formData.details, role: e.target.value },
                          })
                        }
                        placeholder="Software Engineer, Product Manager, etc."
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* Tech Stack */}
              <div className="space-y-4">
                <h3 className="text-lg font-semibold">Tech Stack</h3>
                <div className="flex gap-2">
                  <Input
                    type="text"
                    value={techStackInput}
                    onChange={(e) => setTechStackInput(e.target.value)}
                    onKeyPress={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault()
                        addTechStack()
                      }
                    }}
                    placeholder="Add a technology (e.g., React, Python)"
                  />
                  <Button type="button" onClick={addTechStack} variant="outline">
                    Add
                  </Button>
                </div>
                {formData.techStack.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {formData.techStack.map((tech) => (
                      <span
                        key={tech}
                        className="inline-flex items-center gap-1 px-3 py-1 bg-primary/10 text-primary rounded-full text-sm"
                      >
                        {tech}
                        <button
                          type="button"
                          onClick={() => removeTechStack(tech)}
                          className="ml-1 hover:text-destructive"
                        >
                          ×
                        </button>
                      </span>
                    ))}
                  </div>
                )}
              </div>

              {/* Links */}
              <div className="space-y-4">
                <h3 className="text-lg font-semibold">Links & Documents</h3>
                <div className="space-y-2">
                  <Label htmlFor="githubUrl">GitHub URL</Label>
                  <Input
                    id="githubUrl"
                    type="url"
                    value={formData.githubUrl}
                    onChange={(e) => setFormData({ ...formData, githubUrl: e.target.value })}
                    placeholder="https://github.com/yourusername"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="linkedinUrl">LinkedIn URL</Label>
                  <Input
                    id="linkedinUrl"
                    type="url"
                    value={formData.linkedinUrl}
                    onChange={(e) => setFormData({ ...formData, linkedinUrl: e.target.value })}
                    placeholder="https://linkedin.com/in/yourprofile"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="resumeUrl">Resume URL</Label>
                  <Input
                    id="resumeUrl"
                    type="url"
                    value={formData.resumeUrl}
                    onChange={(e) => setFormData({ ...formData, resumeUrl: e.target.value })}
                    placeholder="https://your-resume-link.com"
                  />
                  <p className="text-sm text-muted-foreground">
                    Upload your resume to a cloud service (Google Drive, Dropbox, etc.) and paste
                    the link here
                  </p>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="proofOfWorkUrl">Proof of Work URL</Label>
                  <Input
                    id="proofOfWorkUrl"
                    type="url"
                    value={formData.proofOfWorkUrl}
                    onChange={(e) =>
                      setFormData({ ...formData, proofOfWorkUrl: e.target.value })
                    }
                    placeholder="https://your-portfolio.com"
                  />
                  <p className="text-sm text-muted-foreground">
                    Link to your portfolio, projects, or any proof of your expertise
                  </p>
                </div>
              </div>

              <div className="flex gap-4 pt-4">
                <Button type="submit" disabled={loading} className="flex-1">
                  {loading ? "Submitting..." : "Submit Application"}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => router.back()}
                  disabled={loading}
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

