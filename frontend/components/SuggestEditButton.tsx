"use client"

import { useState } from "react"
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
      | "add_other",
    suggestedValue: "",
    additionalInfo: "",
    linkUrl: "",
    linkLabel: "",
  })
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
    } catch (err) {
      alert(err instanceof Error ? err.message : "Failed to submit suggestion")
    } finally {
      setSubmitting(false)
    }
  }

  if (!user) {
    return null // Don't show button if user is not logged in
  }

  return (
    <>
      <button
        onClick={() => setShowForm(true)}
        className="flex items-center gap-2 px-4 py-2 border border-border rounded-lg hover:bg-muted transition-colors text-sm"
      >
        <Edit className="w-4 h-4" />
        Suggest an Edit
      </button>

      {showForm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-card border border-border rounded-lg p-6 max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-semibold">Suggest an Edit</h2>
              <button
                onClick={() => setShowForm(false)}
                className="text-muted-foreground hover:text-foreground"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-2">
                  Suggestion Type
                </label>
                <select
                  value={formData.suggestionType}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      suggestionType: e.target
                        .value as typeof formData.suggestionType,
                    })
                  }
                  className="w-full px-3 py-2 border border-border rounded-lg bg-background"
                >
                  <option value="add_technology">Add Technology</option>
                  <option value="add_mentor_link">Add Mentor Link</option>
                  <option value="add_community_chat">Add Community Chat</option>
                  <option value="update_description">Update Description</option>
                  <option value="add_other">Other</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">
                  {formData.suggestionType === "add_technology" &&
                    "Technology Name"}
                  {formData.suggestionType === "add_mentor_link" &&
                    "Mentor Link URL"}
                  {formData.suggestionType === "add_community_chat" &&
                    "Community Chat Link"}
                  {formData.suggestionType === "update_description" &&
                    "Updated Description"}
                  {formData.suggestionType === "add_other" && "Suggestion"} *
                </label>
                <input
                  type="text"
                  value={formData.suggestedValue}
                  onChange={(e) =>
                    setFormData({ ...formData, suggestedValue: e.target.value })
                  }
                  className="w-full px-3 py-2 border border-border rounded-lg bg-background"
                  required
                />
              </div>
              {(formData.suggestionType === "add_mentor_link" ||
                formData.suggestionType === "add_community_chat") && (
                <>
                  <div>
                    <label className="block text-sm font-medium mb-2">
                      Link URL *
                    </label>
                    <input
                      type="url"
                      value={formData.linkUrl}
                      onChange={(e) =>
                        setFormData({ ...formData, linkUrl: e.target.value })
                      }
                      placeholder="https://..."
                      className="w-full px-3 py-2 border border-border rounded-lg bg-background"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-2">
                      Link Label *
                    </label>
                    <input
                      type="text"
                      value={formData.linkLabel}
                      onChange={(e) =>
                        setFormData({ ...formData, linkLabel: e.target.value })
                      }
                      placeholder="e.g., Mentor Profile, Discord Server"
                      className="w-full px-3 py-2 border border-border rounded-lg bg-background"
                      required
                    />
                  </div>
                </>
              )}
              <div>
                <label className="block text-sm font-medium mb-2">
                  Additional Information
                </label>
                <textarea
                  value={formData.additionalInfo}
                  onChange={(e) =>
                    setFormData({ ...formData, additionalInfo: e.target.value })
                  }
                  rows={3}
                  className="w-full px-3 py-2 border border-border rounded-lg bg-background"
                  placeholder="Any additional context or information..."
                />
              </div>
              <div className="flex gap-2">
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-2 bg-primary text-primary-foreground rounded-lg hover:opacity-90 disabled:opacity-50"
                >
                  {submitting ? "Submitting..." : "Submit Suggestion"}
                </button>
                <button
                  type="button"
                  onClick={() => setShowForm(false)}
                  className="px-4 py-2 border border-border rounded-lg hover:bg-muted"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  )
}
