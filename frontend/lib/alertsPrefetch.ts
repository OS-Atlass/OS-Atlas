// Email alerts prefetching utility
import { fetchEmailAlerts, EmailAlert } from "@/lib/api"
import { safeSetItem } from "@/lib/cacheManager"

const ALERTS_CACHE_KEY = "email_alerts_cache"
const ALERTS_CACHE_DURATION = 10 * 60 * 1000 // 10 minutes

interface AlertsCache {
  alerts: EmailAlert[]
  timestamp: number
}

let globalAlertsCache: AlertsCache | null = null
let prefetchPromise: Promise<void> | null = null

// Load alerts cache from localStorage
export const loadAlertsCache = (): AlertsCache | null => {
  if (typeof window === "undefined") return null

  try {
    const stored = localStorage.getItem(ALERTS_CACHE_KEY)
    if (stored) {
      const parsed = JSON.parse(stored) as AlertsCache
      const now = Date.now()

      if (now - parsed.timestamp < ALERTS_CACHE_DURATION) {
        globalAlertsCache = parsed
        return parsed
      } else {
        localStorage.removeItem(ALERTS_CACHE_KEY)
      }
    }
  } catch (error) {
    console.error("Failed to load alerts cache:", error)
    localStorage.removeItem(ALERTS_CACHE_KEY)
  }

  return null
}

// Save alerts cache to localStorage
export const saveAlertsCache = (alerts: EmailAlert[]): void => {
  if (typeof window === "undefined") return

  try {
    const cache: AlertsCache = {
      alerts,
      timestamp: Date.now(),
    }

    globalAlertsCache = cache

    const success = safeSetItem(ALERTS_CACHE_KEY, JSON.stringify(cache))
    if (success) {
      console.log("✅ Email alerts cache saved")
    }
  } catch (error) {
    console.error("Failed to save alerts cache:", error)
  }
}

// Get cached alerts
export const getCachedAlerts = (): EmailAlert[] | null => {
  if (globalAlertsCache) {
    const cacheAge = Date.now() - globalAlertsCache.timestamp
    if (cacheAge < ALERTS_CACHE_DURATION) {
      return globalAlertsCache.alerts
    } else {
      globalAlertsCache = null
    }
  }

  // Try loading from localStorage
  const loadedCache = loadAlertsCache()
  return loadedCache?.alerts || null
}

// Prefetch email alerts
export const prefetchAlerts = async (token: string): Promise<void> => {
  // If already prefetching, return existing promise
  if (prefetchPromise) {
    return prefetchPromise
  }

  // Check if we already have fresh cache
  const cached = getCachedAlerts()
  if (cached) {
    const cacheAge = Date.now() - (globalAlertsCache?.timestamp || 0)
    if (cacheAge < ALERTS_CACHE_DURATION / 2) {
      // Don't refetch if cache is less than 5 minutes old
      return Promise.resolve()
    }
  }

  prefetchPromise = (async () => {
    try {
      console.log("🔔 Prefetching email alerts...")
      const response = await fetchEmailAlerts(token)
      saveAlertsCache(response.alerts)
      console.log("✅ Email alerts prefetched")
    } catch (error) {
      console.warn("⚠️ Failed to prefetch email alerts:", error)
      throw error
    } finally {
      prefetchPromise = null
    }
  })()

  return prefetchPromise
}

// Background prefetch with retry logic
export const backgroundPrefetchAlerts = (token: string): void => {
  if (typeof window === "undefined" || !token) return

  const scheduleWork = (callback: () => void) => {
    if ("requestIdleCallback" in window) {
      requestIdleCallback(callback, { timeout: 5000 })
    } else {
      setTimeout(callback, 1000)
    }
  }

  scheduleWork(() => {
    prefetchAlerts(token).catch((error) => {
      console.warn("Background alerts prefetch failed:", error)

      // Retry once after 3 seconds
      setTimeout(() => {
        prefetchAlerts(token).catch(() => {
          console.warn("Alerts prefetch retry also failed")
        })
      }, 3000)
    })
  })
}

// Update alerts cache when alerts are modified
export const updateAlertsCache = (alerts: EmailAlert[]): void => {
  saveAlertsCache(alerts)
}

// Remove alert from cache
export const removeAlertFromCache = (alertId: string): void => {
  if (globalAlertsCache) {
    const updatedAlerts = globalAlertsCache.alerts.filter(
      (alert) => alert._id !== alertId
    )
    saveAlertsCache(updatedAlerts)
  }
}

// Add alert to cache
export const addAlertToCache = (alert: EmailAlert): void => {
  if (globalAlertsCache) {
    const updatedAlerts = [...globalAlertsCache.alerts, alert]
    saveAlertsCache(updatedAlerts)
  }
}

// Clear alerts cache
export const clearAlertsCache = (): void => {
  globalAlertsCache = null
  prefetchPromise = null

  if (typeof window !== "undefined") {
    try {
      localStorage.removeItem(ALERTS_CACHE_KEY)
      console.log("✅ Email alerts cache cleared")
    } catch (error) {
      console.error("Failed to clear alerts cache:", error)
    }
  }
}
