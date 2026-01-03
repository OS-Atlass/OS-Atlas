"use client"

import React from "react"
import { motion } from "framer-motion"

export function Newsletter() {
    return (
        <section className="px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto mt-20 mb-32">
            <motion.div
                initial={{ opacity: 0, y: 40 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.8, ease: "easeOut" }}
                className="relative p-12 md:p-24 rounded-xl overflow-hidden border border-white/5 bg-zinc-950/50 backdrop-blur-xl"
            >
                {/* Decorative Inner Spotlight */}
                <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-cyan-500/5 blur-[120px] -translate-y-1/2 translate-x-1/2 rounded-full pointer-events-none" />
                <div className="absolute bottom-0 left-0 w-[400px] h-[400px] bg-white/5 blur-[100px] translate-y-1/2 -translate-x-1/2 rounded-full pointer-events-none" />

                <div className="relative z-10 max-w-3xl">
                    <motion.div
                        initial={{ opacity: 0, x: -20 }}
                        whileInView={{ opacity: 1, x: 0 }}
                        viewport={{ once: true }}
                        transition={{ delay: 0.2, duration: 0.6 }}
                    >
                        <h2 className="text-4xl md:text-7xl font-black mb-8 leading-[1.05] tracking-tighter">
                            Join the elite circle <br />
                            <span className="text-gray-500">of contributors.</span>
                        </h2>
                        <p className="text-gray-400 text-lg md:text-xl mb-12 font-medium max-w-xl leading-relaxed">
                            Get exclusive technical insights, program leaks, and mentorship hacks delivered to your encrypted inbox.
                        </p>
                    </motion.div>

                    <motion.form
                        initial={{ opacity: 0, y: 20 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={{ once: true }}
                        transition={{ delay: 0.4, duration: 0.6 }}
                        className="flex flex-col sm:flex-row gap-4 group/form"
                    >
                        <div className="relative flex-grow">
                            <input
                                type="email"
                                placeholder="your@encrypted.email"
                                className="w-full px-8 py-5 bg-white/[0.03] border border-white/10 rounded-xl focus:outline-none focus:border-white/30 focus:bg-white/[0.05] transition-all font-bold text-sm tracking-wide placeholder:text-gray-600"
                                required
                            />
                        </div>
                        <button className="relative px-10 py-5 bg-white text-black font-black rounded-xl hover:bg-cyan-50 transition-all active:scale-95 shadow-2xl shadow-white/5 overflow-hidden group/btn">
                            <span className="relative z-10">Get Access Now</span>
                            <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent -translate-x-full group-hover/btn:translate-x-full transition-transform duration-1000" />
                        </button>
                    </motion.form>

                    <motion.p
                        initial={{ opacity: 0 }}
                        whileInView={{ opacity: 1 }}
                        viewport={{ once: true }}
                        transition={{ delay: 0.6, duration: 0.6 }}
                        className="mt-8 text-[10px] text-gray-500 font-bold uppercase tracking-[0.2em] flex items-center gap-3"
                    >
                        <span className="w-8 h-[1px] bg-gray-800" />
                        Zero spam. Just pure open source value.
                    </motion.p>
                </div>
            </motion.div>
        </section>
    )
}
