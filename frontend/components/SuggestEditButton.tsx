"use client"

import { useState } from "react"
import { createPortal } from "react-dom"
import Image from "next/image"
import { useAuth } from "@/contexts/AuthContext"
import { Edit, X, Check, ChevronDown } from "lucide-react"
import { submitCommunitySuggestion } from "@/lib/api"
import { Organization } from "@/lib/api"
import { cn } from "@/lib/utils"

interface SuggestEditButtonProps {
  organization: Organization
  organizationName?: string // Optional fallback
}

export default function SuggestEditButton({
  organization,
  organizationName,
}: SuggestEditButtonProps) {
  const { user, token } = useAuth()
  const [showForm, setShowForm] = useState(false)
  const [formData, setFormData] = useState({
    suggestionType: "add_technology" as
      | "add_technology"
      | "add_mentor_link"
      | "add_community_chat"
      | "update_description"
      | "add_logo"
      | "add_other",
    suggestedValue: "",
    additionalInfo: "",
    linkUrl: "",
    linkLabel: "",
  })
  const [logoPreview, setLogoPreview] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!token || !user) {
      alert("Please log in to submit a suggestion")
      return
    }

    try {
      setSubmitting(true)
      const suggestion: {
        organization: string
        organizationName: string
        suggestionType:
        | "add_technology"
        | "add_mentor_link"
        | "add_community_chat"
        | "update_description"
        | "add_logo"
        | "add_other"
        suggestedValue: string
        additionalInfo?: string
        links?: Array<{ url: string; label: string }>
      } = {
        organization: organization.slug,
        organizationName: organizationName || organization.name,
        suggestionType: formData.suggestionType,
        suggestedValue: formData.suggestedValue || "",
        additionalInfo: formData.additionalInfo,
      }

      if (formData.linkUrl && formData.linkLabel) {
        suggestion.links = [
          { url: formData.linkUrl, label: formData.linkLabel },
        ]
      }

      await submitCommunitySuggestion(token, suggestion)
      alert(
        "Suggestion submitted successfully! It will be reviewed by moderators."
      )
      setShowForm(false)
      setFormData({
        suggestionType: "add_technology",
        suggestedValue: "",
        additionalInfo: "",
        linkUrl: "",
        linkLabel: "",
      })
      setLogoPreview(null)
    } catch (err) {
      alert(err instanceof Error ? err.message : "Failed to submit suggestion")
    } finally {
      setSubmitting(false)
    }
  }

  if (!user) {
    return null // Don't show button if user is not logged in
  }

  const modalContent = showForm && (
    <div
      className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
      style={{ zIndex: 99999 }}
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          setShowForm(false)
        }
      }}
    >
      <div
        className="bg-black/90 backdrop-blur-2xl border border-zinc-800 rounded-3xl p-6 max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-2xl relative"
        style={{ zIndex: 100000 }}
      >
        {/* Ambient Glow */}
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full h-20 bg-cyan-500/10 blur-[50px] pointer-events-none" />

        <div className="flex items-center justify-between mb-8 relative z-10">
          <div>
            <h2 className="text-2xl font-black text-white tracking-tight">Suggest an Edit</h2>
            <p className="text-zinc-400 text-sm mt-1">Help us improve {organizationName || organization.name}</p>
          </div>
          <button
            onClick={() => setShowForm(false)}
            className="text-zinc-500 hover:text-white transition-colors p-2 hover:bg-zinc-900 rounded-full"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6 relative z-10">
          <div className="space-y-2">
            <label className="text-sm font-bold text-zinc-300 uppercase tracking-wider">
              Suggestion Type
            </label>
            <div className="relative">
              <select
                value={formData.suggestionType}
                onChange={(e) => {
                  const newType = e.target.value as typeof formData.suggestionType
                  setFormData({
                    ...formData,
                    suggestionType: newType,
                    suggestedValue: "",
                    linkUrl: "",
                    linkLabel: "",
                  })
                  if (newType !== "add_logo") {
                    setLogoPreview(null)
                  }
                }}
                className="w-full px-4 py-3 bg-zinc-900/50 border border-zinc-800 rounded-xl text-white appearance-none focus:outline-none focus:ring-2 focus:ring-cyan-500/50 focus:border-cyan-500/50 transition-all font-medium"
              >
                <option value="add_technology">Add Technology</option>
                <option value="add_mentor_link">Add Mentor Link</option>
                <option value="add_community_chat">Add Community Chat</option>
                <option value="update_description">Update Description</option>
                <option value="add_logo">Add/Update Logo</option>
                <option value="add_other">Other</option>
              </select>
              <ChevronDown className="absolute right-4 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500 pointer-events-none" />
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-bold text-zinc-300 uppercase tracking-wider">
              {formData.suggestionType === "add_technology" && "Technology Name"}
              {formData.suggestionType === "add_mentor_link" && "Mentor Link URL"}
              {formData.suggestionType === "add_community_chat" && "Community Chat Link"}
              {formData.suggestionType === "update_description" && "Updated Description"}
              {formData.suggestionType === "add_logo" && "Logo Image URL"}
              {formData.suggestionType === "add_other" && "Suggestion"} <span className="text-cyan-500">*</span>
            </label>

            {formData.suggestionType === "update_description" ? (
              <textarea
                value={formData.suggestedValue}
                onChange={(e) => setFormData({ ...formData, suggestedValue: e.target.value })}
                rows={4}
                className="w-full px-4 py-3 bg-zinc-900/50 border border-zinc-800 rounded-xl text-white placeholder:text-zinc-600 focus:outline-none focus:ring-2 focus:ring-cyan-500/50 focus:border-cyan-500/50 transition-all resize-none font-medium"
                placeholder="Enter updated description..."
                required
              />
            ) : (
              <input
                type={formData.suggestionType === "add_logo" || formData.suggestionType.includes("link") || formData.suggestionType.includes("chat") ? "url" : "text"}
                value={formData.suggestedValue}
                onChange={(e) => {
                  setFormData({ ...formData, suggestedValue: e.target.value })
                  if (formData.suggestionType === "add_logo") {
                    setLogoPreview(e.target.value)
                  }
                }}
                className="w-full px-4 py-3 bg-zinc-900/50 border border-zinc-800 rounded-xl text-white placeholder:text-zinc-600 focus:outline-none focus:ring-2 focus:ring-cyan-500/50 focus:border-cyan-500/50 transition-all font-medium"
                placeholder={
                  formData.suggestionType === "add_technology"
                    ? "e.g., React, Python, Docker"
                    : formData.suggestionType === "add_logo"
                      ? "https://example.com/logo.png"
                      : "Enter value..."
                }
                required
              />
            )}

            {/* Logo Preview */}
            {formData.suggestionType === "add_logo" && logoPreview && (
              <div className="mt-4 p-4 bg-zinc-900/50 border border-zinc-800 rounded-xl flex items-center gap-4">
                <div className="w-16 h-16 bg-black border border-zinc-800 rounded-lg flex items-center justify-center overflow-hidden shrink-0">
                  <Image
                    src={logoPreview}
                    alt="Preview"
                    width={64}
                    height={64}
                    className="object-contain p-1"
                    unoptimized
                    onError={(e) => {
                      e.currentTarget.style.display = "none"
                      e.currentTarget.parentElement?.classList.add("bg-red-500/10", "border-red-500/20")
                    }}
                  />
                </div>
                <div>
                  <p className="text-sm font-bold text-white">Logo Preview</p>
                  <p className="text-xs text-zinc-500 mt-0.5">This image will replace the current logo.</p>
                </div>
              </div>
            )}
          </div>

          {(formData.suggestionType === "add_mentor_link" ||
            formData.suggestionType === "add_community_chat") && (
              <>
                <div className="space-y-2">
                  <label className="text-sm font-bold text-zinc-300 uppercase tracking-wider">
                    Link URL <span className="text-cyan-500">*</span>
                  </label>
                  <input
                    type="url"
                    value={formData.linkUrl}
                    onChange={(e) =>
                      setFormData({ ...formData, linkUrl: e.target.value })
                    }
                    placeholder="https://..."
                    className="w-full px-4 py-3 bg-zinc-900/50 border border-zinc-800 rounded-xl text-white placeholder:text-zinc-600 focus:outline-none focus:ring-2 focus:ring-cyan-500/50 focus:border-cyan-500/50 transition-all font-medium"
                    required
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-bold text-zinc-300 uppercase tracking-wider">
                    Link Label <span className="text-cyan-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={formData.linkLabel}
                    onChange={(e) =>
                      setFormData({ ...formData, linkLabel: e.target.value })
                    }
                    placeholder="e.g., Mentor Profile, Discord Server"
                    className="w-full px-4 py-3 bg-zinc-900/50 border border-zinc-800 rounded-xl text-white placeholder:text-zinc-600 focus:outline-none focus:ring-2 focus:ring-cyan-500/50 focus:border-cyan-500/50 transition-all font-medium"
                    required
                  />
                </div>
              </>
            )}

          <div className="space-y-2">
            <label className="text-sm font-bold text-zinc-300 uppercase tracking-wider">
              Additional Information
            </label>
            <textarea
              value={formData.additionalInfo}
              onChange={(e) =>
                setFormData({ ...formData, additionalInfo: e.target.value })
              }
              rows={3}
              className="w-full px-4 py-3 bg-zinc-900/50 border border-zinc-800 rounded-xl text-white placeholder:text-zinc-600 focus:outline-none focus:ring-2 focus:ring-cyan-500/50 focus:border-cyan-500/50 transition-all resize-none font-medium"
              placeholder="Any context that might help us review this suggestion..."
            />
          </div>

          <div className="flex gap-3 pt-4 border-t border-zinc-800">
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="px-6 py-3 bg-zinc-900 border border-zinc-800 text-white rounded-xl hover:bg-zinc-800 transition-all font-bold text-sm"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="flex-1 px-6 py-3 bg-cyan-500 text-black rounded-xl hover:bg-cyan-400 disabled:opacity-50 disabled:cursor-not-allowed transition-all font-bold text-sm shadow-[0_0_20px_rgba(6,182,212,0.3)] hover:shadow-[0_0_30px_rgba(6,182,212,0.5)] flex items-center justify-center gap-2"
            >
              {submitting ? (
                <>
                  <div className="w-4 h-4 border-2 border-black/30 border-t-black rounded-full animate-spin" />
                  Submitting...
                </>
              ) : (
                <>
                  Submit Suggestion
                  <Check className="w-4 h-4" />
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  )

  return (
    <>
      <button
        onClick={() => setShowForm(true)}
        className="flex items-center gap-2 px-4 py-2 bg-zinc-900/50 border border-zinc-800 rounded-xl hover:bg-zinc-900 hover:border-zinc-700 transition-all text-sm text-zinc-300 hover:text-white font-bold group"
      >
        <Edit className="w-4 h-4 group-hover:text-cyan-400 transition-colors" />
        Suggest an Edit
      </button>

      {typeof window !== "undefined" &&
        createPortal(modalContent, document.body)}
    </>
  )
}
