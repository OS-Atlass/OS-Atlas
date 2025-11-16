"use client"

import { useState } from "react"
import { motion } from "framer-motion"
import { ArrowRight, Users, Building2 } from "lucide-react"
import ProgramSelectionModal from "@/components/ProgramSelectionModal"

export default function CTA() {
  const [showModal, setShowModal] = useState(false)

  return (
    <>
      <ProgramSelectionModal
        isOpen={showModal}
        onClose={() => setShowModal(false)}
      />
      <section className="relative py-24">
        <div className="relative z-10 max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.8 }}
            className="inline-flex items-center space-x-2 px-5 py-2.5 bg-[#271E37]/40 backdrop-blur-md border border-[#8A6FA0]/30 text-white rounded-full text-sm font-semibold mb-6 shadow-lg"
          >
            <Users className="w-4 h-4" />
            <span>
              Join 1,000+ developers tracking open-source opportunities!
            </span>
          </motion.div>

          <motion.h2
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.8, delay: 0.2 }}
            className="text-4xl sm:text-5xl lg:text-6xl font-extrabold mb-6 leading-tight"
          >
            <span className="bg-gradient-to-r from-white via-[#B899D6] to-white bg-clip-text text-transparent drop-shadow-sm">
              Ready to Start Your
            </span>
            <br />
            <span className="bg-gradient-to-r from-[#8A6FA0] via-[#B899D6] to-[#8A6FA0] bg-clip-text text-transparent animate-gradient bg-[length:200%_auto]">
              Open Source Journey?
            </span>
          </motion.h2>

          <motion.p
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.8, delay: 0.4 }}
            className="text-xl text-white/90 mb-10 max-w-2xl mx-auto leading-relaxed font-medium"
          >
            Discover thousands of organizations, filter by technologies and
            programs, and find the perfect open-source opportunity for your
            journey.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.8, delay: 0.6 }}
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
          >
            <button
              onClick={() => setShowModal(true)}
              className="group relative inline-flex items-center space-x-3 px-10 py-5 bg-gradient-to-r from-[#533F67] via-[#8A6FA0] to-[#533F67] bg-[length:200%_auto] text-white rounded-2xl font-bold text-lg hover:bg-[position:100%_0] transition-all duration-500 shadow-[0_20px_60px_rgba(138,111,160,0.4)] hover:shadow-[0_25px_80px_rgba(138,111,160,0.6)] border-2 border-[#8A6FA0]/50 backdrop-blur-sm overflow-hidden"
            >
              <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-700" />
              <Building2 className="w-6 h-6 relative z-10" />
              <span className="relative z-10">Explore Organizations</span>
              <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform relative z-10" />
            </button>
          </motion.div>
        </div>
      </section>
    </>
  )
}
