"use client"

import { useEffect, useRef } from "react"

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:4000"

export function useActivityTracker() {
    const lastActivityRef = useRef<number>(Date.now())
    const heartbeatIntervalRef = useRef<NodeJS.Timeout | null>(null)

    useEffect(() => {
        // Update last activity time on user interaction
        const updateActivity = () => {
            lastActivityRef.current = Date.now()
            // console.log("Activity detected") // Uncomment for verbose debugging
        }

        // Attach listeners to window
        window.addEventListener("mousemove", updateActivity)
        window.addEventListener("keydown", updateActivity)
        window.addEventListener("click", updateActivity)
        window.addEventListener("scroll", updateActivity)

        // Send heartbeat every minute if user has been active in the last minute
        heartbeatIntervalRef.current = setInterval(async () => {
            const timeSinceLastActivity = Date.now() - lastActivityRef.current
            const ONE_MINUTE = 60 * 1000

            console.log("ActivityTracker: Checking activity...", {
                timeSinceLastActivity,
                isActive: timeSinceLastActivity < ONE_MINUTE
            })

            // Only send heartbeat if user was active in the last minute
            if (timeSinceLastActivity < ONE_MINUTE) {
                const token = localStorage.getItem("auth_token")
                if (token) {
                    try {
                        console.log("ActivityTracker: Sending heartbeat...")
                        const res = await fetch(`${API_BASE_URL}/user/heartbeat`, {
                            method: "POST",
                            headers: {
                                Authorization: `Bearer ${token}`,
                                "Content-Type": "application/json",
                            },
                        })
                        if (res.ok) {
                            console.log("ActivityTracker: Heartbeat sent successfully")
                        } else {
                            console.error("ActivityTracker: Heartbeat failed", await res.text())
                        }
                    } catch (error) {
                        console.error("ActivityTracker: Failed to send heartbeat:", error)
                    }
                } else {
                    console.log("ActivityTracker: No token found")
                }
            }
        }, 60000) // Check every minute

        return () => {
            window.removeEventListener("mousemove", updateActivity)
            window.removeEventListener("keydown", updateActivity)
            window.removeEventListener("click", updateActivity)
            window.removeEventListener("scroll", updateActivity)
            if (heartbeatIntervalRef.current) {
                clearInterval(heartbeatIntervalRef.current)
            }
        }
    }, [])
}
