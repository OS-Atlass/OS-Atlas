"use client"

import { useEffect, useRef } from "react"
import anime from "animejs"
import NextImage from "next/image"
import PillNav from "@/components/PillNav"

interface HeroSectionProps {
    setIsSubscribeOpen: (isOpen: boolean) => void
}

export default function HeroSection({ setIsSubscribeOpen }: HeroSectionProps) {
    const textRef = useRef<HTMLDivElement>(null)
    const subTextRef = useRef<HTMLDivElement>(null)
    const glowRef = useRef<HTMLDivElement>(null)
    const rimRef = useRef<HTMLDivElement>(null)

    useEffect(() => {
        // Text reveal animation
        if (textRef.current) {
            anime({
                targets: textRef.current.querySelectorAll(".letter"),
                opacity: [0, 1],
                translateY: [20, 0],
                delay: anime.stagger(100, { start: 500 }),
                duration: 1500,
                easing: "easeOutExpo",
            })
        }

        if (subTextRef.current) {
            anime({
                targets: subTextRef.current,
                opacity: [0, 1],
                translateY: [20, 0],
                delay: 1500,
                duration: 1500,
                easing: "easeOutExpo",
            })
        }

        // Pulse animation for the glow
        if (glowRef.current) {
            anime({
                targets: glowRef.current,
                opacity: [0.4, 0.6, 0.4],
                scale: [1, 1.1, 1],
                duration: 4000,
                easing: "easeInOutSine",
                loop: true,
            })
        }

        // Subtle pulse for the rim light
        if (rimRef.current) {
            anime({
                targets: rimRef.current,
                opacity: [0.8, 1, 0.8],
                duration: 5000,
                easing: "easeInOutSine",
                loop: true,
            })
        }
    }, [])

    return (
        <section className="relative w-full h-screen flex flex-col items-center justify-center z-10 snap-start shrink-0">
            {/* Black Hole Visual */}
            <div className="relative mb-4 flex items-center justify-center mt-24">
                {/* The Glow/Eclipse effect (Back Light) */}
                <div
                    ref={glowRef}
                    className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[50vw] h-[50vw] max-w-[500px] max-h-[500px] rounded-full bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-white via-gray-400 to-transparent blur-[80px] opacity-80"
                />

                {/* The Black Hole (Shadow) - Main Circle */}
                <div
                    className="relative z-50 w-[40vw] h-[40vw] max-w-[400px] max-h-[400px] rounded-full bg-black shadow-[0_0_60px_-5px_rgba(255,255,255,0.5)] flex items-center justify-center overflow-hidden"
                    style={{ backgroundColor: '#000000', opacity: 1 }}
                >
                    {/* Inner shadow to create depth */}
                    <div className="absolute inset-0 rounded-full shadow-[inset_0_20px_50px_rgba(0,0,0,0.9)] z-20"></div>

                    {/* Logo in the center */}
                    <div className="relative w-1/2 h-1/2 opacity-80 hover:opacity-100 transition-opacity duration-500 z-10">
                        <NextImage
                            src="/Logo_Light.png"
                            alt="Logo"
                            fill
                            className="object-contain"
                        />
                    </div>
                </div>
            </div>

            {/* Text Content */}
            <div className="relative z-20 text-center flex flex-col items-center gap-6 mt-4 md:mt-8">
                <h1
                    ref={textRef}
                    className="text-white text-2xl md:text-4xl font-light tracking-[0.6em] md:tracking-[0.8em] ml-[0.6em] md:ml-[0.8em]"
                >
                    {"COMING SOON".split("").map((char, i) => (
                        <span key={i} className="letter inline-block opacity-0">
                            {char === " " ? "\u00A0" : char}
                        </span>
                    ))}
                </h1>

                <p
                    ref={subTextRef}
                    className="text-gray-400 text-sm md:text-base tracking-[0.4em] md:tracking-[0.6em] uppercase opacity-0 ml-[0.4em] md:ml-[0.6em] font-medium"
                >
                    OS ATLAS
                </p>

                {/* Subscribe Button (PillNav) */}
                <div className="mt-8 opacity-0 animate-fade-in-up" style={{ animationDelay: "1s", animationFillMode: "forwards" }}>
                    <PillNav
                        items={[
                            {
                                label: "SUBSCRIBE",
                                onClick: () => setIsSubscribeOpen(true),
                                className: "text-black font-medium tracking-[0.2em]"
                            }
                        ]}
                        baseColor="#000000"
                        pillColor="#ffffff"
                        hoveredPillTextColor="#ffffff"
                        pillTextColor="#000000"
                        navHeight="56px"
                        itemPadding="40px"
                        isInline={true}
                        borderRadius="12px"
                        disableMobile={true}
                    />
                </div>
            </div>
        </section>
    )
}
