"use client"

import { useState, useEffect } from "react"
import { useAuth } from "@/contexts/AuthContext"
import { getToken } from "@/lib/supabaseAuth"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import { toast } from "sonner"
import {
  Bug,
  Upload,
  AlertTriangle,
  CheckCircle,
  X,
  FileText,
  Monitor,
} from "lucide-react"

interface BugReportForm {
  title: string
  description: string
  stepsToReproduce: string
  expectedBehavior: string
  actualBehavior: string
  browserInfo: string
  osInfo: string
  priority: "low" | "medium" | "high" | "critical"
  category: "ui" | "functionality" | "performance" | "security" | "other"
}

const getVersion = (userAgent: string, browser: string): string => {
  const regex = new RegExp(`${browser}\/([0-9.]+)`)
  const match = userAgent.match(regex)
  return match ? match[1] : ""
}

const getBrowserInfo = (userAgent: string): string => {
  if (userAgent.includes("Chrome"))
    return `Chrome ${getVersion(userAgent, "Chrome")}`
  if (userAgent.includes("Firefox"))
    return `Firefox ${getVersion(userAgent, "Firefox")}`
  if (userAgent.includes("Safari"))
    return `Safari ${getVersion(userAgent, "Version")}`
  if (userAgent.includes("Edge")) return `Edge ${getVersion(userAgent, "Edg")}`
  return "Unknown Browser"
}

const getOSInfo = (userAgent: string): string => {
  if (userAgent.includes("Windows")) return "Windows"
  if (userAgent.includes("Mac OS")) return "macOS"
  if (userAgent.includes("Linux")) return "Linux"
  if (userAgent.includes("Android")) return "Android"
  if (userAgent.includes("iOS")) return "iOS"
  return "Unknown OS"
}

