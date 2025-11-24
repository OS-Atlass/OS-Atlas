"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { AdminSidebar } from "@/components/admin/AdminSidebar"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { toast } from "sonner"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:4000"

interface MentorApplication {
  _id: string
  email: string
  fullName: string
  status: "PENDING" | "APPROVED" | "REJECTED"
  type: "STUDENT" | "PROFESSIONAL"
  details: {
    college?: string
    year?: string
    company?: string
    role?: string
  }
  techStack: string[]
  resumeUrl?: string
  proposalUrl?: string
  proofOfWorkUrl?: string
  githubUrl?: string
  linkedinUrl?: string
  createdAt: string
  updatedAt: string
}

export default function StudentsPage() {
  const router = useRouter()
  const [applications, setApplications] = useState<MentorApplication[]>([])
  const [loading, setLoading] = useState(true)
  const [statusFilter, setStatusFilter] = useState<string>("all")
  const [processingId, setProcessingId] = useState<string | null>(null)

  useEffect(() => {
    const adminToken = localStorage.getItem("admin_token")
    if (!adminToken) {
      router.push("/pgpnsn/login")
      return
    }

    fetchApplications(adminToken)
  }, [router, statusFilter])

  const fetchApplications = async (token: string) => {
    try {
      setLoading(true)
      const url =
        statusFilter === "all"
          ? `${API_BASE_URL}/api/admin/mentors/applications`
          : `${API_BASE_URL}/api/admin/mentors/applications?status=${statusFilter}`

      const response = await fetch(url, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      })

      if (!response.ok) {
        throw new Error("Failed to fetch applications")
      }

      const data = await response.json()
      setApplications(data.applications || [])
    } catch (error: any) {
      console.error("Error fetching applications:", error)
      toast.error("Failed to load applications")
    } finally {
      setLoading(false)
    }
  }

  const handleApprove = async (applicationId: string) => {
    const adminToken = localStorage.getItem("admin_token")
    if (!adminToken) return

    try {
      setProcessingId(applicationId)
      const response = await fetch(`${API_BASE_URL}/api/admin/mentors/approve`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({ applicationId }),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || "Failed to approve application")
      }

      toast.success("Application approved successfully!")
      fetchApplications(adminToken)
    } catch (error: any) {
      console.error("Error approving application:", error)
      toast.error(error.message || "Failed to approve application")
    } finally {
      setProcessingId(null)
    }
  }

  const handleReject = async (applicationId: string, reason?: string) => {
    const adminToken = localStorage.getItem("admin_token")
    if (!adminToken) return

    try {
      setProcessingId(applicationId)
      const response = await fetch(`${API_BASE_URL}/api/admin/mentors/reject`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({ applicationId, reason }),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || "Failed to reject application")
      }

      toast.success("Application rejected")
      fetchApplications(adminToken)
    } catch (error: any) {
      console.error("Error rejecting application:", error)
      toast.error(error.message || "Failed to reject application")
    } finally {
      setProcessingId(null)
    }
  }

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "PENDING":
        return <Badge variant="outline">Pending</Badge>
      case "APPROVED":
        return <Badge className="bg-green-500">Approved</Badge>
      case "REJECTED":
        return <Badge variant="destructive">Rejected</Badge>
      default:
        return <Badge>{status}</Badge>
    }
  }

  return (
    <div className="min-h-screen bg-[#0A0718] text-white">
      <AdminSidebar />
      <div className="ml-64 p-8">
        <div className="mb-6">
          <h1 className="text-3xl font-bold mb-2">Mentor Applications</h1>
          <p className="text-white/60">Review and manage mentor applications</p>
        </div>

        <div className="mb-6 flex items-center gap-4">
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-[200px] bg-white/5 border-white/10 text-white">
              <SelectValue placeholder="Filter by status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Applications</SelectItem>
              <SelectItem value="PENDING">Pending</SelectItem>
              <SelectItem value="APPROVED">Approved</SelectItem>
              <SelectItem value="REJECTED">Rejected</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {loading ? (
          <div className="text-center py-12">
            <p className="text-white/60">Loading applications...</p>
          </div>
        ) : applications.length === 0 ? (
          <Card className="bg-white/5 border-white/10">
            <CardContent className="py-12 text-center">
              <p className="text-white/60">No applications found</p>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-4">
            {applications.map((app) => (
              <Card key={app._id} className="bg-white/5 border-white/10">
                <CardHeader>
                  <div className="flex items-start justify-between">
                    <div>
                      <CardTitle className="text-xl mb-2">{app.fullName}</CardTitle>
                      <CardDescription className="text-white/60">{app.email}</CardDescription>
                    </div>
                    {getStatusBadge(app.status)}
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <div>
                      <p className="text-sm font-semibold mb-1">Type</p>
                      <p className="text-white/80">{app.type}</p>
                    </div>

                    {app.type === "STUDENT" && (
                      <div>
                        <p className="text-sm font-semibold mb-1">Student Details</p>
                        <p className="text-white/80">
                          {app.details.college} - {app.details.year}
                        </p>
                      </div>
                    )}

                    {app.type === "PROFESSIONAL" && (
                      <div>
                        <p className="text-sm font-semibold mb-1">Professional Details</p>
                        <p className="text-white/80">
                          {app.details.role} at {app.details.company}
                        </p>
                      </div>
                    )}

                    {app.techStack.length > 0 && (
                      <div>
                        <p className="text-sm font-semibold mb-2">Tech Stack</p>
                        <div className="flex flex-wrap gap-2">
                          {app.techStack.map((tech) => (
                            <Badge key={tech} variant="outline" className="bg-white/5">
                              {tech}
                            </Badge>
                          ))}
                        </div>
                      </div>
                    )}

                    <div className="flex flex-wrap gap-4 text-sm">
                      {app.githubUrl && (
                        <a
                          href={app.githubUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-[#b026ff] hover:underline"
                        >
                          GitHub
                        </a>
                      )}
                      {app.linkedinUrl && (
                        <a
                          href={app.linkedinUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-[#b026ff] hover:underline"
                        >
                          LinkedIn
                        </a>
                      )}
                      {app.resumeUrl && (
                        <a
                          href={app.resumeUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-[#b026ff] hover:underline"
                        >
                          Resume
                        </a>
                      )}
                      {app.proposalUrl && (
                        <a
                          href={app.proposalUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-[#b026ff] hover:underline"
                        >
                          Proposal/Cover Letter
                        </a>
                      )}
                      {app.proofOfWorkUrl && (
                        <a
                          href={app.proofOfWorkUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-[#b026ff] hover:underline"
                        >
                          Proof of Work
                        </a>
                      )}
                    </div>

                    <div className="text-xs text-white/40">
                      Applied: {new Date(app.createdAt).toLocaleString()}
                    </div>

                    {app.status === "PENDING" && (
                      <div className="flex gap-2 pt-4 border-t border-white/10">
                        <Button
                          onClick={() => handleApprove(app._id)}
                          disabled={processingId === app._id}
                          className="bg-green-500 hover:bg-green-600"
                        >
                          {processingId === app._id ? "Processing..." : "Approve"}
                        </Button>
                        <Button
                          onClick={() => handleReject(app._id)}
                          disabled={processingId === app._id}
                          variant="destructive"
                        >
                          {processingId === app._id ? "Processing..." : "Reject"}
                        </Button>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

