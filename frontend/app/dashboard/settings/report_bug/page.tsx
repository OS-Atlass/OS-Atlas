"use client"

import { useState, useEffect } from "react"
import { useAuth } from "@/contexts/AuthContext"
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

    if (!token) {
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
          Authorization: `Bearer ${token}`,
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
        return "bg-green-500/10 text-green-400 border-green-500/20"
      case "medium":
        return "bg-yellow-500/10 text-yellow-400 border-yellow-500/20"
      case "high":
        return "bg-orange-500/10 text-orange-400 border-orange-500/20"
      case "critical":
        return "bg-red-500/10 text-red-400 border-red-500/20"
      default:
        return "bg-zinc-800 text-zinc-300 border-zinc-700"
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
        <div className="bg-zinc-900/60 backdrop-blur-xl border border-zinc-800 rounded-2xl p-6">
          <div className="pt-6">
            <p className="text-center text-zinc-400">
              Please log in to report a bug.
            </p>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="flex flex-1 flex-col gap-6 p-6 pt-4">
      <div className="flex items-center gap-3">
        <Bug className="h-6 w-6 text-red-400" />
        <h1 className="text-2xl font-bold text-white">Report a Bug</h1>
      </div>

      <div className="grid gap-8 lg:grid-cols-3">
        {/* Main Form */}
        <div className="lg:col-span-2">
          <div className="bg-zinc-900/60 backdrop-blur-xl border border-zinc-800 rounded-2xl p-6">
            <div className="mb-6">
              <h2 className="text-xl font-bold text-white">Bug Report Details</h2>
              <p className="text-zinc-400 text-sm mt-1">
                Help us improve OS Atlas by reporting bugs you encounter. Your
                report will be reviewed by our team.
              </p>
            </div>
            <div className="p-2">
              <form onSubmit={handleSubmit} className="space-y-8">
                {/* Title */}
                <div className="space-y-3">
                  <Label htmlFor="title" className="text-zinc-300">
                    Bug Title *
                  </Label>
                  <Input
                    id="title"
                    placeholder="Brief description of the bug"
                    value={formData.title}
                    onChange={(e) => handleInputChange("title", e.target.value)}
                    maxLength={200}
                    required
                    className="bg-zinc-900/60 border-zinc-800 text-white placeholder:text-zinc-500 focus:border-purple-500/30"
                  />
                  <p className="text-sm text-zinc-500">
                    {formData.title.length}/200 characters
                  </p>
                </div>

                {/* Category and Priority */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-3">
                    <Label htmlFor="category" className="text-zinc-300">
                      Category *
                    </Label>
                    <Select
                      value={formData.category}
                      onValueChange={(value) =>
                        handleInputChange("category", value)
                      }
                    >
                      <SelectTrigger className="bg-zinc-900/60 border-zinc-800 text-white focus:border-purple-500/30">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent className="bg-zinc-900 border-zinc-800 text-white">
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
                    <Label htmlFor="priority" className="text-zinc-300">
                      Priority
                    </Label>
                    <Select
                      value={formData.priority}
                      onValueChange={(value) =>
                        handleInputChange("priority", value)
                      }
                    >
                      <SelectTrigger className="bg-zinc-900/60 border-zinc-800 text-white focus:border-purple-500/30">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent className="bg-zinc-900 border-zinc-800 text-white">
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
                  <Label htmlFor="description" className="text-zinc-300">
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
                    className="bg-zinc-900/60 border-zinc-800 text-white placeholder:text-zinc-500 focus:border-purple-500/30"
                  />
                  <p className="text-sm text-zinc-500">
                    {formData.description.length}/2000 characters
                  </p>
                </div>

                {/* Steps to Reproduce */}
                <div className="space-y-2">
                  <Label htmlFor="stepsToReproduce" className="text-zinc-300">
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
                    className="bg-zinc-900/60 border-zinc-800 text-white placeholder:text-zinc-500 focus:border-purple-500/30"
                  />
                  <p className="text-sm text-zinc-500">
                    {formData.stepsToReproduce.length}/1000 characters
                  </p>
                </div>

                {/* Expected vs Actual Behavior */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-3">
                    <Label htmlFor="expectedBehavior" className="text-zinc-300">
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
                      className="bg-zinc-900/60 border-zinc-800 text-white placeholder:text-zinc-500 focus:border-purple-500/30"
                    />
                    <p className="text-sm text-zinc-500">
                      {formData.expectedBehavior.length}/500 characters
                    </p>
                  </div>

                  <div className="space-y-3">
                    <Label htmlFor="actualBehavior" className="text-zinc-300">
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
                      className="bg-zinc-900/60 border-zinc-800 text-white placeholder:text-zinc-500 focus:border-purple-500/30"
                    />
                    <p className="text-sm text-zinc-500">
                      {formData.actualBehavior.length}/500 characters
                    </p>
                  </div>
                </div>

                {/* System Information */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-3">
                    <Label htmlFor="browserInfo" className="text-zinc-300">
                      Browser Information
                    </Label>
                    <Input
                      id="browserInfo"
                      value={formData.browserInfo}
                      onChange={(e) =>
                        handleInputChange("browserInfo", e.target.value)
                      }
                      maxLength={200}
                      className="bg-zinc-900/60 border-zinc-800 text-white placeholder:text-zinc-500 focus:border-purple-500/30"
                    />
                  </div>

                  <div className="space-y-3">
                    <Label htmlFor="osInfo" className="text-zinc-300">
                      Operating System
                    </Label>
                    <Input
                      id="osInfo"
                      value={formData.osInfo}
                      onChange={(e) =>
                        handleInputChange("osInfo", e.target.value)
                      }
                      maxLength={200}
                      className="bg-zinc-900/60 border-zinc-800 text-white placeholder:text-zinc-500 focus:border-purple-500/30"
                    />
                  </div>
                </div>

                {/* File Attachments */}
                <div className="space-y-2">
                  <Label htmlFor="attachments" className="text-zinc-300">
                    Attachments (Optional)
                  </Label>
                  <div className="border-2 border-dashed border-zinc-800 rounded-lg p-6 hover:border-purple-500/30 transition-colors">
                    <div className="text-center">
                      <Upload className="mx-auto h-12 w-12 text-zinc-600" />
                      <div className="mt-4">
                        <Label htmlFor="file-upload" className="cursor-pointer">
                          <span className="mt-2 block text-sm font-medium text-zinc-400 hover:text-white transition-colors">
                            Drop files here or click to upload
                          </span>
                          <span className="mt-1 block text-xs text-zinc-500">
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
                      <p className="text-sm font-medium text-zinc-300">
                        Selected Files:
                      </p>
                      <div className="space-y-1">
                        {attachments.map((file, index) => (
                          <div
                            key={index}
                            className="flex items-center justify-between p-2 bg-zinc-800/50 rounded"
                          >
                            <span className="text-sm truncate text-zinc-300">
                              {file.name}
                            </span>
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              onClick={() => removeAttachment(index)}
                              className="text-zinc-400 hover:text-white hover:bg-zinc-700"
                            >
                              <X className="h-4 w-4" />
                            </Button>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                <Separator className="bg-zinc-800" />

                <Button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full bg-purple-600 hover:bg-purple-700 text-white"
                >
                  {isSubmitting ? "Submitting..." : "Submit Bug Report"}
                </Button>
              </form>
            </div>
          </div>
        </div>

        {/* Sidebar */}
        <div className="space-y-8">
          {/* Current Selection Preview */}
          <div className="bg-zinc-900/60 backdrop-blur-xl border border-zinc-800 rounded-2xl p-6">
            <div className="mb-4">
              <h3 className="text-lg font-bold text-white">
                Report Preview
              </h3>
            </div>
            <div className="space-y-4">
              <div className="flex items-center gap-2">
                <div className="text-zinc-400">{getCategoryIcon(formData.category)}</div>
                <Badge variant="outline" className="border-zinc-700 text-zinc-300">{formData.category}</Badge>
              </div>

              <div>
                <Badge className={getPriorityColor(formData.priority)}>
                  {formData.priority} priority
                </Badge>
              </div>

              {formData.title && (
                <div>
                  <p className="text-sm font-medium text-white">Title:</p>
                  <p className="text-sm text-zinc-400">{formData.title}</p>
                </div>
              )}

              <div className="text-xs text-zinc-500">
                <p>Browser: {formData.browserInfo || "Not detected"}</p>
                <p>OS: {formData.osInfo || "Not detected"}</p>
              </div>
            </div>
          </div>

          {/* Guidelines */}
          <div className="bg-zinc-900/60 backdrop-blur-xl border border-zinc-800 rounded-2xl p-6">
            <div className="mb-4">
              <h3 className="text-lg font-bold text-white">
                Reporting Guidelines
              </h3>
            </div>
            <div className="space-y-3 text-sm">
              <div className="flex items-start gap-2">
                <CheckCircle className="h-4 w-4 text-green-400 mt-0.5 flex-shrink-0" />
                <p className="text-zinc-400">
                  Be specific and detailed in your description
                </p>
              </div>
              <div className="flex items-start gap-2">
                <CheckCircle className="h-4 w-4 text-green-400 mt-0.5 flex-shrink-0" />
                <p className="text-zinc-400">
                  Include steps to reproduce the issue
                </p>
              </div>
              <div className="flex items-start gap-2">
                <CheckCircle className="h-4 w-4 text-green-400 mt-0.5 flex-shrink-0" />
                <p className="text-zinc-400">Attach screenshots if helpful</p>
              </div>
              <div className="flex items-start gap-2">
                <CheckCircle className="h-4 w-4 text-green-400 mt-0.5 flex-shrink-0" />
                <p className="text-zinc-400">
                  Check if the issue persists in different browsers
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
