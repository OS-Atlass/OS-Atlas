"use client"

import { useAuth } from "@/contexts/AuthContext"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import {
  User,
  Mail,
  Calendar,
  Award,
  Edit,
  Save,
  X,
  GraduationCap,
  Briefcase,
  Code,
  Link as LinkIcon,
  FileText,
  MessageSquare,
  ExternalLink,
  Upload,
} from "lucide-react"
import {
  getMentorApplicationStatus,
  updateMentorApplication,
  type MentorApplication,
} from "@/lib/api"
import { getToken } from "@/lib/auth"
import { useEffect, useState } from "react"
import { toast } from "sonner"
import Link from "next/link"

export default function MentorAccountPage() {
  const { user } = useAuth()
  const [application, setApplication] = useState<MentorApplication | null>(null)
  const [loading, setLoading] = useState(true)
  const [isEditing, setIsEditing] = useState(false)
  const [saving, setSaving] = useState(false)
  const [resumeFile, setResumeFile] = useState<File | null>(null)

  // Form state
  const [formData, setFormData] = useState({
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

  useEffect(() => {
    const fetchApplication = async () => {
      const token = getToken()
      if (!token) return

      try {
        const response = await getMentorApplicationStatus(token)
        if (response.application) {
          setApplication(response.application)
          // Populate form data
          setFormData({
            fullName: response.application.fullName || "",
            collegeName: response.application.collegeName || "",
            degree: response.application.degree || "",
            year: response.application.year || "",
            major: response.application.major || "",
            experience: response.application.experience || "",
            openSourceContributions:
              response.application.openSourceContributions || "",
            githubUrl: response.application.githubUrl || "",
            linkedinUrl: response.application.linkedinUrl || "",
            bio: response.application.bio || "",
            expertise: response.application.expertise?.join(", ") || "",
            whyMentor: response.application.whyMentor || "",
            weeklyAvailability: response.application.weeklyAvailability || "",
            additionalInfo: response.application.additionalInfo || "",
          })
        }
      } catch {
        // Application doesn't exist, that's fine
      } finally {
        setLoading(false)
      }
    }

    fetchApplication()
  }, [])

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        toast.error("File size must be less than 5MB")
        return
      }
      const allowedTypes = [".pdf", ".doc", ".docx"]
      const ext = file.name.toLowerCase().substring(file.name.lastIndexOf("."))
      if (!allowedTypes.includes(ext)) {
        toast.error("Only PDF, DOC, and DOCX files are allowed")
        return
      }
      setResumeFile(file)
    }
  }

  const handleSave = async () => {
    const token = getToken()
    if (!token) {
      toast.error("Not authenticated")
      return
    }

    if (!application) {
      toast.error("No application found")
      return
    }

    setSaving(true)
    try {
      // Prepare update data - expertise is sent as string (comma-separated)
      const { expertise, ...restFormData } = formData
      const updateData = {
        ...restFormData,
        expertise: expertise || undefined, // Keep as string for API (backend converts it)
        resume: resumeFile || undefined,
      }

      if (resumeFile) {
        updateData.resume = resumeFile
      }

      const response = await updateMentorApplication(token, updateData)
      setApplication(response.application)
      setIsEditing(false)
      setResumeFile(null)
      toast.success("Application updated successfully")
    } catch (error: unknown) {
      const errorMessage =
        error instanceof Error ? error.message : "Failed to update application"
      toast.error(errorMessage)
    } finally {
      setSaving(false)
    }
  }

  const handleCancel = () => {
    if (application) {
      // Reset form data to original values
      setFormData({
        fullName: application.fullName || "",
        collegeName: application.collegeName || "",
        degree: application.degree || "",
        year: application.year || "",
        major: application.major || "",
        experience: application.experience || "",
        openSourceContributions: application.openSourceContributions || "",
        githubUrl: application.githubUrl || "",
        linkedinUrl: application.linkedinUrl || "",
        bio: application.bio || "",
        expertise: application.expertise?.join(", ") || "",
        whyMentor: application.whyMentor || "",
        weeklyAvailability: application.weeklyAvailability || "",
        additionalInfo: application.additionalInfo || "",
      })
    }
    setResumeFile(null)
    setIsEditing(false)
  }

  const getInitials = (name: string) => {
    if (!name || !name.trim()) {
      return ""
    }
    return name
      .trim()
      .split(" ")
      .filter(Boolean)
      .map((n) => n[0])
      .join("")
      .toUpperCase()
      .slice(0, 2)
  }

  if (loading) {
    return (
      <div className="container mx-auto p-6">
        <div className="text-center">Loading...</div>
      </div>
    )
  }

  return (
    <div className="container mx-auto p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold mb-2">Account</h1>
          <p className="text-muted-foreground">
            Manage your mentor account information
          </p>
        </div>
        {application && application.status === "APPROVED" && (
          <div className="flex gap-2">
            {isEditing ? (
              <>
                <Button onClick={handleSave} disabled={saving}>
                  <Save className="mr-2 h-4 w-4" />
                  {saving ? "Saving..." : "Save Changes"}
                </Button>
                <Button
                  variant="outline"
                  onClick={handleCancel}
                  disabled={saving}
                >
                  <X className="mr-2 h-4 w-4" />
                  Cancel
                </Button>
              </>
            ) : (
              <Button onClick={() => setIsEditing(true)}>
                <Edit className="mr-2 h-4 w-4" />
                Edit Details
              </Button>
            )}
          </div>
        )}
      </div>

      {/* Profile Card */}
      <Card>
        <CardHeader>
          <CardTitle>Profile Information</CardTitle>
          <CardDescription>
            Your account details and mentor status
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="flex items-center gap-4">
            <Avatar className="h-20 w-20">
              <AvatarImage
                src={user?.avatar || "/logo.png"}
                alt={user?.username || "User"}
              />
              <AvatarFallback className="text-lg">
                {user?.username ? getInitials(user.username) : "U"}
              </AvatarFallback>
            </Avatar>
            <div className="flex-1">
              <div className="flex items-center gap-3 mb-2">
                <h2 className="text-2xl font-bold">
                  {user?.username || "Guest"}
                </h2>
                {user?.isMentor && (
                  <Badge className="bg-green-500/20 text-green-300 border-green-500/30">
                    Active Mentor
                  </Badge>
                )}
              </div>
              <p className="text-muted-foreground">{user?.email}</p>
            </div>
          </div>

          <div className="grid md:grid-cols-2 gap-4 pt-4 border-t">
            <div className="flex items-center gap-3">
              <User className="h-5 w-5 text-muted-foreground" />
              <div>
                <div className="text-sm text-muted-foreground">Username</div>
                <div className="font-medium">{user?.username || "N/A"}</div>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <Mail className="h-5 w-5 text-muted-foreground" />
              <div>
                <div className="text-sm text-muted-foreground">Email</div>
                <div className="font-medium">{user?.email || "N/A"}</div>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <Award className="h-5 w-5 text-muted-foreground" />
              <div>
                <div className="text-sm text-muted-foreground">
                  Mentor Status
                </div>
                <div className="font-medium">
                  {user?.isMentor ? (
                    <span className="text-green-600">Active</span>
                  ) : (
                    <span className="text-gray-600">Inactive</span>
                  )}
                </div>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <Calendar className="h-5 w-5 text-muted-foreground" />
              <div>
                <div className="text-sm text-muted-foreground">
                  Member Since
                </div>
                <div className="font-medium">
                  {user?.createdAt
                    ? new Date(user.createdAt).toLocaleDateString()
                    : "N/A"}
                </div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Mentor Application Details */}
      {application ? (
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle>Mentor Application Details</CardTitle>
                <CardDescription>
                  {isEditing
                    ? "Edit your application details. All fields are optional."
                    : "All information from your mentor application"}
                </CardDescription>
              </div>
              <Badge
                className={
                  application.status === "APPROVED"
                    ? "bg-green-500/20 text-green-300 border-green-500/30"
                    : application.status === "PENDING"
                      ? "bg-yellow-500/20 text-yellow-300 border-yellow-500/30"
                      : "bg-red-500/20 text-red-300 border-red-500/30"
                }
              >
                {application.status}
              </Badge>
            </div>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Personal Information */}
            <div className="space-y-4">
              <h3 className="text-lg font-semibold border-b pb-2 flex items-center gap-2">
                <User className="h-5 w-5" />
                Personal Information
              </h3>
              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="email">Email</Label>
                  <Input
                    id="email"
                    type="email"
                    value={application.email || ""}
                    disabled
                    className="bg-muted"
                  />
                  <p className="text-xs text-muted-foreground mt-1">
                    Email cannot be changed
                  </p>
                </div>
                <div>
                  <Label htmlFor="fullName">Full Name {isEditing && "*"}</Label>
                  {isEditing ? (
                    <Input
                      id="fullName"
                      value={formData.fullName}
                      onChange={(e) =>
                        setFormData({ ...formData, fullName: e.target.value })
                      }
                      placeholder="John Doe"
                    />
                  ) : (
                    <div className="font-medium mt-2">
                      {application.fullName || (
                        <span className="text-muted-foreground">
                          Not provided
                        </span>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Education Details */}
            <div className="space-y-4">
              <h3 className="text-lg font-semibold border-b pb-2 flex items-center gap-2">
                <GraduationCap className="h-5 w-5" />
                Education Details
              </h3>
              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="collegeName">College/University</Label>
                  {isEditing ? (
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
                    />
                  ) : (
                    <div className="font-medium mt-2">
                      {application.collegeName || (
                        <span className="text-muted-foreground">
                          Not provided
                        </span>
                      )}
                    </div>
                  )}
                </div>
                <div>
                  <Label htmlFor="degree">Degree</Label>
                  {isEditing ? (
                    <Input
                      id="degree"
                      value={formData.degree}
                      onChange={(e) =>
                        setFormData({ ...formData, degree: e.target.value })
                      }
                      placeholder="B.Tech, M.S., Ph.D., etc."
                    />
                  ) : (
                    <div className="font-medium mt-2">
                      {application.degree || (
                        <span className="text-muted-foreground">
                          Not provided
                        </span>
                      )}
                    </div>
                  )}
                </div>
                <div>
                  <Label htmlFor="year">Year</Label>
                  {isEditing ? (
                    <Input
                      id="year"
                      value={formData.year}
                      onChange={(e) =>
                        setFormData({ ...formData, year: e.target.value })
                      }
                      placeholder="2024, 3rd Year, etc."
                    />
                  ) : (
                    <div className="font-medium mt-2">
                      {application.year || (
                        <span className="text-muted-foreground">
                          Not provided
                        </span>
                      )}
                    </div>
                  )}
                </div>
                <div>
                  <Label htmlFor="major">Major</Label>
                  {isEditing ? (
                    <Input
                      id="major"
                      value={formData.major}
                      onChange={(e) =>
                        setFormData({ ...formData, major: e.target.value })
                      }
                      placeholder="Computer Science, etc."
                    />
                  ) : (
                    <div className="font-medium mt-2">
                      {application.major || (
                        <span className="text-muted-foreground">
                          Not provided
                        </span>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Professional Information */}
            <div className="space-y-4">
              <h3 className="text-lg font-semibold border-b pb-2 flex items-center gap-2">
                <Briefcase className="h-5 w-5" />
                Professional Information
              </h3>
              <div>
                <Label htmlFor="experience">
                  Experience {isEditing && "*"}
                </Label>
                {isEditing ? (
                  <Textarea
                    id="experience"
                    value={formData.experience}
                    onChange={(e) =>
                      setFormData({ ...formData, experience: e.target.value })
                    }
                    rows={4}
                    placeholder="Describe your professional experience, projects, and achievements..."
                  />
                ) : (
                  <div className="text-sm whitespace-pre-wrap mt-2">
                    {application.experience || (
                      <span className="text-muted-foreground">
                        Not provided
                      </span>
                    )}
                  </div>
                )}
              </div>
              <div>
                <Label htmlFor="openSourceContributions">
                  Open Source Contributions
                </Label>
                {isEditing ? (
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
                ) : (
                  <div className="text-sm whitespace-pre-wrap mt-2">
                    {application.openSourceContributions || (
                      <span className="text-muted-foreground">
                        Not provided
                      </span>
                    )}
                  </div>
                )}
              </div>
              <div>
                <Label htmlFor="expertise">
                  Areas of Expertise (comma-separated)
                </Label>
                {isEditing ? (
                  <Input
                    id="expertise"
                    value={formData.expertise}
                    onChange={(e) =>
                      setFormData({ ...formData, expertise: e.target.value })
                    }
                    placeholder="React, Node.js, Python, Machine Learning, etc."
                  />
                ) : (
                  <div className="mt-2">
                    {application.expertise &&
                    application.expertise.length > 0 ? (
                      <div className="flex flex-wrap gap-2">
                        {application.expertise.map((skill, idx) => (
                          <Badge
                            key={idx}
                            variant="outline"
                            className="text-sm"
                          >
                            {skill}
                          </Badge>
                        ))}
                      </div>
                    ) : (
                      <span className="text-muted-foreground">
                        Not provided
                      </span>
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* Links */}
            <div className="space-y-4">
              <h3 className="text-lg font-semibold border-b pb-2 flex items-center gap-2">
                <LinkIcon className="h-5 w-5" />
                Links & Documents
              </h3>
              <div className="space-y-4">
                <div>
                  <Label htmlFor="githubUrl">GitHub Profile URL</Label>
                  {isEditing ? (
                    <Input
                      id="githubUrl"
                      type="url"
                      value={formData.githubUrl}
                      onChange={(e) =>
                        setFormData({ ...formData, githubUrl: e.target.value })
                      }
                      placeholder="https://github.com/username"
                    />
                  ) : (
                    <div className="mt-2">
                      {application.githubUrl ? (
                        <a
                          href={application.githubUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-primary hover:underline flex items-center gap-2"
                        >
                          <Code className="h-4 w-4" />
                          {application.githubUrl}
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      ) : (
                        <span className="text-muted-foreground">
                          Not provided
                        </span>
                      )}
                    </div>
                  )}
                </div>
                <div>
                  <Label htmlFor="linkedinUrl">LinkedIn Profile URL</Label>
                  {isEditing ? (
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
                    />
                  ) : (
                    <div className="mt-2">
                      {application.linkedinUrl ? (
                        <a
                          href={application.linkedinUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-primary hover:underline flex items-center gap-2"
                        >
                          <LinkIcon className="h-4 w-4" />
                          {application.linkedinUrl}
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      ) : (
                        <span className="text-muted-foreground">
                          Not provided
                        </span>
                      )}
                    </div>
                  )}
                </div>
                <div>
                  <Label htmlFor="resume">
                    Resume (PDF, DOC, DOCX - Max 5MB)
                  </Label>
                  {isEditing ? (
                    <div className="mt-2">
                      <label className="flex flex-col items-center justify-center w-full h-32 border-2 border-dashed border-gray-300 rounded-lg cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-800">
                        <div className="flex flex-col items-center justify-center pt-5 pb-6">
                          <Upload className="w-8 h-8 mb-2 text-gray-400" />
                          <p className="mb-2 text-sm text-gray-500">
                            <span className="font-semibold">
                              Click to upload
                            </span>{" "}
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
                      {application.resumePath && !resumeFile && (
                        <div className="mt-2 text-sm text-muted-foreground">
                          Current resume:{" "}
                          <a
                            href={`${process.env.NEXT_PUBLIC_API_BASE_URL || "https://os-atlas-backend-689708011722.us-central1.run.app"}${application.resumePath}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-primary hover:underline"
                          >
                            View current resume
                          </a>
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="mt-2">
                      {application.resumePath ? (
                        <a
                          href={`${process.env.NEXT_PUBLIC_API_BASE_URL || "https://os-atlas-backend-689708011722.us-central1.run.app"}${application.resumePath}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-primary hover:underline flex items-center gap-2"
                        >
                          <FileText className="h-4 w-4" />
                          View Resume
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      ) : (
                        <span className="text-muted-foreground">
                          Not provided
                        </span>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Mentor Information */}
            <div className="space-y-4">
              <h3 className="text-lg font-semibold border-b pb-2 flex items-center gap-2">
                <MessageSquare className="h-5 w-5" />
                Mentor Information
              </h3>
              <div>
                <Label htmlFor="bio">Bio</Label>
                {isEditing ? (
                  <Textarea
                    id="bio"
                    value={formData.bio}
                    onChange={(e) =>
                      setFormData({ ...formData, bio: e.target.value })
                    }
                    rows={3}
                    placeholder="A brief introduction about yourself..."
                  />
                ) : (
                  <div className="text-sm whitespace-pre-wrap mt-2">
                    {application.bio || (
                      <span className="text-muted-foreground">
                        Not provided
                      </span>
                    )}
                  </div>
                )}
              </div>
              <div>
                <Label htmlFor="whyMentor">Why do you want to mentor?</Label>
                {isEditing ? (
                  <Textarea
                    id="whyMentor"
                    value={formData.whyMentor}
                    onChange={(e) =>
                      setFormData({ ...formData, whyMentor: e.target.value })
                    }
                    rows={3}
                    placeholder="Share your motivation for becoming a mentor..."
                  />
                ) : (
                  <div className="text-sm whitespace-pre-wrap mt-2">
                    {application.whyMentor || (
                      <span className="text-muted-foreground">
                        Not provided
                      </span>
                    )}
                  </div>
                )}
              </div>
              <div>
                <Label htmlFor="weeklyAvailability">Weekly Availability</Label>
                {isEditing ? (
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
                ) : (
                  <div className="text-sm whitespace-pre-wrap mt-2">
                    {application.weeklyAvailability || (
                      <span className="text-muted-foreground">
                        Not provided
                      </span>
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* Additional Information */}
            <div className="space-y-4">
              <h3 className="text-lg font-semibold border-b pb-2">
                Additional Information
              </h3>
              <div>
                <Label htmlFor="additionalInfo">Additional Information</Label>
                {isEditing ? (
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
                  />
                ) : (
                  <div className="text-sm whitespace-pre-wrap mt-2">
                    {application.additionalInfo || (
                      <span className="text-muted-foreground">
                        Not provided
                      </span>
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* Application Metadata */}
            <div className="space-y-4 pt-4 border-t">
              <h3 className="text-lg font-semibold border-b pb-2">
                Application Status
              </h3>
              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <div className="text-sm text-muted-foreground mb-1">
                    Submitted On
                  </div>
                  <div className="text-sm font-medium">
                    {application.createdAt
                      ? new Date(application.createdAt).toLocaleString()
                      : "N/A"}
                  </div>
                </div>
                {application.reviewedAt && (
                  <div>
                    <div className="text-sm text-muted-foreground mb-1">
                      Reviewed On
                    </div>
                    <div className="text-sm font-medium">
                      {new Date(application.reviewedAt).toLocaleString()}
                    </div>
                  </div>
                )}
              </div>
              {application.reviewNotes && (
                <div>
                  <div className="text-sm text-muted-foreground mb-1">
                    Review Notes
                  </div>
                  <div className="p-3 bg-muted rounded-lg text-sm whitespace-pre-wrap">
                    {application.reviewNotes}
                  </div>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <FileText className="h-12 w-12 text-muted-foreground mb-4" />
            <h3 className="text-lg font-semibold mb-2">No Application Found</h3>
            <p className="text-muted-foreground text-center max-w-md">
              We couldn&apos;t find your mentor application. If you&apos;re a
              mentor, please contact support.
            </p>
          </CardContent>
        </Card>
      )}

      {/* Actions */}
      <Card>
        <CardHeader>
          <CardTitle>Account Actions</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <Link href="/mentor-portal/settings">
            <Button variant="outline" className="w-full justify-start">
              <Edit className="mr-2 h-4 w-4" />
              Edit Settings
            </Button>
          </Link>
        </CardContent>
      </Card>
    </div>
  )
}
