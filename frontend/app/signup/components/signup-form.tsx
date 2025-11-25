"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import Image from "next/image"
import { motion, AnimatePresence } from "framer-motion"
import {
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
  User,
  ArrowRight,
  CheckCircle2,
  GraduationCap,
  Upload,
  X,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import Link from "next/link"
import { cn } from "@/lib/utils"
import { toast } from "sonner"

export function SignupForm() {
  const router = useRouter()
  const [isLoading, setIsLoading] = React.useState(false)
  const [showPassword, setShowPassword] = React.useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = React.useState(false)
  const [error, setError] = React.useState<string | null>(null)
  const [otpSent, setOtpSent] = React.useState(false)
  const [otp, setOtp] = React.useState("")
  const [isMentor, setIsMentor] = React.useState(false)
  const [formData, setFormData] = React.useState({
    username: "",
    email: "",
    password: "",
    confirmPassword: "",
    // Mentor fields
    fullName: "",
    type: "" as "STUDENT" | "PROFESSIONAL" | "",
    details: {
      college: "",
      year: "",
      company: "",
      role: "",
    },
    techStack: [] as string[],
    resumeFile: null as File | null,
    proposalFile: null as File | null,
    resumeUrl: "",
    proposalUrl: "",
    githubUrl: "",
    linkedinUrl: "",
  })
  const [techStackInput, setTechStackInput] = React.useState("")
  const [uploadingResume, setUploadingResume] = React.useState(false)
  const [uploadingProposal, setUploadingProposal] = React.useState(false)

  // Calculate password strength
  const strength = React.useMemo(() => {
    const p = formData.password
    if (!p) return 0
    let s = 0
    if (p.length >= 8) s += 20
    if (/[A-Z]/.test(p)) s += 20
    if (/[a-z]/.test(p)) s += 20
    if (/[0-9]/.test(p)) s += 20
    if (/[^A-Za-z0-9]/.test(p)) s += 20
    return s
  }, [formData.password])

  const getStrengthColor = (s: number) => {
    if (s <= 20) return "bg-red-500"
    if (s <= 40) return "bg-orange-500"
    if (s <= 60) return "bg-yellow-500"
    if (s <= 80) return "bg-blue-500"
    return "bg-green-500"
  }

  const getStrengthLabel = (s: number) => {
    if (s === 0) return ""
    if (s <= 20) return "Very Weak"
    if (s <= 40) return "Weak"
    if (s <= 60) return "Medium"
    if (s <= 80) return "Strong"
    return "Very Strong"
  }

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target
    setFormData((prev) => ({ ...prev, [name]: value }))
    setError(null)
  }

  const uploadFile = async (file: File): Promise<string> => {
    const formData = new FormData()
    formData.append("file", file)

    const response = await fetch(
      `${process.env.NEXT_PUBLIC_API_BASE_URL}/api/upload`,
      {
        method: "POST",
        body: formData,
      }
    )

    if (!response.ok) {
      const data = await response.json()
      throw new Error(data.message || "Failed to upload file")
    }

    const data = await response.json()
    // Return full URL
    return `${process.env.NEXT_PUBLIC_API_BASE_URL}${data.fileUrl}`
  }

  const handleFileChange = async (
    e: React.ChangeEvent<HTMLInputElement>,
    type: "resume" | "proposal"
  ) => {
    const file = e.target.files?.[0]
    if (!file) return

    if (type === "resume") {
      setUploadingResume(true)
      setFormData((prev) => ({ ...prev, resumeFile: file }))
    } else {
      setUploadingProposal(true)
      setFormData((prev) => ({ ...prev, proposalFile: file }))
    }

    try {
      const url = await uploadFile(file)
      if (type === "resume") {
        setFormData((prev) => ({ ...prev, resumeUrl: url }))
      } else {
        setFormData((prev) => ({ ...prev, proposalUrl: url }))
      }
      toast.success(`${type === "resume" ? "Resume" : "Proposal"} uploaded successfully`)
    } catch (error: any) {
      toast.error(error.message || `Failed to upload ${type}`)
      if (type === "resume") {
        setFormData((prev) => ({ ...prev, resumeFile: null }))
      } else {
        setFormData((prev) => ({ ...prev, proposalFile: null }))
      }
    } finally {
      if (type === "resume") {
        setUploadingResume(false)
      } else {
        setUploadingProposal(false)
      }
    }
  }

  const addTechStack = () => {
    if (techStackInput.trim() && !formData.techStack.includes(techStackInput.trim())) {
      setFormData((prev) => ({
        ...prev,
        techStack: [...prev.techStack, techStackInput.trim()],
      }))
      setTechStackInput("")
    }
  }

  const removeTechStack = (tech: string) => {
    setFormData((prev) => ({
      ...prev,
      techStack: prev.techStack.filter((t) => t !== tech),
    }))
  }

  const handleMentorSignup = async () => {
    // Validate mentor fields
    if (!formData.email || !formData.fullName || !formData.type) {
      setError("Please fill in all required fields")
      setIsLoading(false)
      return
    }

    if (formData.type === "STUDENT" && (!formData.details.college || !formData.details.year)) {
      setError("Please provide college and year for students")
      setIsLoading(false)
      return
    }

    if (
      formData.type === "PROFESSIONAL" &&
      (!formData.details.company || !formData.details.role)
    ) {
      setError("Please provide company and role for professionals")
      setIsLoading(false)
      return
    }

    if (!formData.resumeUrl) {
      setError("Please upload your resume")
      setIsLoading(false)
      return
    }

    if (!formData.proposalUrl) {
      setError("Please upload your proposal/cover letter")
      setIsLoading(false)
      return
    }

    try {
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_BASE_URL}/api/mentor/apply`,
        {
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
            proposalUrl: formData.proposalUrl,
            githubUrl: formData.githubUrl,
            linkedinUrl: formData.linkedinUrl,
          }),
        }
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || "Application submission failed")
      }

      toast.success("Mentor application submitted successfully! We'll review it and get back to you.")
      router.push("/")
    } catch (err) {
      if (err instanceof Error) {
        setError(err.message)
      } else {
        setError("An unexpected error occurred")
      }
    } finally {
      setIsLoading(false)
    }
  }

  const handleSignup = async () => {
    if (formData.password !== formData.confirmPassword) {
      setError("Passwords do not match")
      setIsLoading(false)
      return
    }

    try {
      const { confirmPassword: _confirmPassword, ...submitData } = formData
      // Suppress unused variable warning - confirmPassword is excluded from submitData
      void _confirmPassword

      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_BASE_URL}/api/auth/signup`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(submitData),
        }
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || "Signup failed")
      }

      setOtpSent(true)
      setError(null)
    } catch (err) {
      if (err instanceof Error) {
        setError(err.message)
      } else {
        setError("An unexpected error occurred")
      }
    } finally {
      setIsLoading(false)
    }
  }

  const handleVerify = async () => {
    try {
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_BASE_URL}/api/auth/verify-email`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          credentials: "include", // Important: allows cookies to be sent/received
          body: JSON.stringify({
            email: formData.email,
            otp,
          }),
        }
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || "Verification failed")
      }

      // Tokens are now in HttpOnly cookies
      // Only store minimal non-sensitive flag
      localStorage.setItem("isAuthenticated", "true")

      // Redirect
      router.push("/dashboard")
    } catch (err) {
      if (err instanceof Error) {
        setError(err.message)
      } else {
        setError("An unexpected error occurred")
      }
    } finally {
      setIsLoading(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoading(true)
    setError(null)

    if (isMentor) {
      await handleMentorSignup()
      return
    }

    if (otpSent) {
      await handleVerify()
    } else {
      await handleSignup()
    }
  }

  return (
    <div className="w-full lg:grid lg:min-h-[600px] lg:grid-cols-2 xl:min-h-[800px] rounded-xl overflow-hidden border border-[#271E37] shadow-2xl">
      {/* Left Side - Cosmic Visual */}
      <div className="hidden bg-[#0F0B18] lg:block relative overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_bottom_left,_var(--tw-gradient-stops))] from-[#271E37]/40 via-[#0F0B18] to-[#0F0B18]" />
        <div className="absolute inset-0 bg-[url('https://grainy-gradients.vercel.app/noise.svg')] opacity-20 mix-blend-soft-light" />

        {/* Animated Orbs */}
        <motion.div
          animate={{
            scale: [1, 1.3, 1],
            opacity: [0.3, 0.6, 0.3],
          }}
          transition={{
            duration: 12,
            repeat: Infinity,
            ease: "easeInOut",
          }}
          className="absolute top-1/3 right-1/4 h-80 w-80 rounded-full bg-[#8A6FA0]/20 blur-3xl"
        />
        <motion.div
          animate={{
            scale: [1, 1.4, 1],
            opacity: [0.2, 0.5, 0.2],
          }}
          transition={{
            duration: 15,
            repeat: Infinity,
            ease: "easeInOut",
            delay: 2,
          }}
          className="absolute bottom-1/4 left-1/4 h-72 w-72 rounded-full bg-[#533F67]/20 blur-3xl"
        />

        <div className="relative z-10 flex h-full flex-col items-center justify-center p-10 text-white">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="text-center"
          >
            <div className="mb-8 flex justify-center">
              <Image
                src="/logo.png"
                alt="OS Atlas Logo"
                width={240}
                height={240}
                className="h-40 w-40 object-contain drop-shadow-2xl"
              />
            </div>
            <h1 className="mb-4 text-4xl font-bold tracking-tight text-transparent bg-clip-text bg-gradient-to-b from-white to-white/60">
              Join the Atlas
            </h1>
            <p className="max-w-md text-lg text-[#8A6FA0]">
              Start tracking the open source ecosystem. Discover projects,
              analyze trends, and contribute.
            </p>
          </motion.div>
        </div>
      </div>

      {/* Right Side - Signup Form */}
      <div className="flex items-center justify-center py-12 bg-[#0F0B18]">
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          className={cn("mx-auto grid gap-6", isMentor ? "w-full max-w-2xl" : "w-[350px]")}
        >
          <div className="grid gap-2 text-center">
            <h1 className="text-3xl font-bold text-white">
              {otpSent ? "Verify Email" : isMentor ? "Become a Mentor" : "Sign Up"}
            </h1>
            <p className="text-balance text-white/70">
              {otpSent
                ? `We've sent a verification code to ${formData.email}`
                : isMentor
                ? "Apply to become a mentor on OS Atlas"
                : "Enter your information to create an account"}
            </p>
          </div>

          {!otpSent && !isMentor && (
            <Button
              type="button"
              variant="outline"
              onClick={() => setIsMentor(true)}
              className="w-full bg-[#1A1528]/50 border-[#271E37] text-[#8A6FA0] hover:bg-[#271E37] hover:text-white"
            >
              <GraduationCap className="mr-2 h-4 w-4" />
              Become a Mentor
            </Button>
          )}

          {isMentor && !otpSent && (
            <Button
              type="button"
              variant="ghost"
              onClick={() => setIsMentor(false)}
              className="w-full text-white/70 hover:text-white"
            >
              ← Back to Regular Signup
            </Button>
          )}

          <form onSubmit={handleSubmit} className="grid gap-4">
            <AnimatePresence mode="wait">
              {!otpSent ? (
                <motion.div
                  key={isMentor ? "mentor-fields" : "signup-fields"}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  className="grid gap-4"
                >
                  {isMentor ? (
                    <>
                      {/* Mentor Application Form */}
                      <div className="grid gap-2">
                        <Label htmlFor="email" className="text-white">
                          Email <span className="text-red-400">*</span>
                        </Label>
                        <div className="relative">
                          <Mail className="absolute left-3 top-3 h-4 w-4 text-white/50" />
                          <Input
                            id="email"
                            name="email"
                            type="email"
                            required
                            value={formData.email}
                            onChange={handleChange}
                            className="pl-10 bg-[#1A1528]/50 border-[#271E37] text-white placeholder:text-white/50 focus:border-[#8A6FA0] focus:ring-[#8A6FA0]/20"
                          />
                        </div>
                      </div>

                      <div className="grid gap-2">
                        <Label htmlFor="fullName" className="text-white">
                          Full Name <span className="text-red-400">*</span>
                        </Label>
                        <div className="relative">
                          <User className="absolute left-3 top-3 h-4 w-4 text-white/50" />
                          <Input
                            id="fullName"
                            name="fullName"
                            type="text"
                            required
                            value={formData.fullName}
                            onChange={(e) =>
                              setFormData({ ...formData, fullName: e.target.value })
                            }
                            className="pl-10 bg-[#1A1528]/50 border-[#271E37] text-white placeholder:text-white/50 focus:border-[#8A6FA0] focus:ring-[#8A6FA0]/20"
                          />
                        </div>
                      </div>

                      <div className="grid gap-2">
                        <Label className="text-white">
                          Are you a Student or Professional? <span className="text-red-400">*</span>
                        </Label>
                        <div className="flex gap-2">
                          <Button
                            type="button"
                            variant={formData.type === "STUDENT" ? "default" : "outline"}
                            onClick={() =>
                              setFormData({ ...formData, type: "STUDENT" })
                            }
                            className={
                              formData.type === "STUDENT"
                                ? "bg-[#8A6FA0] hover:bg-[#6A4F7F]"
                                : "bg-[#1A1528]/50 border-[#271E37] text-white hover:bg-[#271E37]"
                            }
                          >
                            Student
                          </Button>
                          <Button
                            type="button"
                            variant={formData.type === "PROFESSIONAL" ? "default" : "outline"}
                            onClick={() =>
                              setFormData({ ...formData, type: "PROFESSIONAL" })
                            }
                            className={
                              formData.type === "PROFESSIONAL"
                                ? "bg-[#8A6FA0] hover:bg-[#6A4F7F]"
                                : "bg-[#1A1528]/50 border-[#271E37] text-white hover:bg-[#271E37]"
                            }
                          >
                            Professional
                          </Button>
                        </div>
                      </div>

                      {formData.type === "STUDENT" && (
                        <>
                          <div className="grid gap-2">
                            <Label htmlFor="college" className="text-white">
                              College Name <span className="text-red-400">*</span>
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
                              className="bg-[#1A1528]/50 border-[#271E37] text-white placeholder:text-white/50 focus:border-[#8A6FA0] focus:ring-[#8A6FA0]/20"
                            />
                          </div>
                          <div className="grid gap-2">
                            <Label htmlFor="year" className="text-white">
                              Graduation Year <span className="text-red-400">*</span>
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
                              className="bg-[#1A1528]/50 border-[#271E37] text-white placeholder:text-white/50 focus:border-[#8A6FA0] focus:ring-[#8A6FA0]/20"
                            />
                          </div>
                        </>
                      )}

                      {formData.type === "PROFESSIONAL" && (
                        <>
                          <div className="grid gap-2">
                            <Label htmlFor="company" className="text-white">
                              Company Name <span className="text-red-400">*</span>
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
                              className="bg-[#1A1528]/50 border-[#271E37] text-white placeholder:text-white/50 focus:border-[#8A6FA0] focus:ring-[#8A6FA0]/20"
                            />
                          </div>
                          <div className="grid gap-2">
                            <Label htmlFor="role" className="text-white">
                              Job Title/Role <span className="text-red-400">*</span>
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
                              className="bg-[#1A1528]/50 border-[#271E37] text-white placeholder:text-white/50 focus:border-[#8A6FA0] focus:ring-[#8A6FA0]/20"
                            />
                          </div>
                        </>
                      )}

                      <div className="grid gap-2">
                        <Label htmlFor="techStack" className="text-white">
                          Tech Stack
                        </Label>
                        <div className="flex gap-2">
                          <Input
                            id="techStack"
                            type="text"
                            value={techStackInput}
                            onChange={(e) => setTechStackInput(e.target.value)}
                            onKeyPress={(e) => {
                              if (e.key === "Enter") {
                                e.preventDefault()
                                addTechStack()
                              }
                            }}
                            placeholder="Add technology (e.g., React, Python)"
                            className="bg-[#1A1528]/50 border-[#271E37] text-white placeholder:text-white/50 focus:border-[#8A6FA0] focus:ring-[#8A6FA0]/20"
                          />
                          <Button type="button" onClick={addTechStack} variant="outline">
                            Add
                          </Button>
                        </div>
                        {formData.techStack.length > 0 && (
                          <div className="flex flex-wrap gap-2 mt-2">
                            {formData.techStack.map((tech) => (
                              <span
                                key={tech}
                                className="inline-flex items-center gap-1 px-3 py-1 bg-[#8A6FA0]/20 text-[#B899D6] rounded-full text-sm"
                              >
                                {tech}
                                <button
                                  type="button"
                                  onClick={() => removeTechStack(tech)}
                                  className="ml-1 hover:text-red-400"
                                >
                                  <X className="w-3 h-3" />
                                </button>
                              </span>
                            ))}
                          </div>
                        )}
                      </div>

                      <div className="grid gap-2">
                        <Label htmlFor="resume" className="text-white">
                          Resume <span className="text-red-400">*</span>
                        </Label>
                        <div className="relative">
                          <Input
                            id="resume"
                            type="file"
                            accept=".pdf,.doc,.docx"
                            onChange={(e) => handleFileChange(e, "resume")}
                            className="bg-[#1A1528]/50 border-[#271E37] text-white file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:text-sm file:font-semibold file:bg-[#8A6FA0] file:text-white hover:file:bg-[#6A4F7F]"
                            disabled={uploadingResume}
                          />
                          {uploadingResume && (
                            <Loader2 className="absolute right-3 top-3 h-4 w-4 animate-spin text-white/50" />
                          )}
                        </div>
                        {formData.resumeUrl && (
                          <p className="text-xs text-green-400">✓ Resume uploaded</p>
                        )}
                      </div>

                      <div className="grid gap-2">
                        <Label htmlFor="proposal" className="text-white">
                          Proposal/Cover Letter <span className="text-red-400">*</span>
                        </Label>
                        <p className="text-xs text-white/50">
                          Upload the proposal/cover letter you submitted for the program
                        </p>
                        <div className="relative">
                          <Input
                            id="proposal"
                            type="file"
                            accept=".pdf,.doc,.docx"
                            onChange={(e) => handleFileChange(e, "proposal")}
                            className="bg-[#1A1528]/50 border-[#271E37] text-white file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:text-sm file:font-semibold file:bg-[#8A6FA0] file:text-white hover:file:bg-[#6A4F7F]"
                            disabled={uploadingProposal}
                          />
                          {uploadingProposal && (
                            <Loader2 className="absolute right-3 top-3 h-4 w-4 animate-spin text-white/50" />
                          )}
                        </div>
                        {formData.proposalUrl && (
                          <p className="text-xs text-green-400">✓ Proposal uploaded</p>
                        )}
                      </div>

                      <div className="grid gap-2">
                        <Label htmlFor="githubUrl" className="text-white">
                          GitHub URL
                        </Label>
                        <Input
                          id="githubUrl"
                          type="url"
                          value={formData.githubUrl}
                          onChange={(e) =>
                            setFormData({ ...formData, githubUrl: e.target.value })
                          }
                          placeholder="https://github.com/yourusername"
                          className="bg-[#1A1528]/50 border-[#271E37] text-white placeholder:text-white/50 focus:border-[#8A6FA0] focus:ring-[#8A6FA0]/20"
                        />
                      </div>

                      <div className="grid gap-2">
                        <Label htmlFor="linkedinUrl" className="text-white">
                          LinkedIn URL
                        </Label>
                        <Input
                          id="linkedinUrl"
                          type="url"
                          value={formData.linkedinUrl}
                          onChange={(e) =>
                            setFormData({ ...formData, linkedinUrl: e.target.value })
                          }
                          placeholder="https://linkedin.com/in/yourprofile"
                          className="bg-[#1A1528]/50 border-[#271E37] text-white placeholder:text-white/50 focus:border-[#8A6FA0] focus:ring-[#8A6FA0]/20"
                        />
                      </div>
                    </>
                  ) : (
                    <>
                      {/* Regular Signup Form */}
                      <div className="grid gap-2">
                        <Label htmlFor="username" className="text-white">
                          Username
                        </Label>
                    <div className="relative">
                      <User className="absolute left-3 top-3 h-4 w-4 text-white/50" />
                      <Input
                        id="username"
                        name="username"
                        type="text"
                        required
                        value={formData.username}
                        onChange={handleChange}
                        className="pl-10 bg-[#1A1528]/50 border-[#271E37] text-white placeholder:text-white/50 focus:border-[#8A6FA0] focus:ring-[#8A6FA0]/20"
                      />
                    </div>
                  </div>

                  <div className="grid gap-2">
                    <Label htmlFor="email" className="text-white">
                      Email
                    </Label>
                    <div className="relative">
                      <Mail className="absolute left-3 top-3 h-4 w-4 text-white/50" />
                      <Input
                        id="email"
                        name="email"
                        type="email"
                        required
                        value={formData.email}
                        onChange={handleChange}
                        className="pl-10 bg-[#1A1528]/50 border-[#271E37] text-white placeholder:text-white/50 focus:border-[#8A6FA0] focus:ring-[#8A6FA0]/20"
                      />
                    </div>
                  </div>

                  <div className="grid gap-2">
                    <Label htmlFor="password" className="text-white">
                      Password
                    </Label>
                    <div className="relative">
                      <Lock className="absolute left-3 top-3 h-4 w-4 text-white/50" />
                      <Input
                        id="password"
                        name="password"
                        type={showPassword ? "text" : "password"}
                        required
                        value={formData.password}
                        onChange={handleChange}
                        className="pl-10 pr-10 bg-[#1A1528]/50 border-[#271E37] text-white placeholder:text-white/50 focus:border-[#8A6FA0] focus:ring-[#8A6FA0]/20"
                      />
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent text-white/50 hover:text-white"
                        onClick={() => setShowPassword(!showPassword)}
                      >
                        {showPassword ? (
                          <EyeOff className="h-4 w-4" />
                        ) : (
                          <Eye className="h-4 w-4" />
                        )}
                      </Button>
                    </div>

                    {/* Password Strength Indicator */}
                    {formData.password && (
                      <div className="space-y-2">
                        <div className="flex justify-between text-xs">
                          <span className="text-white/70">
                            Password strength
                          </span>
                          <span
                            className={cn(
                              "font-medium",
                              getStrengthColor(strength).replace("bg-", "text-")
                            )}
                          >
                            {getStrengthLabel(strength)}
                          </span>
                        </div>
                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#1A1528]">
                          <motion.div
                            className={cn("h-full", getStrengthColor(strength))}
                            initial={{ width: 0 }}
                            animate={{ width: `${strength}%` }}
                            transition={{ duration: 0.3 }}
                          />
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="grid gap-2">
                    <Label htmlFor="confirmPassword" className="text-white">
                      Confirm Password
                    </Label>
                    <div className="relative">
                      <Lock className="absolute left-3 top-3 h-4 w-4 text-white/50" />
                      <Input
                        id="confirmPassword"
                        name="confirmPassword"
                        type={showConfirmPassword ? "text" : "password"}
                        required
                        value={formData.confirmPassword}
                        onChange={handleChange}
                        className="pl-10 pr-10 bg-[#1A1528]/50 border-[#271E37] text-white placeholder:text-white/50 focus:border-[#8A6FA0] focus:ring-[#8A6FA0]/20"
                      />
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent text-white/50 hover:text-white"
                        onClick={() =>
                          setShowConfirmPassword(!showConfirmPassword)
                        }
                      >
                        {showConfirmPassword ? (
                          <EyeOff className="h-4 w-4" />
                        ) : (
                          <Eye className="h-4 w-4" />
                        )}
                      </Button>
                    </div>
                  </div>
                    </>
                  )}
                </motion.div>
              ) : (
                <motion.div
                  key="otp-field"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 20 }}
                  className="grid gap-4"
                >
                  <div className="grid gap-2">
                    <Label htmlFor="otp" className="text-white">
                      Verification Code
                    </Label>
                    <div className="relative">
                      <CheckCircle2 className="absolute left-3 top-3 h-4 w-4 text-white/50" />
                      <Input
                        id="otp"
                        name="otp"
                        type="text"
                        required
                        value={otp}
                        onChange={(e) => setOtp(e.target.value)}
                        maxLength={6}
                        className="pl-10 bg-[#1A1528]/50 border-[#271E37] text-white placeholder:text-white/50 focus:border-[#8A6FA0] focus:ring-[#8A6FA0]/20 tracking-widest text-lg"
                      />
                    </div>
                    <p className="text-xs text-white/50">
                      Check your email for the verification code.
                    </p>
                  </div>

                  <div className="flex gap-2">
                    <Button
                      type="button"
                      variant="link"
                      className="text-[#8A6FA0] hover:text-[#B899D6] p-0 h-auto justify-start"
                      onClick={() => setOtpSent(false)}
                    >
                      Change email
                    </Button>
                    <span className="text-white/30">•</span>
                    <Button
                      type="button"
                      variant="link"
                      className="text-[#8A6FA0] hover:text-[#B899D6] p-0 h-auto justify-start"
                      disabled={isLoading}
                      onClick={async () => {
                        setIsLoading(true)
                        setError(null)
                        try {
                          const response = await fetch(
                            `${process.env.NEXT_PUBLIC_API_BASE_URL}/api/auth/resend-otp`,
                            {
                              method: "POST",
                              headers: {
                                "Content-Type": "application/json",
                              },
                              body: JSON.stringify({ email: formData.email }),
                            }
                          )
                          const data = await response.json()
                          if (!response.ok) {
                            throw new Error(
                              data.error || "Failed to resend code"
                            )
                          }
                          // Show success message (you could add a success state)
                          setError(null)
                        } catch (err) {
                          if (err instanceof Error) {
                            setError(err.message)
                          }
                        } finally {
                          setIsLoading(false)
                        }
                      }}
                    >
                      {isLoading ? "Sending..." : "Resend code"}
                    </Button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {error && (
              <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                className="p-3 text-sm text-red-400 bg-red-950/30 border border-red-900/50 rounded-md"
              >
                {error}
              </motion.div>
            )}

            <Button
              type="submit"
              className="w-full bg-[#8A6FA0] hover:bg-[#6A4F7F] text-white shadow-lg shadow-[#8A6FA0]/20 transition-all hover:scale-[1.02]"
              disabled={isLoading || uploadingResume || uploadingProposal}
            >
              {isLoading ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <>
                  {otpSent
                    ? "Verify Email"
                    : isMentor
                    ? "Submit Application"
                    : "Create Account"}
                  <ArrowRight className="ml-2 h-4 w-4" />
                </>
              )}
            </Button>

            {!otpSent && !isMentor && (
              <>
                <div className="relative">
                  <div className="absolute inset-0 flex items-center">
                    <span className="w-full border-t border-[#271E37]" />
                  </div>
                  <div className="relative flex justify-center text-xs uppercase">
                    <span className="bg-[#0F0B18] px-2 text-[#533F67]">
                      Or continue with
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <Button
                    variant="outline"
                    className="bg-[#1A1528]/50 border-[#271E37] text-[#8A6FA0] hover:bg-[#271E37] hover:text-white"
                    onClick={async () => {
                      try {
                        const { signInWithOAuth } = await import(
                          "@/lib/supabaseAuth"
                        )
                        await signInWithOAuth("github", true) // true = signup, not login
                      } catch (err) {
                        console.error("GitHub OAuth error:", err)
                        setError(
                          err instanceof Error
                            ? err.message
                            : "GitHub signup failed"
                        )
                      }
                    }}
                    type="button"
                  >
                    <svg
                      className="mr-2 h-4 w-4"
                      viewBox="0 0 24 24"
                      fill="currentColor"
                    >
                      <path d="M12 0c-6.626 0-12 5.373-12 12 0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23.957-.266 1.983-.399 3.003-.404 1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576 4.765-1.589 8.199-6.086 8.199-11.386 0-6.627-5.373-12-12-12z" />
                    </svg>
                    Github
                  </Button>
                  <Button
                    variant="outline"
                    className="bg-[#1A1528]/50 border-[#271E37] text-[#8A6FA0] hover:bg-[#271E37] hover:text-white"
                    onClick={async () => {
                      try {
                        const { signInWithOAuth } = await import(
                          "@/lib/supabaseAuth"
                        )
                        await signInWithOAuth("google", true) // true = signup, not login
                      } catch (err) {
                        console.error("Google OAuth error:", err)
                        setError(
                          err instanceof Error
                            ? err.message
                            : "Google signup failed"
                        )
                      }
                    }}
                    type="button"
                  >
                    <svg className="mr-2 h-4 w-4" viewBox="0 0 24 24">
                      <path
                        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                        fill="#4285F4"
                      />
                      <path
                        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                        fill="#34A853"
                      />
                      <path
                        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                        fill="#FBBC05"
                      />
                      <path
                        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                        fill="#EA4335"
                      />
                    </svg>
                    Google
                  </Button>
                </div>
              </>
            )}
          </form>

          <div className="mt-4 text-center text-sm text-[#533F67]">
            Already have an account?{" "}
            <Link
              href="/login"
              className="underline hover:text-[#B899D6] transition-colors"
            >
              Login
            </Link>
          </div>
        </motion.div>
      </div>
    </div>
  )
}
