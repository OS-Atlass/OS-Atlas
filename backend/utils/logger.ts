// Production-safe logging utility
// Only logs in development or when explicitly enabled

interface LogContext {
  userId?: string;
  endpoint?: string;
  ip?: string;
  userAgent?: string;
}

class Logger {
  private isDevelopment: boolean;
  private isDebugEnabled: boolean;

  constructor() {
    this.isDevelopment = process.env.NODE_ENV !== "production";
    this.isDebugEnabled = process.env.DEBUG_LOGS === "true";
  }

  private shouldLog(level: "info" | "warn" | "error" | "debug"): boolean {
    if (level === "error") return true; // Always log errors
    if (level === "warn") return true; // Always log warnings
    if (level === "debug") return this.isDebugEnabled;
    return this.isDevelopment; // Info logs only in development
  }

  private sanitizeData(data: any): any {
    if (typeof data !== "object" || data === null) {
      return data;
    }

    // Deep clone to avoid mutating original data
    let sanitized: any;
    try {
      sanitized = JSON.parse(JSON.stringify(data));
    } catch {
      // If serialization fails (e.g. circular refs), return safe placeholder
      return "[OBJECT WITH SENSITIVE DATA REDACTED]";
    }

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
      "ip", // Add IP for GDPR compliance
    ];

    const redactValue = (obj: any, key: string) => {
      const lowerKey = key.toLowerCase();
      // More precise field matching to avoid false positives
      const shouldRedact = sensitiveFields.some(
        (field) =>
          lowerKey === field ||
          lowerKey.startsWith(field + "_") ||
          lowerKey.endsWith("_" + field) ||
          lowerKey.includes("_" + field + "_")
      );

      if (shouldRedact) {
        obj[key] = "[REDACTED]";
      } else if (typeof obj[key] === "object" && obj[key] !== null) {
        // Recursively sanitize nested objects
        obj[key] = this.sanitizeData(obj[key]);
      }
    };

    if (Array.isArray(sanitized)) {
      return sanitized.map((item) => this.sanitizeData(item));
    }

    Object.keys(sanitized).forEach((key) => redactValue(sanitized, key));
    return sanitized;
  }

  private formatMessage(level: string, message: string, context?: LogContext): string {
    const timestamp = new Date().toISOString();
    const contextStr = context ? ` [${context.endpoint || "unknown"}]` : "";
    return `[${timestamp}] ${level.toUpperCase()}${contextStr}: ${message}`;
  }

  info(message: string, data?: any, context?: LogContext): void {
    if (!this.shouldLog("info")) return;

    const sanitizedData = data ? this.sanitizeData(data) : undefined;
    console.log(this.formatMessage("info", message, context));
    if (sanitizedData) {
      console.log("  Data:", JSON.stringify(sanitizedData, null, 2));
    }
  }

  warn(message: string, data?: any, context?: LogContext): void {
    if (!this.shouldLog("warn")) return;

    const sanitizedData = data ? this.sanitizeData(data) : undefined;
    console.warn(this.formatMessage("warn", message, context));
    if (sanitizedData) {
      console.warn("  Data:", JSON.stringify(sanitizedData, null, 2));
    }
  }

  error(message: string, error?: any, context?: LogContext): void {
    if (!this.shouldLog("error")) return;

    console.error(this.formatMessage("error", message, context));
    if (error) {
      if (error instanceof Error) {
        console.error("  Error:", error.message);
        if (this.isDevelopment) {
          console.error("  Stack:", error.stack);
        }
      } else {
        console.error("  Error:", this.sanitizeData(error));
      }
    }
  }

  debug(message: string, data?: any, context?: LogContext): void {
    if (!this.shouldLog("debug")) return;

    const sanitizedData = data ? this.sanitizeData(data) : undefined;
    console.log(this.formatMessage("debug", message, context));
    if (sanitizedData) {
      console.log("  Data:", JSON.stringify(sanitizedData, null, 2));
    }
  }

  // Security-focused logging for authentication events
  security(event: string, context?: LogContext & { success?: boolean }): void {
    // Security events are always logged but with minimal data
    const timestamp = new Date().toISOString();
    const status = context?.success ? "SUCCESS" : "FAILURE";
    const endpoint = context?.endpoint || "unknown";

    // Mask IP address for GDPR/CCPA compliance
    const rawIp = context?.ip || "unknown";
    const maskedIp =
      rawIp === "unknown" ? "unknown" : rawIp.replace(/\d+\.\d+\.\d+\.\d+/, "xxx.xxx.xxx.xxx");

    console.log(`[${timestamp}] SECURITY [${endpoint}]: ${event} - ${status} from ${maskedIp}`);
  }

  // Performance logging
  performance(operation: string, duration: number, context?: LogContext): void {
    if (!this.isDevelopment) return;

    const message = `${operation} completed in ${duration}ms`;
    if (duration > 1000) {
      this.warn(`Slow operation: ${message}`, undefined, context);
    } else {
      this.debug(message, undefined, context);
    }
  }
}

// Export singleton instance
export const logger = new Logger();
export default logger;
