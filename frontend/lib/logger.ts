// Production-safe logging utility for frontend
// Only logs in development or when explicitly enabled

interface LogContext {
  component?: string
  action?: string
  userId?: string
}

class FrontendLogger {
  private isDevelopment: boolean
  private isDebugEnabled: boolean

  constructor() {
    this.isDevelopment = process.env.NODE_ENV !== "production"
    this.isDebugEnabled = process.env.NEXT_PUBLIC_DEBUG_LOGS === "true"
  }

  private shouldLog(level: "info" | "warn" | "error" | "debug"): boolean {
    if (level === "error") return true // Always log errors
    if (level === "warn") return this.isDevelopment // Warnings only in dev
    if (level === "debug") return this.isDebugEnabled
    return this.isDevelopment // Info logs only in development
  }

  private sanitizeData(data: unknown): unknown {
    if (typeof data !== "object" || data === null) {
      return data
    }

    const sanitized = { ...data }

    // Remove sensitive fields
    const sensitiveFields = [
      "password",
      "token",
      "access_token",
      "refresh_token",
      "secret",
      "apiKey",
      "api_key",
      "authorization",
      "cookie",
      "session",
      "email",
      "phone",
      "ssn",
      "credit_card",
      "cvv",
    ]

    const redactValue = (obj: Record<string, unknown>, key: string) => {
      if (sensitiveFields.some((field) => key.toLowerCase().includes(field))) {
        obj[key] = "[REDACTED]"
      } else if (typeof obj[key] === "object" && obj[key] !== null) {
        obj[key] = this.sanitizeData(obj[key])
      }
    }

    if (Array.isArray(sanitized)) {
      return sanitized.map((item) => this.sanitizeData(item))
    }

    Object.keys(sanitized).forEach((key) => redactValue(sanitized, key))
    return sanitized
  }

  private formatMessage(
    level: string,
    message: string,
    context?: LogContext
  ): string {
    const timestamp = new Date().toISOString()
    const contextStr = context ? ` [${context.component || "unknown"}]` : ""
    return `[${timestamp}] ${level.toUpperCase()}${contextStr}: ${message}`
  }

  info(message: string, data?: unknown, context?: LogContext): void {
    if (!this.shouldLog("info")) return

    const sanitizedData = data ? this.sanitizeData(data) : undefined
    console.log(this.formatMessage("info", message, context))
    if (sanitizedData) {
      console.log("  Data:", sanitizedData)
    }
  }

  warn(message: string, data?: unknown, context?: LogContext): void {
    if (!this.shouldLog("warn")) return

    const sanitizedData = data ? this.sanitizeData(data) : undefined
    console.warn(this.formatMessage("warn", message, context))
    if (sanitizedData) {
      console.warn("  Data:", sanitizedData)
    }
  }

  error(message: string, error?: unknown, context?: LogContext): void {
    if (!this.shouldLog("error")) return

    console.error(this.formatMessage("error", message, context))
    if (error) {
      if (error instanceof Error) {
        console.error("  Error:", error.message)
        if (this.isDevelopment) {
          console.error("  Stack:", error.stack)
        }
      } else {
        console.error("  Error:", this.sanitizeData(error))
      }
    }
  }

  debug(message: string, data?: unknown, context?: LogContext): void {
    if (!this.shouldLog("debug")) return

    const sanitizedData = data ? this.sanitizeData(data) : undefined
    console.log(this.formatMessage("debug", message, context))
    if (sanitizedData) {
      console.log("  Data:", sanitizedData)
    }
  }

  // Auth-specific logging
  auth(event: string, success: boolean, context?: LogContext): void {
    if (!this.isDevelopment) return

    const status = success ? "SUCCESS" : "FAILURE"
    this.info(`Auth ${event}: ${status}`, undefined, context)
  }

  // API call logging
  api(method: string, url: string, status: number, duration?: number): void {
    if (!this.isDevelopment) return

    const durationStr = duration ? ` (${duration}ms)` : ""
    this.debug(`API ${method} ${url} - ${status}${durationStr}`)
  }
}

// Export singleton instance
export const logger = new FrontendLogger()
export default logger
