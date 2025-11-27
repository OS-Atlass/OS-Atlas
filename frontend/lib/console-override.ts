// Production console override - disables console logging in production
// This prevents sensitive data from being exposed in production console logs

if (typeof window !== "undefined" && process.env.NODE_ENV === "production") {
  // Override console methods in production
  const originalConsole = { ...console }

  // Keep error logging for debugging but sanitize it
  console.error = (...args: unknown[]) => {
    // Only log error messages, not full objects that might contain sensitive data
    const sanitizedArgs = args.map((arg) => {
      // Preserve Error objects with message only
      if (arg instanceof Error) {
        return `${arg.name}: ${arg.message}`
      }
      if (typeof arg === "object" && arg !== null) {
        return "[Object - details hidden in production]"
      }
      if (
        typeof arg === "string" &&
        (arg.toLowerCase().includes("token") ||
          arg.toLowerCase().includes("password") ||
          arg.toLowerCase().includes("email") ||
          arg.toLowerCase().includes("user") ||
          arg.includes("@"))
      ) {
        return "[Sensitive data hidden in production]"
      }
      return arg
    })
    originalConsole.error("[PROD ERROR]:", ...sanitizedArgs)
  }

  // Completely disable other console methods in production
  console.log = () => {}
  console.warn = () => {}
  console.info = () => {}
  console.debug = () => {}
  console.trace = () => {}
  console.table = () => {}
  console.group = () => {}
  console.groupEnd = () => {}
  console.groupCollapsed = () => {}
  console.time = () => {}
  console.timeEnd = () => {}
  console.count = () => {}
  console.countReset = () => {}
  console.assert = () => {}
  console.clear = () => {}
  console.dir = () => {}
  console.dirxml = () => {}

  // Add a notice that console is disabled
  if (typeof window !== "undefined") {
    ;(window as unknown as Record<string, unknown>).__CONSOLE_DISABLED__ = true
    originalConsole.info(
      "%c🔒 Console logging disabled in production for security",
      "color: #ff6b6b; font-weight: bold; font-size: 14px;"
    )
  }
}
