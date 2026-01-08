"use client"

import { motion } from "framer-motion"

export default function ComingSoon() {
  return (
    <main className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-black selection:bg-white/10">
      {/* Background radial gradient for depth */}
      <div className="absolute inset-0 z-0 bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-neutral-900 via-black to-black opacity-50" />

      {/* Animated background blur element */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: [0.1, 0.15, 0.1] }}
        transition={{ duration: 5, repeat: Infinity, ease: "easeInOut" }}
        className="absolute top-1/2 left-1/2 -z-10 h-[500px] w-[500px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-blue-500/10 blur-[120px]"
      />

      <div className="relative z-10 flex flex-col items-center text-center px-4">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
        >
          <span className="mb-4 inline-block rounded-full bg-neutral-900 px-3 py-1 text-xs font-medium tracking-tight text-neutral-400 ring-1 ring-white/10">
            Phase 1
          </span>
        </motion.div>

        <motion.h1
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.1, ease: [0.16, 1, 0.3, 1] }}
          className="bg-gradient-to-b from-white to-white/50 bg-clip-text text-5xl font-bold tracking-tighter text-transparent sm:text-7xl lg:text-8xl"
        >
          Coming Soon
        </motion.h1>

        <motion.p
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.2, ease: [0.16, 1, 0.3, 1] }}
          className="mt-6 max-w-[600px] text-lg text-neutral-400 sm:text-xl"
        >
          The next generation of open-source discovery is under construction.
          Stay tuned for something remarkable.
        </motion.p>

        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 1, delay: 0.5 }}
          className="mt-12 flex items-center gap-4 text-xs font-medium uppercase tracking-[0.2em] text-neutral-500"
        >
          <span>OS Atlas</span>
          <span className="h-4 w-[1px] bg-neutral-800" />
          <span>2026</span>
        </motion.div>
      </div>

      {/* Decorative lines at top and bottom */}
      <div className="absolute top-0 left-0 h-px w-full bg-gradient-to-r from-transparent via-neutral-800 to-transparent opacity-20" />
      <div className="absolute bottom-0 left-0 h-px w-full bg-gradient-to-r from-transparent via-neutral-800 to-transparent opacity-20" />
    </main>
  )
}
