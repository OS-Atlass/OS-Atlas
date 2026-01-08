"use client"

import { useState, useEffect } from "react"
import { motion } from "framer-motion"
import Counter from "./Counter"

interface TimeLeft {
  days: number
  hours: number
  minutes: number
  seconds: number
}

export function CountdownTimer({ targetDate }: { targetDate: string }) {
  const [timeLeft, setTimeLeft] = useState<TimeLeft | null>(null)
  const [isMobile, setIsMobile] = useState(false)

  useEffect(() => {
    const checkMobile = () => setIsMobile(window.innerWidth < 640)
    checkMobile()
    window.addEventListener("resize", checkMobile)

    const calculateTimeLeft = () => {
      const difference = +new Date(targetDate) - +new Date()

      if (difference > 0) {
        setTimeLeft({
          days: Math.floor(difference / (1000 * 60 * 60 * 24)),
          hours: Math.floor((difference / (1000 * 60 * 60)) % 24),
          minutes: Math.floor((difference / 1000 / 60) % 60),
          seconds: Math.floor((difference / 1000) % 60),
        })
      } else {
        setTimeLeft({ days: 0, hours: 0, minutes: 0, seconds: 0 })
      }
    }

    calculateTimeLeft()
    const timer = setInterval(calculateTimeLeft, 1000)

    return () => {
      clearInterval(timer)
      window.removeEventListener("resize", checkMobile)
    }
  }, [targetDate])

  if (!timeLeft) return null

  const items = [
    { label: "Days", value: timeLeft.days },
    { label: "Hours", value: timeLeft.hours },
    { label: "Mins", value: timeLeft.minutes },
    { label: "Secs", value: timeLeft.seconds },
  ]

  return (
    <div className="flex flex-nowrap gap-4 sm:gap-8 overflow-x-auto scrollbar-hide py-2">
      {items.map((item, index) => {
        // Calculate progress for the bar
        let progress = 0
        if (item.label === "Secs") progress = (item.value / 60) * 100
        else if (item.label === "Mins") progress = (item.value / 60) * 100
        else if (item.label === "Hours") progress = (item.value / 24) * 100
        else if (item.label === "Days")
          progress = Math.min((item.value / 30) * 100, 100)

        return (
          <motion.div
            key={item.label}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.1, duration: 0.6 }}
            className="group relative"
          >
            {/* Technical Corner Accents */}
            <div className="absolute -top-1 -left-1 h-3 w-3 border-t-2 border-l-2 border-white/20 transition-colors group-hover:border-white/50" />
            <div className="absolute -top-1 -right-1 h-3 w-3 border-t-2 border-r-2 border-white/20 transition-colors group-hover:border-white/50" />
            <div className="absolute -bottom-1 -left-1 h-3 w-3 border-b-2 border-l-2 border-white/20 transition-colors group-hover:border-white/50" />
            <div className="absolute -bottom-1 -right-1 h-3 w-3 border-b-2 border-r-2 border-white/20 transition-colors group-hover:border-white/50" />

            <div className="relative flex flex-col items-center bg-neutral-900/60 backdrop-blur-md border border-white/5 px-6 py-4 rounded-sm min-w-[90px] sm:min-w-[130px] transition-all duration-300 group-hover:bg-neutral-900/80 overflow-hidden">
              {/* Scanning line effect */}
              <div className="absolute inset-0 bg-gradient-to-b from-transparent via-white/[0.03] to-transparent h-[200%] w-full animate-[scan_4s_linear_infinite] pointer-events-none" />

              <div className="relative z-10 flex items-center justify-center h-[60px] sm:h-[80px]">
                <Counter
                  value={item.value}
                  fontSize={isMobile ? 36 : 56}
                  fontWeight={950}
                  textColor="white"
                  gap={2}
                  padding={0}
                  places={item.value < 10 ? [10, 1] : undefined}
                  gradientFrom="transparent"
                  gradientTo="transparent"
                  containerStyle={{ display: "flex", justifyContent: "center" }}
                  counterStyle={{
                    letterSpacing: "-0.02em",
                    fontFamily: "monospace",
                  }}
                />
              </div>

              <div className="mt-2 flex flex-col items-center gap-2 w-full">
                <span className="text-[10px] font-bold uppercase tracking-[0.4em] text-neutral-500 group-hover:text-neutral-300 transition-colors">
                  {item.label}
                </span>

                {/* Bottom Progress Bar */}
                <div className="h-[2px] w-full bg-neutral-800 rounded-full overflow-hidden">
                  <motion.div
                    className="h-full bg-white/40"
                    initial={{ width: 0 }}
                    animate={{ width: `${progress}%` }}
                    transition={{ duration: 1 }}
                  />
                </div>
              </div>

              {/* Decorative ID tag */}
              <div className="absolute top-1 right-2 text-[6px] font-mono text-neutral-700 tracking-tighter">
                OS_UNIT_0{index + 1}
              </div>
            </div>
          </motion.div>
        )
      })}

      <style jsx global>{`
        @keyframes scan {
          0% {
            transform: translateY(-100%);
          }
          100% {
            transform: translateY(100%);
          }
        }
      `}</style>
    </div>
  )
}
