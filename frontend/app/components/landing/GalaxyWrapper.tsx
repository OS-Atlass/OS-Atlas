"use client"

import Galaxy from "./Galaxy"

export default function GalaxyWrapper() {
  return (
    <div className="absolute inset-0 opacity-40 pointer-events-none">
      <Galaxy
        density={1.2}
        glowIntensity={0.5}
        saturation={0.8}
        hueShift={220}
        mouseInteraction={true}
        mouseRepulsion={true}
        twinkleIntensity={0.5}
        rotationSpeed={0.05}
        transparent={true}
      />
    </div>
  )
}

