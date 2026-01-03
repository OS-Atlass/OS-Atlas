"use client"

import { motion } from "framer-motion"

import RotatingText from "@/components/RotatingText"
import TextType from "@/components/TextType"

export const HeroSection = () => {
    const containerVariants = {
        hidden: { opacity: 0 },
        visible: {
            opacity: 1,
            transition: {
                staggerChildren: 0.2,
                delayChildren: 0.3,
            },
        },
    }

    const itemVariants = {
        hidden: { opacity: 0, y: 20 },
        visible: {
            opacity: 1,
            y: 0,
            transition: { duration: 0.8, ease: [0.22, 1, 0.36, 1] as const },
        },
    }

    return (
        <section className="relative pt-[120px] pb-20 lg:pt-[100px] lg:pb-32 overflow-hidden">
            <div className="container mx-auto px-6 relative z-10">
                <motion.div
                    variants={containerVariants}
                    initial="hidden"
                    animate="visible"
                    className="max-w-5xl mx-auto text-center mb-16 lg:mb-24"
                >
                    {/* Badge */}
                    <motion.div
                        variants={itemVariants}
                        className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-green-500/10 border border-green-500/20 mb-8"
                    >
                        <span className="relative flex h-2 w-2">
                            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
                            <span className="relative inline-flex rounded-full h-2 w-2 bg-green-500"></span>
                        </span>
                        <span className="text-[10px] font-black uppercase tracking-[0.2em] text-green-500">
                            Community First. Contribution Always.
                        </span>
                    </motion.div>

                    {/* Headline */}
                    <motion.h1
                        variants={itemVariants}
                        className="text-5xl lg:text-[80px] font-black tracking-tight text-white mb-8 leading-[1.1] sm:leading-[0.9] flex flex-col sm:flex-row flex-wrap justify-center items-center sm:gap-x-2"
                    >
                        <span className="flex items-center gap-x-2">
                            Build
                            <RotatingText
                                texts={["Better.", "Learn.", "Faster."]}
                                mainClassName="overflow-visible inline-flex"
                                style={{ perspective: "1000px" }}
                                splitLevelClassName="overflow-visible"
                                elementLevelClassName="text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 via-white to-purple-400 py-1"
                                staggerDuration={0}
                                splitBy="words"
                                rotationInterval={3000}
                                initial={{ opacity: 0, x: -20, filter: "blur(10px)" }}
                                animate={{ opacity: 1, x: 0, filter: "blur(0px)" }}
                                exit={{ opacity: 0, x: 20, filter: "blur(10px)" }}
                                transition={{ type: "spring", damping: 20, stiffness: 150 }}
                            />
                        </span>
                        <span className="sm:ml-2">Contribute Smarter.</span>
                    </motion.h1>

                    {/* Subheadline */}
                    <div className="text-gray-400 text-lg lg:text-xl max-w-2xl mx-auto mb-12 font-medium leading-relaxed min-h-[3.5rem] lg:min-h-[3rem]">
                        <TextType
                            text="Your all-in-one platform for open-source discovery, mentorship, analytics, and community."
                            typingSpeed={30}
                            loop={false}
                            showCursor={true}
                            cursorCharacter="_"
                            cursorClassName="text-cyan-500"
                            initialDelay={1500}
                        />
                    </div>
                </motion.div>
            </div>

            {/* Background Decorations */}
            <div className="absolute top-1/4 -left-64 w-96 h-96 bg-cyan-500/10 blur-[120px] rounded-full pointer-events-none"></div>
            <div className="absolute bottom-1/4 -right-64 w-96 h-96 bg-purple-500/10 blur-[120px] rounded-full pointer-events-none"></div>
        </section>
    )
}
