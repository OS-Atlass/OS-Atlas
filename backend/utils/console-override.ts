// Production console override - disables/sanitizes console logging in production
// This prevents sensitive data from being exposed in production logs

if (process.env.NODE_ENV === "production") {
  const originalConsole = { ...console };

  // Sensitive data patterns to detect and redact
  const sensitivePatterns = [
    /password/i,
    /token/i,
    /secret/i,
    /key/i,
    /email/i,
    /phone/i,
    /ssn/i,
    /credit/i,
    /authorization/i,
    /bearer/i,
    /@[\w.-]+\.\w+/, // email pattern
    /\b\d{4}[\s-]?\d{4}[\s-]?\d{4}[\s-]?\d{4}\b/, // credit card pattern
  ];

  function sanitizeArg(arg: any): any {
    if (typeof arg === "string") {
      // Check for sensitive patterns
      for (const pattern of sensitivePatterns) {
        if (pattern.test(arg)) {
          return "[SENSITIVE DATA REDACTED]";
        }
      }
      return arg;
    }

    if (typeof arg === "object" && arg !== null) {
      if (arg instanceof Error) {
        // Keep error messages but sanitize them
        return {
          name: arg.name,
          message: sanitizeArg(arg.message),
          // Don't include stack trace in production
        };
      }

      // For objects, check if they might contain sensitive data
      try {
        const str = JSON.stringify(arg).toLowerCase();
        for (const pattern of sensitivePatterns) {
          if (pattern.test(str)) {
            return "[OBJECT WITH SENSITIVE DATA REDACTED]";
          }
        }
      } catch {
        // If serialization fails (e.g. circular refs), fall back to generic redaction
        return "[OBJECT WITH SENSITIVE DATA REDACTED]";
      }

      return "[OBJECT - details hidden in production]";
    }

    return arg;
  }

  function sanitizeArgs(args: any[]): any[] {
    return args.map(sanitizeArg);
  }

  // Override console methods with sanitization
  console.log = (...args: any[]) => {
    // Completely disable console.log in production
    return;
  };

  console.info = (...args: any[]) => {
    // Completely disable console.info in production
    return;
  };

  console.debug = (...args: any[]) => {
    // Completely disable console.debug in production
    return;
  };

  console.warn = (...args: any[]) => {
    const sanitized = sanitizeArgs(args);
    originalConsole.warn("[PROD WARN]:", ...sanitized);
  };

  console.error = (...args: any[]) => {
    const sanitized = sanitizeArgs(args);
    originalConsole.error("[PROD ERROR]:", ...sanitized);
  };

  // Disable other console methods
  console.trace = () => {};
  console.table = () => {};
  console.group = () => {};
  console.groupEnd = () => {};
  console.groupCollapsed = () => {};
  console.time = () => {};
  console.timeEnd = () => {};
  console.count = () => {};
  console.countReset = () => {};
  console.assert = () => {};
  console.clear = () => {};
  console.dir = () => {};
  console.dirxml = () => {};

  // Log that console has been secured
  originalConsole.info(
    "🔒 Console logging secured for production - sensitive data will be redacted"
  );
}
