"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { fetchAdminOrganizations } from "@/lib/api"
import { useAdminInactivity } from "@/hooks/useAdminInactivity"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { Search, ChevronLeft, ChevronRight } from "lucide-react"
import Image from "next/image"

interface Organization {
  _id: string
  name: string
  description?: string
  image_url?: string
  category?: string
  participation?: Array<{ program: string }>
  technologies?: string[]
  url?: string
}

export default function AdminOrganizationsPage() {
  const router = useRouter()
  const [organizations, setOrganizations] = useState<Organization[]>([])
  const [loading, setLoading] = useState(true)
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [search, setSearch] = useState("")
  const [adminToken, setAdminToken] = useState<string | null>(null)

  // Monitor inactivity - logout after 10 seconds of no activity
  useAdminInactivity()

  useEffect(() => {
    const token = localStorage.getItem("admin_token")
    if (!token) {
      router.push("/pgpnsn/login")
      return
    }
    setAdminToken(token)
  }, [router])

  useEffect(() => {
    if (!adminToken) return
    loadOrganizations()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [adminToken, page, search])

  const loadOrganizations = async () => {
    if (!adminToken) return
    try {
      setLoading(true)
      const data = await fetchAdminOrganizations(
        adminToken,
        page,
        50,
        search || undefined
      )
      setOrganizations(data.organizations || [])
      setTotalPages(data.pagination?.pages || 1)
    } catch (err: unknown) {
      console.error("Error loading organizations:", err)
      const errorMessage =
        err instanceof Error ? err.message : "Failed to load organizations"
      if (
        errorMessage.includes("Access denied") ||
        errorMessage.includes("403") ||
        errorMessage.includes("401")
      ) {
        localStorage.removeItem("admin_token")
        localStorage.removeItem("admin_user")
        router.push("/pgpnsn/login")
      }
    } finally {
      setLoading(false)
    }
  }

  if (loading && organizations.length === 0) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-b from-[#0A0416] via-[#1A0B2E] to-[#0A0416]">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-500 mx-auto mb-4"></div>
          <p className="text-gray-400">Loading organizations...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#0A0416] via-[#1A0B2E] to-[#0A0416] p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-6">
          <button
            onClick={() => router.push("/pgpnsn")}
            className="text-purple-400 hover:text-purple-300 mb-2 flex items-center gap-2"
          >
            <ChevronLeft className="w-4 h-4" />
            Back to Admin Dashboard
          </button>
          <h1 className="text-4xl font-bold text-white mb-2">
            Organization Management
          </h1>
          <p className="text-gray-400">View all organizations</p>
        </div>

        {/* Search */}
        <Card className="backdrop-blur-3xl bg-gradient-to-b from-white/10 to-black/20 border-white/10 shadow-2xl mb-6">
          <CardContent className="p-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
              <Input
                placeholder="Search organizations..."
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value)
                  setPage(1)
                }}
                className="pl-10 bg-white/5 border-white/10 text-white"
              />
            </div>
          </CardContent>
        </Card>

        {/* Organizations Table */}
        <Card className="backdrop-blur-3xl bg-gradient-to-b from-white/10 to-black/20 border-white/10 shadow-2xl">
          <CardHeader>
            <CardTitle className="text-white">Organizations</CardTitle>
            <CardDescription className="text-gray-400">
              {organizations.length} organization(s) found
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="border-white/10">
                    <TableHead className="text-gray-300">
                      Organization
                    </TableHead>
                    <TableHead className="text-gray-300">Category</TableHead>
                    <TableHead className="text-gray-300">Programs</TableHead>
                    <TableHead className="text-gray-300">
                      Technologies
                    </TableHead>
                    <TableHead className="text-gray-300">URL</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {organizations.map((org) => (
                    <TableRow key={org._id} className="border-white/10">
                      <TableCell>
                        <div className="flex items-center gap-3">
                          {org.image_url && (
                            <div className="relative w-10 h-10 rounded overflow-hidden">
                              <Image
                                src={org.image_url}
                                alt={org.name}
                                fill
                                className="object-cover"
                                unoptimized
                              />
                            </div>
                          )}
                          <div>
                            <div className="text-white font-medium">
                              {org.name}
                            </div>
                            {org.description && (
                              <div className="text-sm text-gray-400 line-clamp-1">
                                {org.description}
                              </div>
                            )}
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge className="bg-purple-500/20 text-purple-300">
                          {org.category || "N/A"}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <div className="flex flex-wrap gap-1">
                          {org.participation?.map(
                            (p: { program: string }, idx: number) => (
                              <Badge
                                key={idx}
                                className="bg-blue-500/20 text-blue-300 text-xs"
                              >
                                {p.program}
                              </Badge>
                            )
                          )}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex flex-wrap gap-1 max-w-xs">
                          {org.technologies
                            ?.slice(0, 3)
                            .map((tech: string, idx: number) => (
                              <Badge
                                key={idx}
                                className="bg-green-500/20 text-green-300 text-xs"
                              >
                                {tech}
                              </Badge>
                            ))}
                          {org.technologies && org.technologies.length > 3 && (
                            <Badge className="bg-gray-500/20 text-gray-300 text-xs">
                              +{org.technologies.length - 3}
                            </Badge>
                          )}
                        </div>
                      </TableCell>
                      <TableCell>
                        {org.url ? (
                          <a
                            href={org.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-purple-400 hover:text-purple-300 text-sm"
                          >
                            Visit
                          </a>
                        ) : (
                          <span className="text-gray-500 text-sm">N/A</span>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>

            {/* Pagination */}
            <div className="flex items-center justify-between mt-4">
              <p className="text-gray-400 text-sm">
                Page {page} of {totalPages}
              </p>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={page === 1}
                  className="border-white/10 text-white"
                >
                  <ChevronLeft className="w-4 h-4" />
                </Button>
                <Button
                  variant="outline"
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  disabled={page === totalPages}
                  className="border-white/10 text-white"
                >
                  <ChevronRight className="w-4 h-4" />
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
