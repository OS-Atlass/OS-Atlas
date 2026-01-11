"use client"

import { useState } from "react"
import { createPortal } from "react-dom"
import Image from "next/image"
import { useAuth } from "@/contexts/AuthContext"
import { Edit, X } from "lucide-react"
import { submitCommunitySuggestion } from "@/lib/api"
import { Organization } from "@/lib/api"

interface SuggestEditButtonProps {
  organization: Organization
}

export default function SuggestEditButton({
  organization,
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
      | "update_github_link"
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
          | "update_github_link"
          | "add_other"
        suggestedValue: string
        additionalInfo?: string
        links?: Array<{ url: string; label: string }>
      } = {
        organization: organization.slug,
        organizationName: organization.name,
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
      className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4"
      style={{ zIndex: 99999 }}
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          setShowForm(false)
        }
      }}
    >
      <div
        className="bg-zinc-950 border border-white/10 rounded-2xl p-6 max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-2xl relative overflow-hidden"
        style={{ zIndex: 100000 }}
      >
        <div className="absolute inset-0 bg-gradient-to-br from-cyan-500/5 via-transparent to-purple-500/5 pointer-events-none" />

        <div className="flex items-center justify-between mb-6 relative z-10">
          <h2 className="text-2xl font-bold text-white">Suggest an Edit</h2>
          <button
            onClick={() => setShowForm(false)}
            className="text-zinc-400 hover:text-white transition-colors p-2 hover:bg-white/5 rounded-lg"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <form onSubmit={handleSubmit} className="space-y-5 relative z-10">
          <div>
            <label className="block text-sm font-bold text-zinc-400 uppercase tracking-wider mb-2">
              Suggestion Type
            </label>
            <div className="relative">
              <select
                value={formData.suggestionType}
                onChange={(e) => {
                  const newType = e.target
                    .value as typeof formData.suggestionType
                  setFormData({
                    ...formData,
                    suggestionType: newType,
                    suggestedValue: "", // Reset value when changing type
                  })
                  // Reset logo preview when changing away from logo type
                  if (newType !== "add_logo") {
                    setLogoPreview(null)
                  }
                }}
                className="w-full px-4 py-3 bg-black/50 border border-white/10 rounded-xl text-zinc-200 focus:outline-none focus:border-cyan-500/50 focus:ring-1 focus:ring-cyan-500/20 appearance-none transition-all"
              >
                <option
                  value="add_technology"
                  className="bg-zinc-900 text-zinc-200"
                >
                  Add Technology
                </option>
                <option
                  value="add_mentor_link"
                  className="bg-zinc-900 text-zinc-200"
                >
                  Add Mentor Link
                </option>
                <option
                  value="add_community_chat"
                  className="bg-zinc-900 text-zinc-200"
                >
                  Add Community Chat
                </option>
                <option
                  value="update_description"
                  className="bg-zinc-900 text-zinc-200"
                >
                  Update Description
                </option>
                <option value="add_logo" className="bg-zinc-900 text-zinc-200">
                  Add/Update Logo
                </option>
                <option
                  value="update_github_link"
                  className="bg-zinc-900 text-zinc-200"
                >
                  Update GitHub Link
                </option>
                <option value="add_other" className="bg-zinc-900 text-zinc-200">
                  Other
                </option>
              </select>
              <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none text-zinc-500">
                <svg
                  width="10"
                  height="6"
                  viewBox="0 0 10 6"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <path
                    d="M1 1L5 5L9 1"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </div>
            </div>
          </div>
          <div>
            <label className="block text-sm font-bold text-zinc-400 uppercase tracking-wider mb-2">
              {formData.suggestionType === "add_technology" &&
                "Technology Name"}
              {formData.suggestionType === "add_mentor_link" &&
                "Mentor Link URL"}
              {formData.suggestionType === "add_community_chat" &&
                "Community Chat Link"}
              {formData.suggestionType === "update_description" &&
                "Updated Description"}
              {formData.suggestionType === "add_logo" && "Logo Image URL"}
              {formData.suggestionType === "update_github_link" &&
                "GitHub Repository URL"}
              {formData.suggestionType === "add_other" && "Suggestion"} *
            </label>
            <input
              type={formData.suggestionType === "add_logo" ? "url" : "text"}
              value={formData.suggestedValue}
              onChange={(e) => {
                setFormData({ ...formData, suggestedValue: e.target.value })
                // Update logo preview for logo suggestions
                if (formData.suggestionType === "add_logo") {
                  setLogoPreview(e.target.value)
                }
              }}
              className="w-full px-4 py-3 bg-black/50 border border-white/10 rounded-xl text-zinc-200 placeholder:text-zinc-600 focus:outline-none focus:border-cyan-500/50 focus:ring-1 focus:ring-cyan-500/20 transition-all"
              placeholder={
                formData.suggestionType === "add_technology"
                  ? "e.g., React, Python, Docker"
                  : formData.suggestionType === "add_mentor_link"
                    ? "https://..."
                    : formData.suggestionType === "add_community_chat"
                      ? "https://..."
                      : formData.suggestionType === "update_description"
                        ? "Enter updated description..."
                        : formData.suggestionType === "add_logo"
                          ? "https://example.com/logo.png"
                          : formData.suggestionType === "update_github_link"
                            ? "https://github.com/organization/repo"
                            : "Enter your suggestion..."
              }
              required
            />
            {/* Logo Preview */}
            {formData.suggestionType === "add_logo" && logoPreview && (
              <div className="mt-3 p-4 bg-zinc-900/50 border border-white/10 rounded-xl">
                <p className="text-xs font-bold text-zinc-500 uppercase tracking-wider mb-3">
                  Logo Preview
                </p>
                <div className="flex items-center gap-4">
                  <div className="w-16 h-16 bg-white/5 border border-white/10 rounded-xl flex items-center justify-center overflow-hidden shrink-0">
                    <Image
                      src={logoPreview}
                      alt="Logo preview"
                      width={64}
                      height={64}
                      className="max-w-full max-h-full object-contain"
                      unoptimized
                      onError={(e) => {
                        e.currentTarget.style.display = "none"
                        const nextEl = e.currentTarget
                          .nextElementSibling as HTMLElement
                        if (nextEl) nextEl.style.display = "block"
                      }}
                      onLoad={(e) => {
                        e.currentTarget.style.display = "block"
                        const nextEl = e.currentTarget
                          .nextElementSibling as HTMLElement
                        if (nextEl) nextEl.style.display = "none"
                      }}
                    />
                    <div
                      className="text-zinc-500 text-[10px] text-center p-2 font-medium"
                      style={{ display: "none" }}
                    >
                      Invalid URL
                    </div>
                  </div>
                  <div className="flex-1">
                    <p className="text-sm text-zinc-300">
                      Current logo will be replaced
                    </p>
                    <p className="text-xs text-zinc-500 mt-1">
                      Recommended: Square format, min 64x64px, PNG/JPG/SVG
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>
          {(formData.suggestionType === "add_mentor_link" ||
            formData.suggestionType === "add_community_chat") && (
            <>
              <div>
                <label className="block text-sm font-bold text-zinc-400 uppercase tracking-wider mb-2">
                  Link URL *
                </label>
                <input
                  type="url"
                  value={formData.linkUrl}
                  onChange={(e) =>
                    setFormData({ ...formData, linkUrl: e.target.value })
                  }
                  placeholder="https://..."
                  className="w-full px-4 py-3 bg-black/50 border border-white/10 rounded-xl text-zinc-200 placeholder:text-zinc-600 focus:outline-none focus:border-cyan-500/50 focus:ring-1 focus:ring-cyan-500/20 transition-all"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-bold text-zinc-400 uppercase tracking-wider mb-2">
                  Link Label *
                </label>
                <input
                  type="text"
                  value={formData.linkLabel}
                  onChange={(e) =>
                    setFormData({ ...formData, linkLabel: e.target.value })
                  }
                  placeholder="e.g., Mentor Profile, Discord Server"
                  className="w-full px-4 py-3 bg-black/50 border border-white/10 rounded-xl text-zinc-200 placeholder:text-zinc-600 focus:outline-none focus:border-cyan-500/50 focus:ring-1 focus:ring-cyan-500/20 transition-all"
                  required
                />
              </div>
            </>
          )}
          <div>
            <label className="block text-sm font-bold text-zinc-400 uppercase tracking-wider mb-2">
              Additional Information
            </label>
            <textarea
              value={formData.additionalInfo}
              onChange={(e) =>
                setFormData({ ...formData, additionalInfo: e.target.value })
              }
              rows={4}
              className="w-full px-4 py-3 bg-black/50 border border-white/10 rounded-xl text-zinc-200 placeholder:text-zinc-600 focus:outline-none focus:border-cyan-500/50 focus:ring-1 focus:ring-cyan-500/20 transition-all resize-none"
              placeholder="Any additional context or information..."
            />
          </div>
          <div className="flex gap-4 pt-4 border-t border-white/5">
            <button
              type="submit"
              disabled={submitting}
              className="flex-1 px-6 py-3 bg-cyan-500 text-black font-bold rounded-xl hover:bg-cyan-400 disabled:opacity-50 disabled:cursor-not-allowed transition-all shadow-[0_0_20px_rgba(6,182,212,0.2)] hover:shadow-[0_0_30px_rgba(6,182,212,0.4)]"
            >
              {submitting ? "Submitting..." : "Submit Suggestion"}
            </button>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="px-6 py-3 bg-transparent border border-white/10 text-zinc-400 hover:text-white hover:bg-white/5 rounded-xl transition-all font-medium"
            >
              Cancel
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
        className="flex items-center gap-2 px-4 py-2 bg-zinc-900/40 backdrop-blur-xl border border-white/5 rounded-xl hover:border-cyan-500/30 hover:bg-zinc-900/60 transition-all text-sm text-zinc-300 font-medium group"
      >
        <Edit className="w-4 h-4 text-zinc-500 group-hover:text-cyan-400 transition-colors" />
        <span className="group-hover:text-white transition-colors">
          Suggest an Edit
        </span>
      </button>

      {typeof window !== "undefined" &&
        createPortal(modalContent, document.body)}
    </>
  )
}
