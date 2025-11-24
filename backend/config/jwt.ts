/**
 * JWT Configuration
 * Validates and exports JWT secrets from environment variables
 */

/**
 * Get the admin JWT secret from environment variables
 * Throws an error if ADMIN_JWT_SECRET is not set (fail fast)
 */
export const getAdminJwtSecret = (): string => {
  const secret = process.env.ADMIN_JWT_SECRET;
  if (!secret) {
    throw new Error(
      "ADMIN_JWT_SECRET environment variable is required but not set. " +
        "Please set ADMIN_JWT_SECRET in your environment configuration."
    );
  }
  return secret;
};

/**
 * Validated admin JWT secret
 * This will throw an error at module load time if ADMIN_JWT_SECRET is missing
 */
export const ADMIN_JWT_SECRET = getAdminJwtSecret();
