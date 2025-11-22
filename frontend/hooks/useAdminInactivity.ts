import { useEffect, useRef, useCallback, useState } from "react"
import { useRouter } from "next/navigation"

// Configurable timeout durations (in milliseconds)
// Can be overridden via environment variables
const WARNING_TIMEOUT =
  typeof window !== "undefined" && process.env.NEXT_PUBLIC_ADMIN_WARNING_TIMEOUT
    ? parseInt(process.env.NEXT_PUBLIC_ADMIN_WARNING_TIMEOUT, 10) * 1000
    : 13 * 60 * 1000 // 13 minutes default

const LOGOUT_TIMEOUT =
  typeof window !== "undefined" && process.env.NEXT_PUBLIC_ADMIN_LOGOUT_TIMEOUT
    ? parseInt(process.env.NEXT_PUBLIC_ADMIN_LOGOUT_TIMEOUT, 10) * 1000
    : 15 * 60 * 1000 // 15 minutes default

export interface InactivityWarningState {
  showWarning: boolean
  countdown: number // seconds remaining until logout
}

export function useAdminInactivity(
  warningTimeout?: number,
  logoutTimeout?: number
) {
  const router = useRouter()
  const warningTimeoutRef = useRef<NodeJS.Timeout | null>(null)
  const logoutTimeoutRef = useRef<NodeJS.Timeout | null>(null)
  const countdownIntervalRef = useRef<NodeJS.Timeout | null>(null)
  const [warningState, setWarningState] = useState<InactivityWarningState>({
    showWarning: false,
    countdown: 0,
  })

  // Use provided timeouts or defaults
  const effectiveWarningTimeout = warningTimeout ?? WARNING_TIMEOUT
  const effectiveLogoutTimeout = logoutTimeout ?? LOGOUT_TIMEOUT
  const effectiveCountdownDuration =
    effectiveLogoutTimeout - effectiveWarningTimeout

  const clearAllTimers = useCallback(() => {
    if (warningTimeoutRef.current) {
      clearTimeout(warningTimeoutRef.current)
      warningTimeoutRef.current = null
    }
    if (logoutTimeoutRef.current) {
      clearTimeout(logoutTimeoutRef.current)
      logoutTimeoutRef.current = null
    }
    if (countdownIntervalRef.current) {
      clearInterval(countdownIntervalRef.current)
      countdownIntervalRef.current = null
    }
  }, [])

  const performLogout = useCallback(() => {
    // Clear all timers before logout
    clearAllTimers()

    // Clear admin session
    localStorage.removeItem("admin_token")
    localStorage.removeItem("admin_user")

    // Redirect to login
    router.push("/pgpnsn/login")
  }, [router, clearAllTimers])

  const resetTimer = useCallback(() => {
    // Clear all existing timers
    clearAllTimers()

    // Hide warning if it was showing
    setWarningState({ showWarning: false, countdown: 0 })

    // Set warning timeout
    warningTimeoutRef.current = setTimeout(() => {
      // Show warning and start countdown
      setWarningState({
        showWarning: true,
        countdown: Math.floor(effectiveCountdownDuration / 1000),
      })

      // Start countdown interval
      let remainingSeconds = Math.floor(effectiveCountdownDuration / 1000)
      countdownIntervalRef.current = setInterval(() => {
        remainingSeconds -= 1
        if (remainingSeconds <= 0) {
          if (countdownIntervalRef.current) {
            clearInterval(countdownIntervalRef.current)
            countdownIntervalRef.current = null
          }
          performLogout()
        } else {
          setWarningState({
            showWarning: true,
            countdown: remainingSeconds,
          })
        }
      }, 1000)

      // Set final logout timeout
      logoutTimeoutRef.current = setTimeout(() => {
        performLogout()
      }, effectiveCountdownDuration)
    }, effectiveWarningTimeout)
  }, [
    clearAllTimers,
    effectiveWarningTimeout,
    effectiveCountdownDuration,
    performLogout,
  ])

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

    // Add event listeners
    events.forEach((event) => {
      window.addEventListener(event, resetTimer, true)
    })

    // Set initial timer after listeners are attached
    // Using requestAnimationFrame to defer state update and avoid setState-in-effect warning
    const rafId = requestAnimationFrame(() => {
      resetTimer()
    })

    // Cleanup
    return () => {
      cancelAnimationFrame(rafId)
      clearAllTimers()
      events.forEach((event) => {
        window.removeEventListener(event, resetTimer, true)
      })
    }
  }, [router, resetTimer, clearAllTimers])

  return warningState
}
