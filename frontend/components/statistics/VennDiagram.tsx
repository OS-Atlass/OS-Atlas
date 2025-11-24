"use client"

import { useMemo } from "react"

interface CrossProgramData {
  programs: string[]
  organizations: string[]
  count: number
}

interface VennDiagramProps {
  data: CrossProgramData[]
  programCounts?: {
    GSoC: number
    LFX: number
    SoB: number
    ESoC: number
  }
  onIntersectionClick?: (programs: string[]) => void
  width?: number
  height?: number
}

const PROGRAM_COLORS: Record<string, string> = {
  GSoC: "#4285F4",
  LFX: "#00A3E0",
  SoB: "#F7931A",
  ESoC: "#8B5CF6",
}

// Calculate circle positions and sizes for Venn diagram
function calculateVennCircles(
  data: CrossProgramData[],
  width: number,
  height: number,
  providedProgramCounts?: {
    GSoC: number
    LFX: number
    SoB: number
    ESoC: number
  }
) {
  const allPrograms = ["GSoC", "LFX", "SoB", "ESoC"]
  const programCounts: Record<string, number> = {}
  const intersections: Record<string, CrossProgramData> = {}

  // Use provided program counts if available
  if (providedProgramCounts) {
    Object.assign(programCounts, providedProgramCounts)
  } else {
    // First, get total counts for each program (including those in intersections)
    // We need to find programs that appear in single-program entries
    data.forEach((item) => {
      if (item.programs.length === 1) {
        programCounts[item.programs[0]] = item.count
      } else {
        const key = item.programs.sort().join("+")
        intersections[key] = item
      }
    })

    // If we don't have individual program counts, estimate from intersections
    if (Object.keys(programCounts).length === 0) {
      allPrograms.forEach((program) => {
        const total = data
          .filter((item) => item.programs.includes(program))
          .reduce((sum, item) => sum + item.count, 0)
        programCounts[program] = total || 10 // Fallback
      })
    }
  }

  // For 2-program Venn diagram - find the largest pair
  const twoProgramPairs = data.filter((d) => d.programs.length === 2)
  if (twoProgramPairs.length > 0) {
    const pair = twoProgramPairs.sort((a, b) => b.count - a.count)[0]
    const [p1, p2] = pair.programs.sort()
    
    // Get individual counts (might need to estimate)
    let count1 = programCounts[p1] || 0
    let count2 = programCounts[p2] || 0
    
    // If we don't have individual counts, estimate from intersection
    if (count1 === 0 || count2 === 0) {
      const estimatedTotal = pair.count * 3 // Rough estimate
      count1 = count1 || estimatedTotal / 2
      count2 = count2 || estimatedTotal / 2
    }

    const centerX = width / 2
    const centerY = height / 2
    const maxCount = Math.max(count1, count2, pair.count)
    const scale = Math.min(width, height) / (Math.sqrt(maxCount / Math.PI) * 20)
    const radius1 = Math.sqrt(count1 / Math.PI) * scale
    const radius2 = Math.sqrt(count2 / Math.PI) * scale
    const distance = Math.max(radius1, radius2) * 1.3

    return {
      circles: [
        {
          program: p1,
          cx: centerX - distance / 2,
          cy: centerY,
          r: radius1,
          count: count1,
        },
        {
          program: p2,
          cx: centerX + distance / 2,
          cy: centerY,
          r: radius2,
          count: count2,
        },
      ],
      intersection: {
        programs: [p1, p2],
        count: pair.count,
        cx: centerX,
        cy: centerY,
      },
    }
  }

  // For 3-program Venn diagram - find the largest group
  const threeProgramGroups = data.filter((d) => d.programs.length === 3)
  if (threeProgramGroups.length > 0) {
    const group = threeProgramGroups.sort((a, b) => b.count - a.count)[0]
    const [p1, p2, p3] = group.programs.sort()
    
    let count1 = programCounts[p1] || 0
    let count2 = programCounts[p2] || 0
    let count3 = programCounts[p3] || 0
    
    // Estimate if missing
    if (count1 === 0 || count2 === 0 || count3 === 0) {
      const estimatedTotal = group.count * 4
      count1 = count1 || estimatedTotal / 3
      count2 = count2 || estimatedTotal / 3
      count3 = count3 || estimatedTotal / 3
    }

    const centerX = width / 2
    const centerY = height / 2
    const maxCount = Math.max(count1, count2, count3, group.count)
    const scale = Math.min(width, height) / (Math.sqrt(maxCount / Math.PI) * 20)
    const radius1 = Math.sqrt(count1 / Math.PI) * scale
    const radius2 = Math.sqrt(count2 / Math.PI) * scale
    const radius3 = Math.sqrt(count3 / Math.PI) * scale
    const distance = Math.max(radius1, radius2, radius3) * 1.4

    return {
      circles: [
        {
          program: p1,
          cx: centerX,
          cy: centerY - distance * 0.6,
          r: radius1,
          count: count1,
        },
        {
          program: p2,
          cx: centerX - distance * 0.6,
          cy: centerY + distance * 0.4,
          r: radius2,
          count: count2,
        },
        {
          program: p3,
          cx: centerX + distance * 0.6,
          cy: centerY + distance * 0.4,
          r: radius3,
          count: count3,
        },
      ],
      intersection: {
        programs: [p1, p2, p3],
        count: group.count,
        cx: centerX,
        cy: centerY,
      },
    }
  }

  // Default: show all 4 programs arranged in a circle
  const centerX = width / 2
  const centerY = height / 2
  const maxCount = Math.max(...Object.values(programCounts), 10)
  const scale = Math.min(width, height) / (Math.sqrt(maxCount / Math.PI) * 25)
  const spacing = Math.min(width, height) * 0.35

  // Find 4-program intersection if exists
  const allFourIntersection = data.find((d) => d.programs.length === 4)

  return {
    circles: allPrograms.map((program, index) => {
      const angle = (index * Math.PI * 2) / allPrograms.length - Math.PI / 2
      const count = programCounts[program] || 10
      const radius = Math.sqrt(count / Math.PI) * scale
      return {
        program,
        cx: centerX + Math.cos(angle) * spacing * 0.6,
        cy: centerY + Math.sin(angle) * spacing * 0.6,
        r: radius,
        count,
      }
    }),
    intersection: allFourIntersection
      ? {
          programs: allFourIntersection.programs,
          count: allFourIntersection.count,
          cx: centerX,
          cy: centerY,
        }
      : null,
  }
}

