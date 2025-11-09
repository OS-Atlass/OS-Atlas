"use client";

import Image from "next/image";
import { memo } from "react";
import { Organization } from "@/lib/api";

interface OrganizationCardProps {
  organization: Organization;
}

// Memoize program color function
const getProgramColor = (program: string) => {
  switch (program) {
    case "GSoC":
      return "bg-blue-100 text-blue-800 border-blue-200";
    case "LFX":
      return "bg-purple-100 text-purple-800 border-purple-200";
    case "SoB":
      return "bg-orange-100 text-orange-800 border-orange-200";
    case "ESoC":
      return "bg-green-100 text-green-800 border-green-200";
    default:
      return "bg-gray-100 text-gray-800 border-gray-200";
  }
};

const OrganizationCard = memo(function OrganizationCard({
  organization,
}: OrganizationCardProps) {
  return (
    <a
      href={organization.url}
      target="_blank"
      rel="noopener noreferrer"
      className="block bg-white rounded-lg p-4 border border-gray-200 shadow-md hover:border-blue-500 hover:shadow-lg transition-all duration-200 h-full"
    >
      {/* Logo and Name */}
      <div className="flex items-center gap-3 mb-3">
        {organization.image_url ? (
          <div className="flex-shrink-0 w-12 h-12 relative">
            <Image
              src={organization.image_url}
              alt={`${organization.name} logo`}
              fill
              className="object-contain"
              loading="lazy"
              style={{
                backgroundColor: organization.image_background_color || "transparent",
              }}
              onError={(e) => {
                e.currentTarget.style.display = "none";
              }}
            />
          </div>
        ) : (
          <div className="flex-shrink-0 w-12 h-12 bg-gray-200 rounded flex items-center justify-center text-gray-500 text-xs font-semibold">
            {organization.name.substring(0, 2).toUpperCase()}
          </div>
        )}
        <h3 className="font-semibold text-lg text-gray-900 line-clamp-2">
          {organization.name}
        </h3>
      </div>

      {/* Description */}
      <p className="text-sm text-gray-600 mb-4 line-clamp-2">
        {organization.description}
      </p>

      {/* Category Tags */}
      {organization.category && (
        <div className="flex flex-wrap gap-2 mb-3">
          <span className="px-2 py-1 text-xs font-medium rounded-full bg-orange-100 text-orange-800 border border-orange-200">
            {organization.category}
          </span>
        </div>
      )}

      {/* Participation Info */}
      <div className="mb-3 space-y-2">
        {organization.participation.map((participation, index) => (
          <div key={index} className="flex items-center gap-2 flex-wrap">
            <span
              className={`px-2 py-1 text-xs font-medium rounded-full border ${getProgramColor(
                participation.program
              )}`}
            >
              {participation.program}
            </span>
            <div className="flex flex-wrap gap-1">
              {participation.years
                .sort((a, b) => b - a)
                .slice(0, 5)
                .map((year) => (
                  <span
                    key={year}
                    className="px-2 py-1 text-xs font-medium rounded-full bg-blue-100 text-blue-800 border border-blue-200"
                  >
                    {year}
                  </span>
                ))}
              {participation.years.length > 5 && (
                <span className="px-2 py-1 text-xs text-gray-600">
                  +{participation.years.length - 5} more
                </span>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Technologies */}
      {organization.technologies && organization.technologies.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {organization.technologies.slice(0, 6).map((tech, index) => (
            <span
              key={index}
              className="px-2 py-1 text-xs font-medium rounded-full bg-gray-100 text-gray-700 border border-gray-200"
            >
              {tech}
            </span>
          ))}
          {organization.technologies.length > 6 && (
            <span className="px-2 py-1 text-xs text-gray-600">
              {organization.technologies.length - 6} more
            </span>
          )}
        </div>
      )}
    </a>
  );
});

export default OrganizationCard;
