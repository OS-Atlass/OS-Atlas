"use client"

import { useState } from "react"
import Image from "next/image"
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
import { Separator } from "@/components/ui/separator"
import {
  Bug,
  Loader2,
  Send,
  AlertCircle,
  CheckCircle2,
  X,
  Image as ImageIcon,
  Video,
} from "lucide-react"

export default function ReportBugPage() {
  const { user, token } = useAuth()
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)

  const [formData, setFormData] = useState({
    title: "",
    description: "",
    stepsToReproduce: "",
    expectedBehavior: "",
    actualBehavior: "",
    browserInfo: "",
    deviceInfo: "",
    additionalInfo: "",
  })

  const [uploadedFiles, setUploadedFiles] = useState<
    Array<{
      id: string
      file: File
      preview: string
      type: "image" | "video"
      size: number
      dataUrl?: string // For videos, store the data URL separately
    }>
  >([])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!token || !user) {
      setError("Please log in to report a bug")
      return
    }

    if (!formData.title.trim() || !formData.description.trim()) {
      setError("Title and description are required")
      return
    }

    try {
      setSubmitting(true)
      setError(null)
      setSuccess(null)

      // Verify and refresh token if needed
      const { verifyToken, getToken } = await import("@/lib/supabaseAuth")
      const authResponse = await verifyToken()

      if (!authResponse || !authResponse.valid) {
        setError("Your session has expired. Please log in again.")
        return
      }

      const finalToken = getToken() || token
      if (!finalToken) {
        setError("No authentication token found. Please log in again.")
        return
      }

      // Get browser and device info if not provided
      const browserInfo =
        formData.browserInfo ||
        `${navigator.userAgent} | ${navigator.language} | ${window.screen.width}x${window.screen.height}`
      const deviceInfo =
        formData.deviceInfo ||
        `${navigator.platform} | ${navigator.hardwareConcurrency || "N/A"} cores`

      // Process uploaded files
      const attachments: Array<{
        url: string
        label: string
        type: "image" | "video"
      }> = []
      if (uploadedFiles.length > 0) {
        for (const uploadedFile of uploadedFiles) {
          // Use dataUrl for videos if available, otherwise use preview
          const urlToUse = uploadedFile.dataUrl || uploadedFile.preview
          // For now, we'll include base64 data URLs in the report
          // In production, upload to a storage service and get URLs
          attachments.push({
            url: urlToUse,
            label: `${uploadedFile.type === "image" ? "Screenshot" : "Video"}: ${uploadedFile.file.name}`,
            type: uploadedFile.type,
          })
        }
      }

      // Submit bug report using the dedicated endpoint
      const { submitBugReport } = await import("@/lib/api")
      const response = await submitBugReport(finalToken, {
        title: formData.title.trim(),
        description: formData.description.trim(),
        stepsToReproduce: formData.stepsToReproduce.trim() || undefined,
        expectedBehavior: formData.expectedBehavior.trim() || undefined,
        actualBehavior: formData.actualBehavior.trim() || undefined,
        browserInfo,
        deviceInfo,
        additionalInfo: formData.additionalInfo.trim() || undefined,
        attachments: attachments.length > 0 ? attachments : undefined,
        url: window.location.href,
      })

      setSuccess(
        response.message ||
          "Bug report submitted successfully! We'll review it and get back to you."
      )
      setFormData({
        title: "",
        description: "",
        stepsToReproduce: "",
        expectedBehavior: "",
        actualBehavior: "",
        browserInfo: "",
        deviceInfo: "",
        additionalInfo: "",
      })
      setUploadedFiles([])
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to submit bug report"
      )
    } finally {
      setSubmitting(false)
    }
  }

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files
    if (!files || files.length === 0) return

    const newFiles: Array<{
      id: string
      file: File
      preview: string
      type: "image" | "video"
      size: number
    }> = []

    Array.from(files).forEach((file) => {
      // Validate file type
      const isImage = file.type.startsWith("image/")
      const isVideo = file.type.startsWith("video/")

      if (!isImage && !isVideo) {
        setError(
          `Invalid file type: ${file.name}. Please upload images or videos only.`
        )
        return
      }

      // Validate file size (max 10MB for images, 50MB for videos)
      const maxSize = isImage ? 10 * 1024 * 1024 : 50 * 1024 * 1024
      if (file.size > maxSize) {
        setError(
          `File ${file.name} is too large. Maximum size: ${isImage ? "10MB" : "50MB"}`
        )
        return
      }

      // Check total number of files (max 5)
      if (uploadedFiles.length + newFiles.length >= 5) {
        setError("Maximum 5 files allowed")
        return
      }

      const fileId = `${Date.now()}-${Math.random()}`
      const reader = new FileReader()

      if (isImage) {
        reader.onloadend = () => {
          const preview = reader.result as string
          const fileData = {
            id: fileId,
            file,
            preview,
            type: "image" as const,
            size: file.size,
          }
          setUploadedFiles((prev) => {
            const updated = [...prev, fileData]
            return updated
          })
          setError(null)
        }
        reader.onerror = () => {
          setError(`Failed to read file: ${file.name}`)
        }
        reader.readAsDataURL(file)
      } else {
        // For videos, use object URL for preview and also read as data URL
        const objectUrl = URL.createObjectURL(file)
        const videoReader = new FileReader()
        videoReader.onloadend = () => {
          const dataUrl = videoReader.result as string
          const fileData = {
            id: fileId,
            file,
            preview: objectUrl, // Use object URL for preview display
            type: "video" as const,
            size: file.size,
            dataUrl, // Store data URL for submission
          }
          setUploadedFiles((prev) => {
            const updated = [...prev, fileData]
            return updated
          })
          setError(null)
        }
        videoReader.onerror = () => {
          setError(`Failed to read video file: ${file.name}`)
          URL.revokeObjectURL(objectUrl)
        }
        videoReader.readAsDataURL(file)
      }
    })

    // Reset input
    e.target.value = ""
  }

  const handleRemoveFile = (id: string) => {
    setUploadedFiles((prev) => {
      const fileToRemove = prev.find((f) => f.id === id)
      if (fileToRemove) {
        // Revoke object URL to free memory
        if (
          fileToRemove.preview.startsWith("blob:") ||
          fileToRemove.type === "video"
        ) {
          URL.revokeObjectURL(fileToRemove.preview)
        }
      }
      return prev.filter((f) => f.id !== id)
    })
  }

  const formatFileSize = (bytes: number): string => {
    if (bytes < 1024) return bytes + " B"
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + " KB"
    return (bytes / (1024 * 1024)).toFixed(1) + " MB"
  }

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      <div className="mb-8">
        <h1 className="text-4xl font-bold mb-3 flex items-center gap-3">
          <Bug className="w-10 h-10 text-[#B899D6]" />
          <span className="bg-gradient-to-r from-white via-[#B899D6] to-white bg-clip-text text-transparent">
            Report a Bug
          </span>
        </h1>
        <p className="text-lg text-white/70">
          Help us improve OS Atlas by reporting bugs and issues you encounter
        </p>
      </div>

      {error && (
        <div className="mb-4 p-4 bg-red-900/20 backdrop-blur-md border border-red-500/30 rounded-xl text-red-200 flex items-start gap-3">
          <AlertCircle className="w-5 h-5 mt-0.5 flex-shrink-0" />
          <div>
            <p className="font-semibold">Error</p>
            <p>{error}</p>
          </div>
        </div>
      )}

      {success && (
        <div className="mb-4 p-4 bg-green-900/20 backdrop-blur-md border border-green-500/30 rounded-xl text-green-200 flex items-start gap-3">
          <CheckCircle2 className="w-5 h-5 mt-0.5 flex-shrink-0" />
          <div>
            <p className="font-semibold">Success!</p>
            <p>{success}</p>
          </div>
        </div>
      )}

      <Card className="bg-[#271E37]/40 backdrop-blur-md border-[#8A6FA0]/30">
        <CardHeader>
          <CardTitle>Bug Report Form</CardTitle>
          <CardDescription>
            Please provide as much detail as possible to help us reproduce and
            fix the issue
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Title */}
            <div className="space-y-2">
              <Label htmlFor="title">
                Title <span className="text-red-400">*</span>
              </Label>
              <Input
                id="title"
                type="text"
                placeholder="Brief description of the bug"
                value={formData.title}
                onChange={(e) =>
                  setFormData({ ...formData, title: e.target.value })
                }
                required
                maxLength={200}
              />
            </div>

            {/* Description */}
            <div className="space-y-2">
              <Label htmlFor="description">
                Description <span className="text-red-400">*</span>
              </Label>
              <Textarea
                id="description"
                placeholder="Detailed description of what went wrong..."
                value={formData.description}
                onChange={(e) =>
                  setFormData({ ...formData, description: e.target.value })
                }
                required
                rows={5}
                maxLength={2000}
              />
              <p className="text-sm text-muted-foreground">
                {formData.description.length}/2000 characters
              </p>
            </div>

            <Separator />

            {/* Steps to Reproduce */}
            <div className="space-y-2">
              <Label htmlFor="stepsToReproduce">Steps to Reproduce</Label>
              <Textarea
                id="stepsToReproduce"
                placeholder="1. Go to...&#10;2. Click on...&#10;3. See error..."
                value={formData.stepsToReproduce}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    stepsToReproduce: e.target.value,
                  })
                }
                rows={4}
                maxLength={1000}
              />
              <p className="text-sm text-muted-foreground">
                {formData.stepsToReproduce.length}/1000 characters
              </p>
            </div>

            {/* Expected vs Actual Behavior */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="expectedBehavior">Expected Behavior</Label>
                <Textarea
                  id="expectedBehavior"
                  placeholder="What should have happened?"
                  value={formData.expectedBehavior}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      expectedBehavior: e.target.value,
                    })
                  }
                  rows={3}
                  maxLength={500}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="actualBehavior">Actual Behavior</Label>
                <Textarea
                  id="actualBehavior"
                  placeholder="What actually happened?"
                  value={formData.actualBehavior}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      actualBehavior: e.target.value,
                    })
                  }
                  rows={3}
                  maxLength={500}
                />
              </div>
            </div>

            <Separator />

            {/* Browser and Device Info */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="browserInfo">Browser Information</Label>
                <Input
                  id="browserInfo"
                  type="text"
                  placeholder="Auto-detected if left empty"
                  value={formData.browserInfo}
                  onChange={(e) =>
                    setFormData({ ...formData, browserInfo: e.target.value })
                  }
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="deviceInfo">Device Information</Label>
                <Input
                  id="deviceInfo"
                  type="text"
                  placeholder="Auto-detected if left empty"
                  value={formData.deviceInfo}
                  onChange={(e) =>
                    setFormData({ ...formData, deviceInfo: e.target.value })
                  }
                />
              </div>
            </div>

            {/* File Upload */}
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="fileUpload">Screenshots & Videos</Label>
                <div className="flex items-center gap-4">
                  <Input
                    id="fileUpload"
                    type="file"
                    accept="image/*,video/*"
                    multiple
                    onChange={handleFileSelect}
                    className="cursor-pointer file:bg-[#8A6FA0]/30 file:text-white file:border-[#8A6FA0]/50 file:rounded-md file:px-3 file:py-1 file:mr-4 file:cursor-pointer hover:file:bg-[#8A6FA0]/40"
                    disabled={uploadedFiles.length >= 5}
                  />
                  <p className="text-sm text-muted-foreground whitespace-nowrap">
                    {uploadedFiles.length}/5 files
                  </p>
                </div>
                <p className="text-sm text-muted-foreground">
                  Upload screenshots (max 10MB) or videos (max 50MB). Maximum 5
                  files.
                </p>
              </div>

              {/* File Previews */}
              {uploadedFiles.length > 0 && (
                <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                  {uploadedFiles.map((uploadedFile) => (
                    <div
                      key={uploadedFile.id}
                      className="relative group border border-[#8A6FA0]/30 rounded-lg overflow-hidden bg-[#271E37]/40"
                    >
                      {uploadedFile.type === "image" ? (
                        <div className="relative aspect-video">
                          <Image
                            src={uploadedFile.preview}
                            alt={uploadedFile.file.name}
                            fill
                            className="object-cover"
                          />
                          <div className="absolute inset-0 bg-black/0 group-hover:bg-black/40 transition-colors flex items-center justify-center">
                            <Button
                              type="button"
                              variant="destructive"
                              size="icon"
                              className="opacity-0 group-hover:opacity-100 transition-opacity"
                              onClick={() => handleRemoveFile(uploadedFile.id)}
                            >
                              <X className="w-4 h-4" />
                            </Button>
                          </div>
                        </div>
                      ) : (
                        <div className="relative aspect-video bg-[#271E37] flex items-center justify-center">
                          <Video className="w-12 h-12 text-[#8A6FA0]" />
                          <div className="absolute inset-0 bg-black/0 group-hover:bg-black/40 transition-colors flex items-center justify-center">
                            <Button
                              type="button"
                              variant="destructive"
                              size="icon"
                              className="opacity-0 group-hover:opacity-100 transition-opacity"
                              onClick={() => handleRemoveFile(uploadedFile.id)}
                            >
                              <X className="w-4 h-4" />
                            </Button>
                          </div>
                        </div>
                      )}
                      <div className="p-2">
                        <p className="text-xs text-muted-foreground truncate">
                          {uploadedFile.file.name}
                        </p>
                        <div className="flex items-center justify-between mt-1">
                          <span className="text-xs text-muted-foreground">
                            {formatFileSize(uploadedFile.size)}
                          </span>
                          {uploadedFile.type === "image" ? (
                            <ImageIcon className="w-3 h-3 text-muted-foreground" />
                          ) : (
                            <Video className="w-3 h-3 text-muted-foreground" />
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <Separator />

            {/* Additional Info */}
            <div className="space-y-2">
              <Label htmlFor="additionalInfo">Additional Information</Label>
              <Textarea
                id="additionalInfo"
                placeholder="Any other relevant information..."
                value={formData.additionalInfo}
                onChange={(e) =>
                  setFormData({ ...formData, additionalInfo: e.target.value })
                }
                rows={3}
                maxLength={1000}
              />
              <p className="text-sm text-muted-foreground">
                Any other relevant details or notes
              </p>
            </div>

            <Separator />

            <div className="flex items-center justify-between">
              <p className="text-sm text-muted-foreground">
                <span className="text-red-400">*</span> Required fields
              </p>
              <Button type="submit" disabled={submitting}>
                {submitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin mr-2" />
                    Submitting...
                  </>
                ) : (
                  <>
                    <Send className="w-4 h-4 mr-2" />
                    Submit Bug Report
                  </>
                )}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <Card className="mt-6 bg-[#271E37]/40 backdrop-blur-md border-[#8A6FA0]/30">
        <CardHeader>
          <CardTitle className="text-lg">Tips for Reporting Bugs</CardTitle>
        </CardHeader>
        <CardContent>
          <ul className="space-y-2 text-sm text-muted-foreground list-disc list-inside">
            <li>Be as specific as possible about what happened</li>
            <li>Include steps to reproduce the issue if possible</li>
            <li>Mention what browser and device you&apos;re using</li>
            <li>If you have screenshots, paste the URLs in additional info</li>
            <li>Check if the bug happens consistently or intermittently</li>
          </ul>
        </CardContent>
      </Card>
    </div>
  )
}
