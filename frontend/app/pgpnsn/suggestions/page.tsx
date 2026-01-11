"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { useAdminInactivity } from "@/hooks/useAdminInactivity"
import {
  fetchAdminSuggestions,
  updateSuggestionStatus,
  fetchAdminShowcaseProjects,
  AuthError,
} from "@/lib/api"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import {
  Check,
  X,
  Edit,
  ExternalLink,
  MessageSquare,
  Code,
  Link as LinkIcon,
  FileText,
  Settings,
  Github,
} from "lucide-react"
import { AdminSidebar } from "@/components/admin/AdminSidebar"
import { CompassLoader } from "@/components/ui/compass-loader"

interface Suggestion {
  _id: string
  organization: string
  organizationName: string
  suggestionType:
    | "add_technology"
    | "add_mentor_link"
    | "add_community_chat"
    | "update_description"
    | "add_logo"
    | "update_github_link"
    | "add_other"
  suggestedValue: string
  additionalInfo?: string
  links?: { url: string; label: string }[]
  submittedBy?: {
    username: string
    email?: string
    avatar?: string
    _id?: string
  }
  status: "pending" | "approved" | "rejected"
  createdAt: string
}

export default function AdminSuggestionsPage() {
  const router = useRouter()
  const [suggestions, setSuggestions] = useState<Suggestion[]>([])
  const [loading, setLoading] = useState(true)
  const [adminToken, setAdminToken] = useState<string | null>(null)
  const [selectedSuggestion, setSelectedSuggestion] =
    useState<Suggestion | null>(null)
  const [editDialogOpen, setEditDialogOpen] = useState(false)
  const [editForm, setEditForm] = useState({
    suggestedValue: "",
    additionalInfo: "",
    reviewNotes: "",
  })

  const [activeTab, setActiveTab] = useState<
    "pending" | "approved" | "rejected"
  >("pending")
  const [pendingCount, setPendingCount] = useState(0)
  const [pendingShowcaseCount, setPendingShowcaseCount] = useState(0)

  // Monitor inactivity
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
    loadSuggestions()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [adminToken])

  // Helper function to check if error is an auth error
  const isAuthError = (err: unknown): boolean => {
    interface ErrorWithStatus extends Error {
      status?: number
      statusCode?: number
    }
    const errorWithStatus = err as ErrorWithStatus
    const errorMessage = err instanceof Error ? err.message : "Unknown error"
    return (
      err instanceof AuthError ||
      (err instanceof Error &&
        typeof errorWithStatus.status === "number" &&
        (errorWithStatus.status === 401 || errorWithStatus.status === 403)) ||
      (err instanceof Error &&
        typeof errorWithStatus.statusCode === "number" &&
        (errorWithStatus.statusCode === 401 ||
          errorWithStatus.statusCode === 403)) ||
      errorMessage.toLowerCase().includes("access denied") ||
      errorMessage.toLowerCase().includes("unauthorized") ||
      errorMessage.includes("401") ||
      errorMessage.includes("403")
    )
  }

  const loadSuggestions = async () => {
    if (!adminToken) return
    try {
      setLoading(true)
      // Fetch all suggestions (pending, approved, rejected) to filter client-side
      const [pendingData, approvedData, rejectedData, showcaseData] =
        await Promise.all([
          fetchAdminSuggestions(adminToken, "pending").catch((err) => {
            // Handle auth errors
            const errorMessage =
              err instanceof Error ? err.message : "Failed to fetch suggestions"

            if (isAuthError(err)) {
              localStorage.removeItem("admin_token")
              localStorage.removeItem("admin_user")
              router.push("/pgpnsn/login")
              throw err // Re-throw to stop execution
            }
            console.warn("Error fetching pending suggestions:", errorMessage)
            return { suggestions: [] }
          }),
          fetchAdminSuggestions(adminToken, "approved").catch((err) => {
            const errorMessage =
              err instanceof Error ? err.message : "Failed to fetch suggestions"

            if (isAuthError(err)) {
              localStorage.removeItem("admin_token")
              localStorage.removeItem("admin_user")
              router.push("/pgpnsn/login")
              throw err
            }
            console.warn("Error fetching approved suggestions:", errorMessage)
            return { suggestions: [] }
          }),
          fetchAdminSuggestions(adminToken, "rejected").catch((err) => {
            const errorMessage =
              err instanceof Error ? err.message : "Failed to fetch suggestions"

            if (isAuthError(err)) {
              localStorage.removeItem("admin_token")
              localStorage.removeItem("admin_user")
              router.push("/pgpnsn/login")
              throw err
            }
            console.warn("Error fetching rejected suggestions:", errorMessage)
            return { suggestions: [] }
          }),
          fetchAdminShowcaseProjects(adminToken).catch((err) => {
            const errorMessage =
              err instanceof Error ? err.message : "Failed to fetch projects"

            if (isAuthError(err)) {
              localStorage.removeItem("admin_token")
              localStorage.removeItem("admin_user")
              router.push("/pgpnsn/login")
              throw err
            }
            console.warn("Error fetching showcase projects:", errorMessage)
            return { projects: [] }
          }),
        ])
      // Combine all suggestions and transform to Suggestion format
      const allSuggestions: Suggestion[] = [
        ...pendingData.suggestions,
        ...approvedData.suggestions,
        ...rejectedData.suggestions,
      ].map((suggestion) => ({
        ...suggestion,
        submittedBy: suggestion.submittedBy
          ? {
              username: suggestion.submittedBy.username,
              avatar: suggestion.submittedBy.avatar,
              _id: suggestion.submittedBy._id,
            }
          : undefined,
      }))
      setSuggestions(allSuggestions)
      setPendingCount(pendingData.suggestions.length)
      // Count only pending projects (new submissions, not revisions)
      const pendingProjects = showcaseData.projects.filter(
        (p: { status: string; revisionCount?: number }) =>
          p.status === "pending" && (p.revisionCount || 0) === 0
      )
      setPendingShowcaseCount(pendingProjects.length)
    } catch (err: unknown) {
      const errorMessage =
        err instanceof Error ? err.message : "Failed to load suggestions"

      if (isAuthError(err)) {
        localStorage.removeItem("admin_token")
        localStorage.removeItem("admin_user")
        router.push("/pgpnsn/login")
        return // Return early if auth error
      }
      console.warn("Error loading suggestions:", errorMessage)
    } finally {
      setLoading(false)
    }
  }

  const handleAction = async (
    id: string,
    status: "approved" | "rejected",
    data?: {
      reviewNotes?: string
      suggestedValue?: string
      additionalInfo?: string
      links?: Array<{ url: string; label: string }>
    }
  ) => {
    if (!adminToken) return
    try {
      await updateSuggestionStatus(adminToken, id, {
        status,
        ...data,
      })
      setEditDialogOpen(false)
      await loadSuggestions()
      alert(`Suggestion ${status} successfully`)
    } catch (err: unknown) {
      const errorMessage =
        err instanceof Error ? err.message : "Failed to update suggestion"

      if (isAuthError(err)) {
        localStorage.removeItem("admin_token")
        localStorage.removeItem("admin_user")
        router.push("/pgpnsn/login")
        return
      }
      alert(errorMessage)
    }
  }

  const openEditDialog = (suggestion: Suggestion) => {
    setSelectedSuggestion(suggestion)
    setEditForm({
      suggestedValue: suggestion.suggestedValue,
      additionalInfo: suggestion.additionalInfo || "",
      reviewNotes: "",
    })
    setEditDialogOpen(true)
  }

  const getIcon = (type: string) => {
    switch (type) {
      case "add_technology":
        return <Code className="w-4 h-4 text-blue-400" />
      case "add_mentor_link":
        return <LinkIcon className="w-4 h-4 text-purple-400" />
      case "add_community_chat":
        return <MessageSquare className="w-4 h-4 text-green-400" />
      case "update_description":
        return <FileText className="w-4 h-4 text-orange-400" />
      case "add_logo":
        return <Edit className="w-4 h-4 text-yellow-400" />
      case "update_github_link":
        return <Github className="w-4 h-4 text-white" />
      default:
        return <Edit className="w-4 h-4 text-gray-400" />
    }
  }

  const getTypeLabel = (type: string) => {
    return type
      .split("_")
      .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
      .join(" ")
  }

  return (
    <div className="flex min-h-screen bg-[#0A0416]">
      <AdminSidebar
        pendingCount={pendingCount}
        pendingShowcaseCount={pendingShowcaseCount}
      />

      <div className="flex-1 overflow-auto ml-64">
        {loading && suggestions.length === 0 ? (
          <div className="min-h-screen flex items-center justify-center">
            <CompassLoader size={48} />
          </div>
        ) : (
          <div className="max-w-[1600px] mx-auto px-6 py-8">
            {/* Header */}
            <div className="mb-8 pb-6 border-b border-white/5">
              <div className="flex items-center justify-between">
                <div>
                  <h1 className="text-3xl font-bold bg-gradient-to-r from-white to-white/60 bg-clip-text text-transparent mb-2">
                    Community Suggestions
                  </h1>
                  <p className="text-white/50 text-sm">
                    Review and manage suggestions from the community
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => router.push("/pgpnsn/settings")}
                  aria-label="Open settings"
                  className="p-2.5 rounded-xl bg-gradient-to-br from-white/5 to-white/[0.02] border border-white/10 text-white/60 hover:text-white hover:bg-white/10 transition-all"
                >
                  <Settings className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Tabs */}
            <div className="flex items-center gap-1 mt-8 mb-6 p-1 bg-white/5 rounded-xl border border-white/10 backdrop-blur-sm">
              {(["pending", "approved", "rejected"] as const).map((tab) => (
                <button
                  key={tab}
                  onClick={() => setActiveTab(tab)}
                  className={`relative flex-1 px-4 py-2.5 text-sm font-semibold transition-all duration-200 rounded-lg ${
                    activeTab === tab
                      ? "text-white bg-gradient-to-r from-[#b026ff]/20 to-[#26efff]/20 shadow-lg shadow-[#b026ff]/10"
                      : "text-white/50 hover:text-white/80 hover:bg-white/5"
                  }`}
                >
                  {tab.charAt(0).toUpperCase() + tab.slice(1)}
                  {activeTab === tab && (
                    <div className="absolute inset-0 rounded-lg bg-gradient-to-r from-[#b026ff]/10 to-[#26efff]/10 border border-[#b026ff]/20" />
                  )}
                </button>
              ))}
            </div>

            {suggestions.filter((s) => {
              if (activeTab === "pending") return s.status === "pending"
              if (activeTab === "approved") return s.status === "approved"
              if (activeTab === "rejected") return s.status === "rejected"
              return false
            }).length === 0 ? (
              <div className="mt-12 flex flex-col items-center justify-center py-20 px-6">
                <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-white/10 to-white/5 flex items-center justify-center mb-6 border border-white/10 backdrop-blur-xl">
                  <Check className="w-10 h-10 text-emerald-400" />
                </div>
                <h3 className="text-2xl font-bold text-white mb-2">
                  No {activeTab} suggestions
                </h3>
                <p className="text-white/50 text-sm max-w-md text-center">
                  There are no {activeTab} suggestions to display at this time.
                </p>
              </div>
            ) : (
              <div className="grid gap-4 mt-6">
                {suggestions
                  .filter((s) => {
                    if (activeTab === "pending") return s.status === "pending"
                    if (activeTab === "approved") return s.status === "approved"
                    if (activeTab === "rejected") return s.status === "rejected"
                    return false
                  })
                  .map((suggestion) => (
                    <div
                      key={suggestion._id}
                      className="group relative bg-gradient-to-br from-[#1A1528]/80 to-[#1A1528]/40 backdrop-blur-xl border border-white/10 rounded-2xl overflow-hidden hover:border-white/20 hover:shadow-xl hover:shadow-[#b026ff]/5 transition-all duration-300"
                    >
                      <div className="absolute inset-0 bg-gradient-to-br from-[#b026ff]/5 via-transparent to-[#26efff]/5 opacity-0 group-hover:opacity-100 transition-opacity duration-300" />

                      <div className="relative p-6">
                        <div className="flex flex-col lg:flex-row gap-6">
                          {/* Info Section */}
                          <div className="flex-1 space-y-4">
                            <div className="flex items-start justify-between gap-4">
                              <div className="flex-1">
                                <div className="flex items-center flex-wrap gap-2 mb-3">
                                  <Badge
                                    variant="secondary"
                                    className="bg-gradient-to-r from-white/10 to-white/5 text-white border border-white/10 flex items-center gap-1.5 px-3 py-1 rounded-lg backdrop-blur-sm"
                                  >
                                    {getIcon(suggestion.suggestionType)}
                                    <span className="font-medium">
                                      {getTypeLabel(suggestion.suggestionType)}
                                    </span>
                                  </Badge>
                                  <span className="text-white/30 text-sm">
                                    •
                                  </span>
                                  <span className="text-white/60 text-sm font-medium">
                                    {suggestion.organizationName}
                                  </span>
                                  {activeTab !== "pending" && (
                                    <Badge
                                      variant="outline"
                                      className={`ml-auto border ${
                                        activeTab === "approved"
                                          ? "bg-emerald-500/20 text-emerald-300 border-emerald-500/30"
                                          : "bg-rose-500/20 text-rose-300 border-rose-500/30"
                                      }`}
                                    >
                                      {activeTab === "approved" ? (
                                        <Check className="w-3 h-3 mr-1" />
                                      ) : (
                                        <X className="w-3 h-3 mr-1" />
                                      )}
                                      {activeTab.charAt(0).toUpperCase() +
                                        activeTab.slice(1)}
                                    </Badge>
                                  )}
                                </div>
                                <h3 className="text-xl font-bold text-white mb-1 leading-tight">
                                  {suggestion.suggestedValue}
                                </h3>
                              </div>
                              <div className="flex flex-col items-end gap-1">
                                <span className="text-xs text-white/40 font-medium whitespace-nowrap">
                                  {new Date(
                                    suggestion.createdAt
                                  ).toLocaleDateString("en-US", {
                                    month: "short",
                                    day: "numeric",
                                    year: "numeric",
                                  })}
                                </span>
                              </div>
                            </div>

                            {suggestion.additionalInfo && (
                              <div className="bg-gradient-to-br from-white/10 to-white/5 rounded-xl p-4 border border-white/10 backdrop-blur-sm">
                                <span className="text-white/50 block text-xs font-semibold mb-2 uppercase tracking-wider">
                                  Additional Info
                                </span>
                                <p className="text-sm text-white/90 leading-relaxed">
                                  {suggestion.additionalInfo}
                                </p>
                              </div>
                            )}

                            {suggestion.links &&
                              suggestion.links.length > 0 && (
                                <div className="flex flex-wrap gap-2">
                                  {suggestion.links.map((link, i) => (
                                    <a
                                      key={i}
                                      href={link.url}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="group/link flex items-center gap-1.5 text-xs bg-gradient-to-r from-[#b026ff]/20 to-[#26efff]/20 text-[#b026ff] px-3 py-1.5 rounded-lg border border-[#b026ff]/30 hover:from-[#b026ff]/30 hover:to-[#26efff]/30 hover:border-[#b026ff]/50 transition-all duration-200"
                                    >
                                      <ExternalLink className="w-3 h-3 group-hover/link:translate-x-0.5 transition-transform" />
                                      {link.label}
                                    </a>
                                  ))}
                                </div>
                              )}

                            <div className="flex items-center gap-2 pt-2 border-t border-white/5">
                              <div className="w-6 h-6 rounded-full bg-gradient-to-br from-[#b026ff] to-[#26efff] flex items-center justify-center text-white text-xs font-bold">
                                {(suggestion.submittedBy?.username ||
                                  "U")[0].toUpperCase()}
                              </div>
                              <div className="flex flex-col">
                                <span className="text-xs text-white/40">
                                  Submitted by
                                </span>
                                <span className="text-sm text-white/80 font-medium">
                                  {suggestion.submittedBy?.username ||
                                    "Unknown User"}
                                </span>
                              </div>
                            </div>
                          </div>

                          {/* Actions Section - Only for Pending */}
                          {activeTab === "pending" && (
                            <div className="flex lg:flex-col gap-2.5 justify-center border-t lg:border-t-0 lg:border-l border-white/10 pt-4 lg:pt-0 lg:pl-6 min-w-[160px]">
                              <Button
                                onClick={() =>
                                  handleAction(suggestion._id, "approved")
                                }
                                className="bg-gradient-to-r from-emerald-500/20 to-emerald-600/20 text-emerald-300 hover:from-emerald-500/30 hover:to-emerald-600/30 border border-emerald-500/30 w-full justify-center lg:justify-start font-medium shadow-lg shadow-emerald-500/10 hover:shadow-emerald-500/20 transition-all duration-200"
                              >
                                <Check className="w-4 h-4 mr-2" />
                                Approve
                              </Button>
                              <Button
                                onClick={() => openEditDialog(suggestion)}
                                className="bg-gradient-to-r from-blue-500/20 to-blue-600/20 text-blue-300 hover:from-blue-500/30 hover:to-blue-600/30 border border-blue-500/30 w-full justify-center lg:justify-start font-medium shadow-lg shadow-blue-500/10 hover:shadow-blue-500/20 transition-all duration-200"
                              >
                                <Edit className="w-4 h-4 mr-2" />
                                Edit & Approve
                              </Button>
                              <Button
                                onClick={() =>
                                  handleAction(suggestion._id, "rejected")
                                }
                                className="bg-gradient-to-r from-rose-500/20 to-rose-600/20 text-rose-300 hover:from-rose-500/30 hover:to-rose-600/30 border border-rose-500/30 w-full justify-center lg:justify-start font-medium shadow-lg shadow-rose-500/10 hover:shadow-rose-500/20 transition-all duration-200"
                              >
                                <X className="w-4 h-4 mr-2" />
                                Decline
                              </Button>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
              </div>
            )}

            {/* Edit Dialog */}
            <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
              <DialogContent className="bg-gradient-to-br from-[#1A1528]/95 to-[#1A1528]/90 backdrop-blur-2xl border-white/20 text-white sm:max-w-[550px] shadow-2xl shadow-[#b026ff]/10">
                <DialogHeader>
                  <DialogTitle className="text-2xl font-bold bg-gradient-to-r from-white to-white/80 bg-clip-text text-transparent">
                    Edit & Approve Suggestion
                  </DialogTitle>
                  <DialogDescription className="text-white/50 text-sm mt-2">
                    Modify the suggestion before approving it. Changes will be
                    reflected on the organization page.
                  </DialogDescription>
                </DialogHeader>

                <div className="space-y-5 py-6">
                  <div>
                    <label className="text-sm font-semibold text-white/80 mb-2 block">
                      Suggested Value
                    </label>
                    {selectedSuggestion?.suggestionType ===
                    "update_description" ? (
                      <Textarea
                        value={editForm.suggestedValue}
                        onChange={(e) =>
                          setEditForm({
                            ...editForm,
                            suggestedValue: e.target.value,
                          })
                        }
                        className="bg-white/5 border-white/10 text-white min-h-[120px] focus:border-[#b026ff]/50 focus:ring-2 focus:ring-[#b026ff]/20 rounded-xl transition-all"
                      />
                    ) : (
                      <Input
                        value={editForm.suggestedValue}
                        onChange={(e) =>
                          setEditForm({
                            ...editForm,
                            suggestedValue: e.target.value,
                          })
                        }
                        className="bg-white/5 border-white/10 text-white focus:border-[#b026ff]/50 focus:ring-2 focus:ring-[#b026ff]/20 rounded-xl h-11 transition-all"
                      />
                    )}
                  </div>

                  <div>
                    <label className="text-sm font-semibold text-white/80 mb-2 block">
                      Additional Info (Internal)
                    </label>
                    <Textarea
                      value={editForm.additionalInfo}
                      onChange={(e) =>
                        setEditForm({
                          ...editForm,
                          additionalInfo: e.target.value,
                        })
                      }
                      className="bg-white/5 border-white/10 text-white focus:border-[#b026ff]/50 focus:ring-2 focus:ring-[#b026ff]/20 rounded-xl min-h-[100px] transition-all"
                    />
                  </div>

                  <div>
                    <label className="text-sm font-semibold text-white/80 mb-2 block">
                      Review Notes{" "}
                      <span className="text-white/40 font-normal">
                        (Optional)
                      </span>
                    </label>
                    <Input
                      value={editForm.reviewNotes}
                      onChange={(e) =>
                        setEditForm({
                          ...editForm,
                          reviewNotes: e.target.value,
                        })
                      }
                      placeholder="Reason for modification..."
                      className="bg-white/5 border-white/10 text-white focus:border-[#b026ff]/50 focus:ring-2 focus:ring-[#b026ff]/20 rounded-xl h-11 transition-all placeholder:text-white/30"
                    />
                  </div>
                </div>

                <div className="flex gap-3 justify-end pt-4 border-t border-white/10">
                  <Button
                    variant="outline"
                    onClick={() => setEditDialogOpen(false)}
                    className="border-white/20 text-white/80 hover:bg-white/10 hover:text-white bg-transparent rounded-xl px-6"
                  >
                    Cancel
                  </Button>
                  <Button
                    onClick={() =>
                      selectedSuggestion &&
                      handleAction(selectedSuggestion._id, "approved", editForm)
                    }
                    className="bg-gradient-to-r from-[#b026ff] to-[#26efff] hover:from-[#b026ff]/90 hover:to-[#26efff]/90 text-white font-semibold rounded-xl px-6 shadow-lg shadow-[#b026ff]/30 hover:shadow-[#b026ff]/40 transition-all duration-200"
                  >
                    Approve Changes
                  </Button>
                </div>
              </DialogContent>
            </Dialog>
          </div>
        )}
      </div>
    </div>
  )
}
