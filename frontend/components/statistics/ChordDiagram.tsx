"use client"

import { useMemo } from "react"

interface CrossProgramData {
  programs: string[]
  organizations: string[]
  count: number
}

interface ChordDiagramProps {
  data: CrossProgramData[]
  onSegmentClick?: (program: string) => void
  onChordClick?: (source: string, target: string) => void
  width?: number
  height?: number
}

const PROGRAM_COLORS: Record<string, string> = {
  GSoC: "#4285F4",
  LFX: "#00A3E0",
  SoB: "#F7931A",
  ESoC: "#8B5CF6",
}

const ALL_PROGRAMS = ["GSoC", "LFX", "SoB", "ESoC"]

// Calculate chord diagram data
function calculateChordData(data: CrossProgramData[]) {
  const matrix: number[][] = []
  const programTotals: Record<string, number> = {}

  // Initialize totals
  ALL_PROGRAMS.forEach((p) => {
    programTotals[p] = 0
  })

  // Build matrix and calculate totals
  ALL_PROGRAMS.forEach((source, i) => {
    matrix[i] = []
    ALL_PROGRAMS.forEach((target, j) => {
      if (i === j) {
        // Self-connection (organizations in only one program)
        const singleProgram = data.find(
          (d) => d.programs.length === 1 && d.programs[0] === source
        )
        const count = singleProgram?.count || 0
        matrix[i][j] = count
        programTotals[source] += count
      } else {
        // Cross-program connections
        const crossProgram = data.find(
          (d) =>
            d.programs.length === 2 &&
            d.programs.includes(source) &&
            d.programs.includes(target)
        )
        const count = crossProgram?.count || 0
        matrix[i][j] = count
        programTotals[source] += count
      }
    })
  })

  return { matrix, programTotals }
}

// Calculate positions for chord segments
function calculateChordPositions(
  programTotals: Record<string, number>,
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  _radius: number,
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  _centerX: number,
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  _centerY: number
) {
  const total = Object.values(programTotals).reduce((sum, val) => sum + val, 1)
  const segments: Array<{
    program: string
    startAngle: number
    endAngle: number
    total: number
  }> = []

  let currentAngle = -Math.PI / 2 // Start at top

  ALL_PROGRAMS.forEach((program) => {
    const count = programTotals[program] || 0
    const angle = (count / total) * Math.PI * 2
    segments.push({
      program,
      startAngle: currentAngle,
      endAngle: currentAngle + angle,
      total: count,
    })
    currentAngle += angle
  })

  return segments
}

// Calculate chord paths between segments (ribbon-style)
function calculateChords(
  matrix: number[][],
  segments: Array<{
    program: string
    startAngle: number
    endAngle: number
    total: number
  }>,
  radius: number,
  centerX: number,
  centerY: number
) {
  const chords: Array<{
    source: string
    target: string
    value: number
    path: string
    sourceAngle: number
    targetAngle: number
  }> = []

  ALL_PROGRAMS.forEach((source, i) => {
    ALL_PROGRAMS.forEach((target, j) => {
      if (i !== j && matrix[i][j] > 0) {
        const sourceSegment = segments[i]
        const targetSegment = segments[j]
        const value = matrix[i][j]

        // Use midpoint angles for connections
        const sourceAngle =
          (sourceSegment.startAngle + sourceSegment.endAngle) / 2
        const targetAngle =
          (targetSegment.startAngle + targetSegment.endAngle) / 2

        // Calculate ribbon path (curved connection)
        const innerRadius = radius * 0.7
        const outerRadius = radius

        // Start point on outer edge of source segment
        const x1 = centerX + Math.cos(sourceAngle) * outerRadius
        const y1 = centerY + Math.sin(sourceAngle) * outerRadius

        // End point on outer edge of target segment
        const x2 = centerX + Math.cos(targetAngle) * outerRadius
        const y2 = centerY + Math.sin(targetAngle) * outerRadius

        // Control points for smooth curve (inner arc)
        const midAngle = (sourceAngle + targetAngle) / 2
        const controlX = centerX + Math.cos(midAngle) * innerRadius
        const controlY = centerY + Math.sin(midAngle) * innerRadius

        // Create ribbon path (curved quadrilateral)
        const path = `M ${x1} ${y1} Q ${controlX} ${controlY} ${x2} ${y2} L ${centerX + Math.cos(targetAngle) * innerRadius} ${centerY + Math.sin(targetAngle) * innerRadius} Q ${controlX} ${controlY} ${centerX + Math.cos(sourceAngle) * innerRadius} ${centerY + Math.sin(sourceAngle) * innerRadius} Z`

        chords.push({
          source,
          target,
          value,
          path,
          sourceAngle,
          targetAngle,
        })
      }
    })
  })

  return chords
}

