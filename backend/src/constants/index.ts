export const HTTP_STATUS = {
  OK: 200,
  CREATED: 201,
  BAD_REQUEST: 400,
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  CONFLICT: 409,
  INTERNAL_SERVER_ERROR: 500,
} as const;

export const ERROR_MESSAGES = {
  // Auth errors
  NO_TOKEN: "No token provided",
  INVALID_TOKEN: "Invalid or expired token",
  INVALID_CREDENTIALS: "Invalid email or password",
  EMAIL_REQUIRED: "Email is required",
  PASSWORD_REQUIRED: "Password is required",
  EMAIL_PASSWORD_REQUIRED: "Email and password are required",
  USER_EXISTS: "User with this email already exists",
  USERNAME_TAKEN: "Username is already taken",
  USER_NOT_FOUND: "User not found",
  INVALID_EMAIL: "Invalid email format",
  INVALID_USERNAME: "Invalid username",
  PASSWORD_REQUIREMENTS: "Password does not meet requirements",
  WRONG_AUTH_PROVIDER: "This account was registered using a different provider",
  INVALID_REFRESH_TOKEN: "Invalid refresh token",
  REFRESH_TOKEN_REQUIRED: "Refresh token required",
  ACCOUNT_LOCKED:
    "Account is temporarily locked due to too many failed login attempts. Please try again later.",
  ACCOUNT_SUSPENDED: "Your account has been suspended. Please contact support.",
  EMAIL_NOT_VERIFIED: "Please verify your email address before logging in.",
  INVALID_VERIFICATION_TOKEN: "Invalid or expired verification token",
  EMAIL_ALREADY_VERIFIED: "Email is already verified",
  TOKEN_BLACKLISTED: "This token has been revoked. Please log in again.",

  // Server errors
  SERVER_ERROR: "Internal server error",
  DB_CONNECTION_FAILED: "Database connection failed",
} as const;

export const SUCCESS_MESSAGES = {
  USER_CREATED: "User created successfully. Please check your email to verify your account.",
  LOGIN_SUCCESS: "Login successful",
  LOGOUT_SUCCESS: "Logged out successfully",
  PASSWORD_RESET_SENT: "If an account with that email exists, a password reset link has been sent",
  PASSWORD_RESET_SUCCESS: "Password reset successful. You can now log in with your new password.",
  PASSWORD_CHANGED: "Password changed successfully",
  TOKENS_REFRESHED: "Tokens refreshed successfully",
  EMAIL_VERIFIED: "Email verified successfully! You can now log in.",
  VERIFICATION_EMAIL_SENT: "Verification email sent. Please check your inbox.",
  EMAIL_AVAILABLE: "Email is available",
} as const;

export const TOKEN_CONFIG = {
  ACCESS_TOKEN_EXPIRY: "15m",
  REFRESH_TOKEN_EXPIRY: "7d",
  PASSWORD_RESET_EXPIRY: 3600000, // 1 hour in milliseconds
  EMAIL_VERIFICATION_EXPIRY: 86400000, // 24 hours in milliseconds
} as const;

export const SECURITY_CONFIG = {
  MAX_FAILED_LOGIN_ATTEMPTS: 5,
  ACCOUNT_LOCK_TIME: 900000, // 15 minutes in milliseconds
  PASSWORD_MIN_LENGTH: 8,
  PASSWORD_MAX_LENGTH: 128,
  USERNAME_MIN_LENGTH: 3,
  USERNAME_MAX_LENGTH: 30,
} as const;

export const DEFAULT_AVATAR_URL = "https://api.dicebear.com/7.x/avataaars/svg?seed=";

export const OAUTH_SCOPES = {
  GITHUB: ["user:email"] as string[],
  GOOGLE: ["profile", "email"] as string[],
};

export const PROVIDERS = {
  LOCAL: "local",
  GITHUB: "github",
  GOOGLE: "google",
} as const;
