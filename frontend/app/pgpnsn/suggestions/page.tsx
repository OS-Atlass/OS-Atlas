"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { useAdminInactivity } from "@/hooks/useAdminInactivity"
import { fetchAdminSuggestions, updateSuggestionStatus } from "@/lib/api"
import { Card, CardContent } from "@/components/ui/card"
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
  ChevronLeft,
  ExternalLink,
  MessageSquare,
  Code,
  Link as LinkIcon,
  FileText,
} from "lucide-react"

interface Suggestion {
  _id: string
  organization: string
  organizationName: string
  suggestionType:
    | "add_technology"
    | "add_mentor_link"
    | "add_community_chat"
    | "update_description"
    | "add_other"
  suggestedValue: string
  additionalInfo?: string
  links?: { url: string; label: string }[]
  submittedBy: {
    username: string
    email: string
  }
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
  }, [adminToken, activeTab])

  const loadSuggestions = async () => {
    if (!adminToken) return
    try {
      setLoading(true)
      const data = await fetchAdminSuggestions(adminToken, activeTab)
      setSuggestions(data.suggestions)
    } catch (err) {
      console.error("Error loading suggestions:", err)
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
      loadSuggestions()
      alert(`Suggestion ${status} successfully`)
    } catch (err: unknown) {
      const errorMessage =
        err instanceof Error ? err.message : "Failed to update suggestion"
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

  if (loading && suggestions.length === 0) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#0A0416]">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#b026ff]"></div>
      </div>
    )
  }

  return (
    <div className="max-w-[1600px] mx-auto px-6 py-8">
      {/* Header */}
      <div className="mb-8 flex items-center justify-between">
        <div>
          <button
            onClick={() => router.push("/pgpnsn")}
            className="text-white/40 hover:text-white mb-4 flex items-center gap-2 text-sm transition-colors"
          >
            <ChevronLeft className="w-4 h-4" />
            Back to Dashboard
          </button>
          <h1 className="text-3xl font-bold text-white mb-2">
            Community Suggestions
          </h1>
          <p className="text-white/40">
            Review and manage suggestions from the community
          </p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-2 mb-6 border-b border-white/10 pb-1">
        {(["pending", "approved", "rejected"] as const).map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`px-4 py-2 text-sm font-medium transition-colors relative ${
              activeTab === tab
                ? "text-white"
                : "text-white/40 hover:text-white/60"
            }`}
          >
            {tab.charAt(0).toUpperCase() + tab.slice(1)}
            {activeTab === tab && (
              <div className="absolute bottom-[-5px] left-0 right-0 h-0.5 bg-[#b026ff]" />
            )}
          </button>
        ))}
      </div>

      {suggestions.length === 0 ? (
        <Card className="bg-[#1A1528]/60 backdrop-blur-xl border-white/5">
          <CardContent className="flex flex-col items-center justify-center py-12 text-center">
            <div className="w-16 h-16 rounded-full bg-white/5 flex items-center justify-center mb-4">
              <Check className="w-8 h-8 text-emerald-400" />
            </div>
            <h3 className="text-xl font-medium text-white mb-2">
              No {activeTab} suggestions
            </h3>
            <p className="text-white/40">
              There are no {activeTab} suggestions to display.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-6">
          {suggestions.map((suggestion) => (
            <Card
              key={suggestion._id}
              className="bg-[#1A1528]/60 backdrop-blur-xl border-white/5 overflow-hidden hover:border-white/10 transition-colors"
            >
              <CardContent className="p-6">
                <div className="flex flex-col md:flex-row gap-6">
                  {/* Info Section */}
                  <div className="flex-1 space-y-4">
                    <div className="flex items-start justify-between">
                      <div>
                        <div className="flex items-center gap-2 mb-2">
                          <Badge
                            variant="secondary"
                            className="bg-white/5 text-white/80 border-0 flex items-center gap-1.5"
                          >
                            {getIcon(suggestion.suggestionType)}
                            {getTypeLabel(suggestion.suggestionType)}
                          </Badge>
                          <span className="text-white/40 text-sm">for</span>
                          <span className="text-white font-medium">
                            {suggestion.organizationName}
                          </span>
                          {activeTab !== "pending" && (
                            <Badge
                              variant="outline"
                              className={`ml-2 border-0 ${
                                activeTab === "approved"
                                  ? "bg-emerald-500/10 text-emerald-400"
                                  : "bg-rose-500/10 text-rose-400"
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
                        <h3 className="text-lg font-medium text-white">
                          {suggestion.suggestedValue}
                        </h3>
                      </div>
                      <span className="text-xs text-white/40 whitespace-nowrap">
                        {new Date(suggestion.createdAt).toLocaleDateString()}
                      </span>
                    </div>

                    {suggestion.additionalInfo && (
                      <div className="bg-white/5 rounded-lg p-3 text-sm text-white/80">
                        <span className="text-white/40 block text-xs mb-1 uppercase tracking-wider">
                          Additional Info
                        </span>
                        {suggestion.additionalInfo}
                      </div>
                    )}

                    {suggestion.links && suggestion.links.length > 0 && (
                      <div className="flex flex-wrap gap-2">
                        {suggestion.links.map((link, i) => (
                          <a
                            key={i}
                            href={link.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex items-center gap-1.5 text-xs bg-[#b026ff]/10 text-[#b026ff] px-2 py-1 rounded-md hover:bg-[#b026ff]/20 transition-colors"
                          >
                            <ExternalLink className="w-3 h-3" />
                            {link.label}
                          </a>
                        ))}
                      </div>
                    )}

                    <div className="flex items-center gap-2 text-xs text-white/40">
                      <span>Submitted by:</span>
                      <span className="text-white/60">
                        {suggestion.submittedBy?.username || "Unknown User"}
                      </span>
                    </div>
                  </div>

                  {/* Actions Section - Only for Pending */}
                  {activeTab === "pending" && (
                    <div className="flex md:flex-col gap-2 justify-center border-t md:border-t-0 md:border-l border-white/5 pt-4 md:pt-0 md:pl-6 min-w-[140px]">
                      <Button
                        onClick={() => handleAction(suggestion._id, "approved")}
                        className="bg-emerald-500/10 text-emerald-400 hover:bg-emerald-500/20 border border-emerald-500/20 w-full justify-start"
                      >
                        <Check className="w-4 h-4 mr-2" />
                        Approve
                      </Button>
                      <Button
                        onClick={() => openEditDialog(suggestion)}
                        className="bg-blue-500/10 text-blue-400 hover:bg-blue-500/20 border border-blue-500/20 w-full justify-start"
                      >
                        <Edit className="w-4 h-4 mr-2" />
                        Edit & Approve
                      </Button>
                      <Button
                        onClick={() => handleAction(suggestion._id, "rejected")}
                        className="bg-rose-500/10 text-rose-400 hover:bg-rose-500/20 border border-rose-500/20 w-full justify-start"
                      >
                        <X className="w-4 h-4 mr-2" />
                        Decline
                      </Button>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Edit Dialog */}
      <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
        <DialogContent className="bg-[#1A1528]/90 backdrop-blur-xl border-white/10 text-white sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>Edit & Approve Suggestion</DialogTitle>
            <DialogDescription className="text-white/40">
              Modify the suggestion before approving it. Changes will be
              reflected on the organization page.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            <div>
              <label className="text-sm text-white/60 mb-1 block">
                Suggested Value
              </label>
              {selectedSuggestion?.suggestionType === "update_description" ? (
                <Textarea
                  value={editForm.suggestedValue}
                  onChange={(e) =>
                    setEditForm({ ...editForm, suggestedValue: e.target.value })
                  }
                  className="bg-white/5 border-white/10 text-white min-h-[100px] focus:border-[#b026ff]/50"
                />
              ) : (
                <Input
                  value={editForm.suggestedValue}
                  onChange={(e) =>
                    setEditForm({ ...editForm, suggestedValue: e.target.value })
                  }
                  className="bg-white/5 border-white/10 text-white focus:border-[#b026ff]/50"
                />
              )}
            </div>

            <div>
              <label className="text-sm text-white/60 mb-1 block">
                Additional Info (Internal)
              </label>
              <Textarea
                value={editForm.additionalInfo}
                onChange={(e) =>
                  setEditForm({ ...editForm, additionalInfo: e.target.value })
                }
                className="bg-white/5 border-white/10 text-white focus:border-[#b026ff]/50"
              />
            </div>

            <div>
              <label className="text-sm text-white/60 mb-1 block">
                Review Notes (Optional)
              </label>
              <Input
                value={editForm.reviewNotes}
                onChange={(e) =>
                  setEditForm({ ...editForm, reviewNotes: e.target.value })
                }
                placeholder="Reason for modification..."
                className="bg-white/5 border-white/10 text-white focus:border-[#b026ff]/50"
              />
            </div>
          </div>

          <div className="flex gap-2 justify-end">
            <Button
              variant="outline"
              onClick={() => setEditDialogOpen(false)}
              className="border-white/10 text-white hover:bg-white/5 bg-transparent"
            >
              Cancel
            </Button>
            <Button
              onClick={() =>
                selectedSuggestion &&
                handleAction(selectedSuggestion._id, "approved", editForm)
              }
              className="bg-[#b026ff] hover:bg-[#b026ff]/90 text-white"
            >
              Approve Changes
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