export function ChordDiagram({
  data,
  onSegmentClick,
  onChordClick,
  width = 600,
  height = 600,
}: ChordDiagramProps) {
  const { matrix, programTotals } = useMemo(
    () => calculateChordData(data),
    [data]
  )

  const radius = Math.min(width, height) * 0.35
  const centerX = width / 2
  const centerY = height / 2

  const segments = useMemo(
    () => calculateChordPositions(programTotals, radius, centerX, centerY),
    [programTotals, radius, centerX, centerY]
  )

  const chords = useMemo(
    () => calculateChords(matrix, segments, radius, centerX, centerY),
    [matrix, segments, radius, centerX, centerY]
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
        <defs>
          {/* Define gradients for chords */}
          {chords.map((chord, index) => {
            const opacity = Math.min(chord.value / 30, 0.5)
            const sourceColor = PROGRAM_COLORS[chord.source] || "#B899D6"
            const targetColor = PROGRAM_COLORS[chord.target] || "#B899D6"
            const gradientId = `gradient-${chord.source}-${chord.target}-${index}`

            return (
              <linearGradient
                key={gradientId}
                id={gradientId}
                x1="0%"
                y1="0%"
                x2="100%"
                y2="0%"
              >
                <stop
                  offset="0%"
                  stopColor={sourceColor}
                  stopOpacity={opacity}
                />
                <stop
                  offset="100%"
                  stopColor={targetColor}
                  stopOpacity={opacity}
                />
              </linearGradient>
            )
          })}
        </defs>

        {/* Draw chords (ribbon connections) - behind segments */}
        <g className="chords">
          {chords.map((chord, index) => {
            const gradientId = `gradient-${chord.source}-${chord.target}-${index}`

            return (
              <path
                key={`chord-${chord.source}-${chord.target}-${index}`}
                d={chord.path}
                fill={`url(#${gradientId})`}
                stroke="rgba(255,255,255,0.1)"
                strokeWidth={1}
                className="cursor-pointer transition-all hover:opacity-100"
                onClick={() => onChordClick?.(chord.source, chord.target)}
                style={{ opacity: 0.7 }}
              >
                <title>
                  {chord.source} ↔ {chord.target}: {chord.value} organizations
                </title>
              </path>
            )
          })}
        </g>

        {/* Draw segments (program arcs) - on top */}
        {segments.map((segment) => {
          const program = segment.program
          const largeArc =
            segment.endAngle - segment.startAngle > Math.PI ? 1 : 0
          const startX = centerX + Math.cos(segment.startAngle) * radius
          const startY = centerY + Math.sin(segment.startAngle) * radius
          const endX = centerX + Math.cos(segment.endAngle) * radius
          const endY = centerY + Math.sin(segment.endAngle) * radius

          const path = `M ${centerX} ${centerY} L ${startX} ${startY} A ${radius} ${radius} 0 ${largeArc} 1 ${endX} ${endY} Z`

          const midAngle = (segment.startAngle + segment.endAngle) / 2
          const labelRadius = radius * 1.15
          const labelX = centerX + Math.cos(midAngle) * labelRadius
          const labelY = centerY + Math.sin(midAngle) * labelRadius

          return (
            <g key={program}>
              <path
                d={path}
                fill={PROGRAM_COLORS[program] || "#B899D6"}
                fillOpacity={0.6}
                stroke={PROGRAM_COLORS[program] || "#B899D6"}
                strokeWidth={2}
                className="cursor-pointer transition-all hover:fill-opacity-80"
                onClick={() => onSegmentClick?.(program)}
              >
                <title>
                  {program}: {segment.total} organizations
                </title>
              </path>
              <text
                x={labelX}
                y={labelY}
                textAnchor="middle"
                dominantBaseline="middle"
                fill="#fff"
                fontSize="14"
                fontWeight="600"
                className="pointer-events-none"
              >
                {program}
              </text>
              <text
                x={labelX}
                y={labelY + 16}
                textAnchor="middle"
                dominantBaseline="middle"
                fill="rgba(255,255,255,0.8)"
                fontSize="11"
                className="pointer-events-none"
              >
                {segment.total}
              </text>
            </g>
          )
        })}

        {/* Draw center circle */}
        <circle
          cx={centerX}
          cy={centerY}
          r={radius * 0.3}
          fill="rgba(26, 21, 40, 0.8)"
          stroke="rgba(255,255,255,0.2)"
          strokeWidth={2}
        />
        <text
          x={centerX}
          y={centerY}
          textAnchor="middle"
          dominantBaseline="middle"
          fill="#fff"
          fontSize="12"
          fontWeight="600"
          className="pointer-events-none"
        >
          Cross-Program
        </text>
        <text
          x={centerX}
          y={centerY + 16}
          textAnchor="middle"
          dominantBaseline="middle"
          fill="rgba(255,255,255,0.7)"
          fontSize="10"
          className="pointer-events-none"
        >
          Participation
        </text>
      </svg>
    </div>
  )
}
