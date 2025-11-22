import { useEffect, useRef, useCallback } from "react"
import { useRouter } from "next/navigation"

const INACTIVITY_TIMEOUT = 60 * 1000 // 60 seconds in milliseconds

export function useAdminInactivity() {
  const router = useRouter()
  const timeoutRef = useRef<NodeJS.Timeout | null>(null)

  const resetTimer = useCallback(() => {
    // Clear existing timeout
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current)
    }

    // Set new timeout
    timeoutRef.current = setTimeout(() => {
      // Clear admin session
      localStorage.removeItem("admin_token")
      localStorage.removeItem("admin_user")

      // Redirect to login
      router.push("/pgpnsn/login")
    }, INACTIVITY_TIMEOUT)
  }, [router])

  useEffect(() => {
    // Check if we're on an admin page
    const adminToken = localStorage.getItem("admin_token")
    if (!adminToken) {
      return
    }

    // Events that indicate user activity
    const events = [
      "mousedown",
      "mousemove",
      "keypress",
      "scroll",
      "touchstart",
      "click",
    ]

    // Set initial timer
    resetTimer()

    // Add event listeners
    events.forEach((event) => {
      window.addEventListener(event, resetTimer, true)
    })

    // Cleanup
    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current)
      }
      events.forEach((event) => {
        window.removeEventListener(event, resetTimer, true)
      })
    }
  }, [router, resetTimer])
}
