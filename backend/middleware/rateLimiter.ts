import rateLimit from "express-rate-limit";

// Check if we're in development mode
const isDevelopment = !process.env.NODE_ENV || process.env.NODE_ENV === "development";

export const authLimiter = rateLimit({
  windowMs: isDevelopment ? 1 * 60 * 1000 : 15 * 60 * 1000, // 1 min in dev, 15 min in prod
  max: isDevelopment ? 50 : 10, // Much higher limit in development
  message: {
    error: "Too many authentication attempts, please try again after 15 minutes",
  },
  standardHeaders: true,
  legacyHeaders: false,
});

export const refreshLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  message: {
    error: "Too many refresh requests, please try again later",
  },
  standardHeaders: true,
  legacyHeaders: false,
});

export const verifyLimiter = rateLimit({
  windowMs: 1 * 60 * 1000, // 1 minute
  max: isDevelopment ? 200 : 120, // Increased limit for OAuth callbacks (120 per minute)
  message: {
    error: "Too many verification requests, please slow down",
  },
  standardHeaders: true,
  legacyHeaders: false,
  skipSuccessfulRequests: true, // Don't count successful requests
  skip: (req) => {
    // Skip rate limiting for health checks
    return req.path === "/health" || req.path === "/api/health";
  },
});