export default function ReportBugPage() {
  const { user, token } = useAuth()
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [attachments, setAttachments] = useState<File[]>([])
  const [formData, setFormData] = useState<BugReportForm>({
    title: "",
    description: "",
    stepsToReproduce: "",
    expectedBehavior: "",
    actualBehavior: "",
    browserInfo: "",
    osInfo: "",
    priority: "medium",
    category: "functionality",
  })

  // Auto-detect browser and OS info on component mount
  useEffect(() => {
    const userAgent = navigator.userAgent
    const browserInfo = getBrowserInfo(userAgent)
    const osInfo = getOSInfo(userAgent)

    setFormData((prev) => ({
      ...prev,
      browserInfo,
      osInfo,
    }))
  }, [])

  const handleInputChange = (field: keyof BugReportForm, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }))
  }

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || [])
    const validFiles = files.filter((file) => {
      const isValidType =
        file.type.startsWith("image/") || file.type === "text/plain"
      const isValidSize = file.size <= 10 * 1024 * 1024 // 10MB
      return isValidType && isValidSize
    })

    if (validFiles.length !== files.length) {
      toast.error(
        "Some files were rejected. Only images and text files under 10MB are allowed."
      )
    }

    setAttachments((prev) => [...prev, ...validFiles].slice(0, 5)) // Max 5 files
  }

  const removeAttachment = (index: number) => {
    setAttachments((prev) => prev.filter((_, i) => i !== index))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!formData.title.trim() || !formData.description.trim()) {
      toast.error("Title and description are required")
      return
    }

    const submissionToken = token || getToken()

    if (!submissionToken) {
      toast.error("Please log in to submit a bug report")
      return
    }

    setIsSubmitting(true)

    try {
      const submitData = new FormData()

      // Add form fields
      Object.entries(formData).forEach(([key, value]) => {
        submitData.append(key, value)
      })

      // Add attachments
      attachments.forEach((file) => {
        submitData.append("attachments", file)
      })

      const API_BASE_URL =
        process.env.NEXT_PUBLIC_API_BASE_URL ||
        process.env.NEXT_PUBLIC_API_URL ||
        "https://os-atlas-backend-689708011722.us-central1.run.app"

      const response = await fetch(`${API_BASE_URL}/api/bug-reports`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${submissionToken}`,
        },
        body: submitData,
        credentials: "include",
      })

      const result = await response.json()

      if (result.success) {
        toast.success(
          "Bug report submitted successfully! Our team will review it soon."
        )

        // Reset form
        setFormData({
          title: "",
          description: "",
          stepsToReproduce: "",
          expectedBehavior: "",
          actualBehavior: "",
          browserInfo: getBrowserInfo(navigator.userAgent),
          osInfo: getOSInfo(navigator.userAgent),
          priority: "medium",
          category: "functionality",
        })
        setAttachments([])
      } else {
        toast.error(result.message || "Failed to submit bug report")
      }
    } catch (error) {
      console.error("Error submitting bug report:", error)
      toast.error("Failed to submit bug report. Please try again.")
    } finally {
      setIsSubmitting(false)
    }
  }

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case "low":
        return "bg-green-100 text-green-800"
      case "medium":
        return "bg-yellow-100 text-yellow-800"
      case "high":
        return "bg-orange-100 text-orange-800"
      case "critical":
        return "bg-red-100 text-red-800"
      default:
        return "bg-gray-100 text-gray-800"
    }
  }

  const getCategoryIcon = (category: string) => {
    switch (category) {
      case "ui":
        return <Monitor className="h-4 w-4" />
      case "functionality":
        return <Bug className="h-4 w-4" />
      case "performance":
        return <AlertTriangle className="h-4 w-4" />
      case "security":
        return <AlertTriangle className="h-4 w-4" />
      default:
        return <FileText className="h-4 w-4" />
    }
  }

  if (!user) {
    return (
      <div className="flex flex-1 flex-col gap-4 p-4 pt-0">
        <Card className="backdrop-blur-xl bg-white/5 border-white/10">
          <CardContent className="pt-6">
            <p className="text-center text-white/60">
              Please log in to report a bug.
            </p>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="flex flex-1 flex-col gap-6 p-6 pt-4">
      <div className="flex items-center gap-3">
        <Bug className="h-6 w-6 text-red-500" />
        <h1 className="text-2xl font-bold text-white">Report a Bug</h1>
      </div>

      <div className="grid gap-8 lg:grid-cols-3">
        {/* Main Form */}
        <div className="lg:col-span-2">
          <Card className="backdrop-blur-xl bg-white/5 border-white/10">
            <CardHeader>
              <CardTitle className="text-white">Bug Report Details</CardTitle>
              <CardDescription className="text-white/60">
                Help us improve OS Atlas by reporting bugs you encounter. Your
                report will be reviewed by our team.
              </CardDescription>
            </CardHeader>
            <CardContent className="p-8">
              <form onSubmit={handleSubmit} className="space-y-8">
                {/* Title */}
                <div className="space-y-3">
                  <Label htmlFor="title" className="text-white">
                    Bug Title *
                  </Label>
                  <Input
                    id="title"
                    placeholder="Brief description of the bug"
                    value={formData.title}
                    onChange={(e) => handleInputChange("title", e.target.value)}
                    maxLength={200}
                    required
                  />
                  <p className="text-sm text-white/40">
                    {formData.title.length}/200 characters
                  </p>
                </div>

                {/* Category and Priority */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-3">
                    <Label htmlFor="category" className="text-white">
                      Category *
                    </Label>
                    <Select
                      value={formData.category}
                      onValueChange={(value) =>
                        handleInputChange("category", value)
                      }
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="ui">UI/Design</SelectItem>
                        <SelectItem value="functionality">
                          Functionality
                        </SelectItem>
                        <SelectItem value="performance">Performance</SelectItem>
                        <SelectItem value="security">Security</SelectItem>
                        <SelectItem value="other">Other</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-3">
                    <Label htmlFor="priority" className="text-white">
                      Priority
                    </Label>
                    <Select
                      value={formData.priority}
                      onValueChange={(value) =>
                        handleInputChange("priority", value)
                      }
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="low">Low</SelectItem>
                        <SelectItem value="medium">Medium</SelectItem>
                        <SelectItem value="high">High</SelectItem>
                        <SelectItem value="critical">Critical</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                {/* Description */}
                <div className="space-y-2">
                  <Label htmlFor="description" className="text-white">
                    Description *
                  </Label>
                  <Textarea
                    id="description"
                    placeholder="Detailed description of the bug"
                    value={formData.description}
                    onChange={(e) =>
                      handleInputChange("description", e.target.value)
                    }
                    maxLength={2000}
                    rows={4}
                    required
                  />
                  <p className="text-sm text-white/40">
                    {formData.description.length}/2000 characters
                  </p>
                </div>

                {/* Steps to Reproduce */}
                <div className="space-y-2">
                  <Label htmlFor="stepsToReproduce" className="text-white">
                    Steps to Reproduce
                  </Label>
                  <Textarea
                    id="stepsToReproduce"
                    placeholder="1. Go to...&#10;2. Click on...&#10;3. See error"
                    value={formData.stepsToReproduce}
                    onChange={(e) =>
                      handleInputChange("stepsToReproduce", e.target.value)
                    }
                    maxLength={1000}
                    rows={3}
                  />
                  <p className="text-sm text-white/40">
                    {formData.stepsToReproduce.length}/1000 characters
                  </p>
                </div>

                {/* Expected vs Actual Behavior */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-3">
                    <Label htmlFor="expectedBehavior" className="text-white">
                      Expected Behavior
                    </Label>
                    <Textarea
                      id="expectedBehavior"
                      placeholder="What should happen?"
                      value={formData.expectedBehavior}
                      onChange={(e) =>
                        handleInputChange("expectedBehavior", e.target.value)
                      }
                      maxLength={500}
                      rows={3}
                    />
                    <p className="text-sm text-white/40">
                      {formData.expectedBehavior.length}/500 characters
                    </p>
                  </div>

                  <div className="space-y-3">
                    <Label htmlFor="actualBehavior" className="text-white">
                      Actual Behavior
                    </Label>
                    <Textarea
                      id="actualBehavior"
                      placeholder="What actually happens?"
                      value={formData.actualBehavior}
                      onChange={(e) =>
                        handleInputChange("actualBehavior", e.target.value)
                      }
                      maxLength={500}
                      rows={3}
                    />
                    <p className="text-sm text-white/40">
                      {formData.actualBehavior.length}/500 characters
                    </p>
                  </div>
                </div>

                {/* System Information */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-3">
                    <Label htmlFor="browserInfo" className="text-white">
                      Browser Information
                    </Label>
                    <Input
                      id="browserInfo"
                      value={formData.browserInfo}
                      onChange={(e) =>
                        handleInputChange("browserInfo", e.target.value)
                      }
                      maxLength={200}
                    />
                  </div>

                  <div className="space-y-3">
                    <Label htmlFor="osInfo" className="text-white">
                      Operating System
                    </Label>
                    <Input
                      id="osInfo"
                      value={formData.osInfo}
                      onChange={(e) =>
                        handleInputChange("osInfo", e.target.value)
                      }
                      maxLength={200}
                    />
                  </div>
                </div>

                {/* File Attachments */}
                <div className="space-y-2">
                  <Label htmlFor="attachments" className="text-white">
                    Attachments (Optional)
                  </Label>
                  <div className="border-2 border-dashed border-white/20 rounded-lg p-6">
                    <div className="text-center">
                      <Upload className="mx-auto h-12 w-12 text-white/30" />
                      <div className="mt-4">
                        <Label htmlFor="file-upload" className="cursor-pointer">
                          <span className="mt-2 block text-sm font-medium text-white/70">
                            Drop files here or click to upload
                          </span>
                          <span className="mt-1 block text-xs text-white/50">
                            Images and text files up to 10MB (max 5 files)
                          </span>
                        </Label>
                        <Input
                          id="file-upload"
                          type="file"
                          multiple
                          accept="image/*,.txt,.log"
                          onChange={handleFileChange}
                          className="sr-only"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Show selected files */}
                  {attachments.length > 0 && (
                    <div className="space-y-3">
                      <p className="text-sm font-medium text-white">
                        Selected Files:
                      </p>
                      <div className="space-y-1">
                        {attachments.map((file, index) => (
                          <div
                            key={index}
                            className="flex items-center justify-between p-2 bg-white/10 rounded"
                          >
                            <span className="text-sm truncate text-white/80">
                              {file.name}
                            </span>
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              onClick={() => removeAttachment(index)}
                            >
                              <X className="h-4 w-4" />
                            </Button>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                <Separator />

                <Button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full"
                >
                  {isSubmitting ? "Submitting..." : "Submit Bug Report"}
                </Button>
              </form>
            </CardContent>
          </Card>
        </div>

        {/* Sidebar */}
        <div className="space-y-8">
          {/* Current Selection Preview */}
          <Card className="backdrop-blur-xl bg-white/5 border-white/10">
            <CardHeader>
              <CardTitle className="text-lg text-white">
                Report Preview
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center gap-2">
                {getCategoryIcon(formData.category)}
                <Badge variant="outline">{formData.category}</Badge>
              </div>

              <div>
                <Badge className={getPriorityColor(formData.priority)}>
                  {formData.priority} priority
                </Badge>
              </div>

              {formData.title && (
                <div>
                  <p className="text-sm font-medium text-white">Title:</p>
                  <p className="text-sm text-white/60">{formData.title}</p>
                </div>
              )}

              <div className="text-xs text-white/40">
                <p>Browser: {formData.browserInfo || "Not detected"}</p>
                <p>OS: {formData.osInfo || "Not detected"}</p>
              </div>
            </CardContent>
          </Card>

          {/* Guidelines */}
          <Card className="backdrop-blur-xl bg-white/5 border-white/10">
            <CardHeader>
              <CardTitle className="text-lg text-white">
                Reporting Guidelines
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              <div className="flex items-start gap-2">
                <CheckCircle className="h-4 w-4 text-green-500 mt-0.5 flex-shrink-0" />
                <p className="text-white/70">
                  Be specific and detailed in your description
                </p>
              </div>
              <div className="flex items-start gap-2">
                <CheckCircle className="h-4 w-4 text-green-500 mt-0.5 flex-shrink-0" />
                <p className="text-white/70">
                  Include steps to reproduce the issue
                </p>
              </div>
              <div className="flex items-start gap-2">
                <CheckCircle className="h-4 w-4 text-green-500 mt-0.5 flex-shrink-0" />
                <p className="text-white/70">Attach screenshots if helpful</p>
              </div>
              <div className="flex items-start gap-2">
                <CheckCircle className="h-4 w-4 text-green-500 mt-0.5 flex-shrink-0" />
                <p className="text-white/70">
                  Check if the issue persists in different browsers
                </p>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