export function VennDiagram({
  data,
  programCounts,
  onIntersectionClick,
  width = 600,
  height = 400,
}: VennDiagramProps) {
  const vennData = useMemo(
    () => calculateVennCircles(data, width, height, programCounts),
    [data, width, height, programCounts]
  )

  if (data.length === 0) {
    return (
      <div className="h-full w-full flex items-center justify-center text-white/40">
        <p>No cross-program participation data</p>
      </div>
    )
  }

  return (
    <div className="w-full h-full flex items-center justify-center">
      <svg width={width} height={height} className="w-full h-full">
        {/* Draw circles with blend mode for intersections */}
        {vennData.circles.map((circle, index) => (
          <g key={circle.program}>
            <circle
              cx={circle.cx}
              cy={circle.cy}
              r={circle.r}
              fill={PROGRAM_COLORS[circle.program] || "#B899D6"}
              fillOpacity={0.4}
              stroke={PROGRAM_COLORS[circle.program] || "#B899D6"}
              strokeWidth={2}
              className="cursor-pointer transition-all hover:fill-opacity-60"
              onClick={() => onIntersectionClick?.([circle.program])}
            />
            <text
              x={circle.cx}
              y={circle.cy - circle.r - 10}
              textAnchor="middle"
              fill="#fff"
              fontSize="14"
              fontWeight="600"
              className="pointer-events-none"
            >
              {circle.program}
            </text>
            <text
              x={circle.cx}
              y={circle.cy}
              textAnchor="middle"
              fill="#fff"
              fontSize="12"
              fontWeight="500"
              className="pointer-events-none"
            >
              {circle.count}
            </text>
          </g>
        ))}

        {/* Draw intersection label */}
        {vennData.intersection && (
          <g>
            <circle
              cx={vennData.intersection.cx}
              cy={vennData.intersection.cy}
              r={30}
              fill="rgba(255,255,255,0.2)"
              stroke="#fff"
              strokeWidth={2}
              className="cursor-pointer transition-all hover:fill-opacity-40"
              onClick={() =>
                onIntersectionClick?.(vennData.intersection!.programs)
              }
            />
            <text
              x={vennData.intersection.cx}
              y={vennData.intersection.cy - 5}
              textAnchor="middle"
              fill="#fff"
              fontSize="10"
              fontWeight="600"
              className="pointer-events-none"
            >
              {vennData.intersection.programs.join("+")}
            </text>
            <text
              x={vennData.intersection.cx}
              y={vennData.intersection.cy + 10}
              textAnchor="middle"
              fill="#fff"
              fontSize="12"
              fontWeight="700"
              className="pointer-events-none"
            >
              {vennData.intersection.count}
            </text>
          </g>
        )}
      </svg>
    </div>
  )
}

