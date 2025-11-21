"use client"

import Image from "next/image"
import { X, GitCompare } from "lucide-react"
import { Organization } from "@/lib/api"

interface CompareOrganizationsProps {
  organizations: Organization[]
  selectedForCompare: Set<string>
  onRemove: (orgId: string) => void
  onCompare: () => void
}

export default function CompareOrganizations({
  organizations,
  selectedForCompare,
  onRemove,
  onCompare,
}: CompareOrganizationsProps) {
  if (selectedForCompare.size === 0) {
    return null
  }

  const selectedOrgs = Array.from(selectedForCompare)
    .map((id) => organizations.find((org) => org._id === id))
    .filter((org): org is Organization => org !== undefined)

  if (selectedOrgs.length === 0) {
    return null
  }

  return (
    <div className="bg-[#271E37]/40 backdrop-blur-md rounded-2xl border border-[#8A6FA0]/30 p-4 shadow-lg">
      {/* Header */}
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <GitCompare className="w-4 h-4 text-[#B899D6]" />
          <h3 className="text-sm font-semibold text-white">
            Comparing ({selectedOrgs.length})
          </h3>
        </div>
        {selectedOrgs.length >= 2 && (
          <button
            onClick={onCompare}
            className="px-3 py-1.5 bg-gradient-to-r from-[#533F67] to-[#8A6FA0] hover:from-[#8A6FA0] hover:to-[#533F67] text-white text-xs font-medium rounded-lg transition-all flex items-center gap-1.5 shadow-md hover:shadow-lg"
          >
            <GitCompare className="w-3 h-3" />
            Compare
          </button>
        )}
      </div>

      {/* Organization List */}
      <div className="space-y-2 max-h-64 overflow-y-auto pr-2 scrollbar-hide">
        {selectedOrgs.map((org) => (
          <div
            key={org._id}
            className="flex items-center justify-between gap-2 p-2 bg-[#271E37]/30 rounded-lg border border-[#8A6FA0]/20 hover:border-[#8A6FA0]/40 transition-all group"
          >
            <div className="flex items-center gap-2 flex-1 min-w-0">
              {org.image_url ? (
                <div className="flex-shrink-0 w-8 h-8 relative rounded overflow-hidden bg-[#271E37]/60">
                  <Image
                    src={org.image_url}
                    alt={org.name || "Organization"}
                    fill
                    className="object-contain"
                    style={{
                      backgroundColor:
                        org.image_background_color || "transparent",
                    }}
                    onError={(e) => {
                      e.currentTarget.style.display = "none"
                    }}
                    sizes="32px"
                  />
                </div>
              ) : (
                <div className="flex-shrink-0 w-8 h-8 bg-gradient-to-br from-[#533F67]/30 to-[#8A6FA0]/30 rounded flex items-center justify-center text-white text-xs font-bold border border-[#8A6FA0]/30">
                  {(org.name || "UN").substring(0, 2).toUpperCase()}
                </div>
              )}
              <span className="text-xs text-white/90 truncate font-medium">
                {org.name || "Unnamed Organization"}
              </span>
            </div>
            <button
              onClick={() => onRemove(org._id)}
              className="flex-shrink-0 p-1 rounded-full hover:bg-[#8A6FA0]/20 text-white/60 hover:text-white transition-colors"
              title={`Remove ${org.name || "organization"} from compare`}
              aria-label={`Remove ${org.name || "organization"} from compare`}
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        ))}
      </div>

      {/* Helper Text */}
      {selectedOrgs.length < 2 && (
        <p className="text-xs text-white/50 mt-3 text-center">
          Select at least 2 organizations to compare
        </p>
      )}
    </div>
  )
}
