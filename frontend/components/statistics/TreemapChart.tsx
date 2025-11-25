"use client"

import { useState, useMemo } from "react"

interface TreemapData {
  name: string
  value: number
}

interface TreemapChartProps {
  data: TreemapData[]
  onItemClick?: (item: TreemapData) => void
  width?: number
  height?: number
}

interface TreemapNode {
  x: number
  y: number
  width: number
  height: number
  data: TreemapData
}

// Simple squarified treemap algorithm
function squarify(
  children: TreemapData[],
  x: number,
  y: number,
  width: number,
  height: number
): TreemapNode[] {
  if (children.length === 0) return []

  const total = children.reduce((sum, item) => sum + item.value, 0)
  const area = width * height

  // Sort by value descending
  const sorted = [...children].sort((a, b) => b.value - a.value)

  const nodes: TreemapNode[] = []
  let row: TreemapData[] = []
  let rowArea = 0
  const currentX = x
  let currentY = y
  const remainingWidth = width

  for (const item of sorted) {
    const itemArea = (item.value / total) * area
    const newRow = [...row, item]
    const newRowArea = rowArea + itemArea

    // Calculate aspect ratio for new row
    const rowWidth = remainingWidth
    const rowHeight = newRowArea / rowWidth
    const worstAspect = Math.max(
      ...newRow.map((i) => {
        const iArea = (i.value / total) * area
        const iWidth = iArea / rowHeight
        return Math.max(iWidth / rowHeight, rowHeight / iWidth)
      })
    )

    // Calculate aspect ratio for current row
    const currentRowHeight = rowArea / rowWidth
    const currentWorstAspect =
      row.length > 0
        ? Math.max(
            ...row.map((i) => {
              const iArea = (i.value / total) * area
              const iWidth = iArea / currentRowHeight
              return Math.max(
                iWidth / currentRowHeight,
                currentRowHeight / iWidth
              )
            })
          )
        : Infinity

    if (worstAspect < currentWorstAspect || row.length === 0) {
      // Add to current row
      row = newRow
      rowArea = newRowArea
    } else {
      // Layout current row and start new row
      const rowHeight = rowArea / remainingWidth
      let itemX = currentX
      for (const rowItem of row) {
        const itemArea = (rowItem.value / total) * area
        const itemWidth = itemArea / rowHeight
        nodes.push({
          x: itemX,
          y: currentY,
          width: itemWidth,
          height: rowHeight,
          data: rowItem,
        })
        itemX += itemWidth
      }
      currentY += rowHeight
      row = [item]
      rowArea = itemArea
    }
  }

  // Layout remaining row
  if (row.length > 0) {
    const rowHeight = rowArea / remainingWidth
    let itemX = currentX
    for (const rowItem of row) {
      const itemArea = (rowItem.value / total) * area
      const itemWidth = itemArea / rowHeight
      nodes.push({
        x: itemX,
        y: currentY,
        width: itemWidth,
        height: rowHeight,
        data: rowItem,
      })
      itemX += itemWidth
    }
  }

  return nodes
}

export function TreemapChart({
  data,
  onItemClick,
  width = 800,
  height = 400,
}: TreemapChartProps) {
  const [hoveredItem, setHoveredItem] = useState<string | null>(null)

  const nodes = useMemo(() => {
    if (data.length === 0) return []
    return squarify(data, 0, 0, width, height)
  }, [data, width, height])

  const maxValue = useMemo(
    () => Math.max(...data.map((d) => d.value), 1),
    [data]
  )

  const getColor = (value: number, index: number) => {
    const intensity = value / maxValue
    const colors = [
      "#B899D6",
      "#8A6FA0",
      "#6B46C1",
      "#9333EA",
      "#A855F7",
      "#C084FC",
      "#D8B4FE",
      "#E9D5FF",
      "#F3E8FF",
      "#FAF5FF",
    ]
    const baseColor = colors[index % colors.length]
    // Adjust opacity based on value
    const opacity = 0.3 + intensity * 0.7
    return (
      baseColor +
      Math.round(opacity * 255)
        .toString(16)
        .padStart(2, "0")
    )
  }

  if (data.length === 0) {
    return (
      <div className="h-full w-full flex items-center justify-center text-white/40">
        <p>No data available</p>
      </div>
    )
  }

  return (
    <div className="w-full h-full">
      <svg width={width} height={height} className="w-full h-full">
        {nodes.map((node, index) => {
          const isHovered = hoveredItem === node.data.name
          const color = getColor(node.data.value, index)
          const percentage = ((node.data.value / maxValue) * 100).toFixed(1)

          return (
            <g key={node.data.name}>
              <rect
                x={node.x}
                y={node.y}
                width={node.width}
                height={node.height}
                fill={color}
                stroke={isHovered ? "#fff" : "rgba(255,255,255,0.2)"}
                strokeWidth={isHovered ? 2 : 1}
                rx={4}
                className="cursor-pointer transition-all"
                onMouseEnter={() => setHoveredItem(node.data.name)}
                onMouseLeave={() => setHoveredItem(null)}
                onClick={() => onItemClick?.(node.data)}
                style={{
                  filter: isHovered ? "brightness(1.2)" : "none",
                }}
              />
              {node.width > 60 && node.height > 30 && (
                <text
                  x={node.x + node.width / 2}
                  y={node.y + node.height / 2 - 6}
                  textAnchor="middle"
                  fill="#fff"
                  fontSize="12"
                  fontWeight="600"
                  className="pointer-events-none"
                >
                  {node.data.name}
                </text>
              )}
              {node.width > 60 && node.height > 30 && (
                <text
                  x={node.x + node.width / 2}
                  y={node.y + node.height / 2 + 10}
                  textAnchor="middle"
                  fill="rgba(255,255,255,0.8)"
                  fontSize="10"
                  className="pointer-events-none"
                >
                  {node.data.value} ({percentage}%)
                </text>
              )}
            </g>
          )
        })}
      </svg>
    </div>
  )
}
