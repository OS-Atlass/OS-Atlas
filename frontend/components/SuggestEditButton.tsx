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
        className="bg-[#1A1528]/95 backdrop-blur-xl border border-white/10 rounded-xl p-6 max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-2xl"
        style={{ zIndex: 100000 }}
      >
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl font-bold text-white">Suggest an Edit</h2>
          <button
            onClick={() => setShowForm(false)}
            className="text-white/60 hover:text-white transition-colors p-1 hover:bg-white/10 rounded-lg"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label className="block text-sm font-semibold text-white/90 mb-2">
              Suggestion Type
            </label>
            <select
              value={formData.suggestionType}
              onChange={(e) => {
                const newType = e.target.value as typeof formData.suggestionType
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
              className="w-full px-4 py-2.5 bg-[#1A1528]/60 backdrop-blur-sm border border-white/10 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-[#b026ff]/50 focus:border-[#b026ff]/50 transition-all"
            >
              <option value="add_technology" className="bg-[#1A1528]">
                Add Technology
              </option>
              <option value="add_mentor_link" className="bg-[#1A1528]">
                Add Mentor Link
              </option>
              <option value="add_community_chat" className="bg-[#1A1528]">
                Add Community Chat
              </option>
              <option value="update_description" className="bg-[#1A1528]">
                Update Description
              </option>
              <option value="add_logo" className="bg-[#1A1528]">
                Add/Update Logo
              </option>
              <option value="add_other" className="bg-[#1A1528]">
                Other
              </option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-semibold text-white/90 mb-2">
              {formData.suggestionType === "add_technology" &&
                "Technology Name"}
              {formData.suggestionType === "add_mentor_link" &&
                "Mentor Link URL"}
              {formData.suggestionType === "add_community_chat" &&
                "Community Chat Link"}
              {formData.suggestionType === "update_description" &&
                "Updated Description"}
              {formData.suggestionType === "add_logo" && "Logo Image URL"}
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
              className="w-full px-4 py-2.5 bg-[#1A1528]/60 backdrop-blur-sm border border-white/10 rounded-lg text-white placeholder:text-white/40 focus:outline-none focus:ring-2 focus:ring-[#b026ff]/50 focus:border-[#b026ff]/50 transition-all"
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
                          : "Enter your suggestion..."
              }
              required
            />
            {/* Logo Preview */}
            {formData.suggestionType === "add_logo" && logoPreview && (
              <div className="mt-3 p-3 bg-[#1A1528]/40 border border-white/10 rounded-lg">
                <p className="text-sm text-white/70 mb-2">Logo Preview:</p>
                <div className="flex items-center gap-3">
                  <div className="w-16 h-16 bg-white/5 border border-white/10 rounded-lg flex items-center justify-center overflow-hidden">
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
                      className="text-white/40 text-xs text-center p-2"
                      style={{ display: "none" }}
                    >
                      Invalid Image URL
                    </div>
                  </div>
                  <div className="flex-1">
                    <p className="text-xs text-white/60">
                      Current logo will be replaced with this image
                    </p>
                    <p className="text-xs text-white/40 mt-1">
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
                <label className="block text-sm font-semibold text-white/90 mb-2">
                  Link URL *
                </label>
                <input
                  type="url"
                  value={formData.linkUrl}
                  onChange={(e) =>
                    setFormData({ ...formData, linkUrl: e.target.value })
                  }
                  placeholder="https://..."
                  className="w-full px-4 py-2.5 bg-[#1A1528]/60 backdrop-blur-sm border border-white/10 rounded-lg text-white placeholder:text-white/40 focus:outline-none focus:ring-2 focus:ring-[#b026ff]/50 focus:border-[#b026ff]/50 transition-all"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-white/90 mb-2">
                  Link Label *
                </label>
                <input
                  type="text"
                  value={formData.linkLabel}
                  onChange={(e) =>
                    setFormData({ ...formData, linkLabel: e.target.value })
                  }
                  placeholder="e.g., Mentor Profile, Discord Server"
                  className="w-full px-4 py-2.5 bg-[#1A1528]/60 backdrop-blur-sm border border-white/10 rounded-lg text-white placeholder:text-white/40 focus:outline-none focus:ring-2 focus:ring-[#b026ff]/50 focus:border-[#b026ff]/50 transition-all"
                  required
                />
              </div>
            </>
          )}
          <div>
            <label className="block text-sm font-semibold text-white/90 mb-2">
              Additional Information
            </label>
            <textarea
              value={formData.additionalInfo}
              onChange={(e) =>
                setFormData({ ...formData, additionalInfo: e.target.value })
              }
              rows={4}
              className="w-full px-4 py-2.5 bg-[#1A1528]/60 backdrop-blur-sm border border-white/10 rounded-lg text-white placeholder:text-white/40 focus:outline-none focus:ring-2 focus:ring-[#b026ff]/50 focus:border-[#b026ff]/50 transition-all resize-none"
              placeholder="Any additional context or information..."
            />
          </div>
          <div className="flex gap-3 pt-2">
            <button
              type="submit"
              disabled={submitting}
              className="flex-1 px-4 py-2.5 bg-[#8b5cf6] text-white rounded-lg hover:bg-[#7c3aed] disabled:opacity-50 disabled:cursor-not-allowed transition-all font-semibold shadow-lg shadow-[#8b5cf6]/20"
            >
              {submitting ? "Submitting..." : "Submit Suggestion"}
            </button>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="px-6 py-2.5 bg-[#1A1528]/60 backdrop-blur-sm border border-white/10 text-white rounded-lg hover:bg-[#1A1528]/80 hover:border-white/20 transition-all font-medium"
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
        className="flex items-center gap-2 px-4 py-2 bg-[#1A1528]/60 backdrop-blur-xl border border-white/5 rounded-lg hover:border-white/10 hover:bg-[#1A1528]/80 transition-all text-sm text-white font-medium"
      >
        <Edit className="w-4 h-4" />
        Suggest an Edit
      </button>

      {typeof window !== "undefined" &&
        createPortal(modalContent, document.body)}
    </>
  )
}
