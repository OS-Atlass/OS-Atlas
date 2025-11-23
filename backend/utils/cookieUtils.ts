import { Response } from "express";

const isProduction = process.env.NODE_ENV === "production";

// Cookie configuration
const COOKIE_OPTIONS = {
  httpOnly: true,
  secure: isProduction, // Only send over HTTPS in production
  sameSite: "strict" as const,
  path: "/",
};

const ACCESS_TOKEN_MAX_AGE = 15 * 60 * 1000; // 15 minutes
const REFRESH_TOKEN_MAX_AGE = 7 * 24 * 60 * 60 * 1000; // 7 days

/**
 * Set authentication cookies on the response
 */
export function setAuthCookies(res: Response, accessToken: string, refreshToken: string): void {
  res.cookie("accessToken", accessToken, {
    ...COOKIE_OPTIONS,
    maxAge: ACCESS_TOKEN_MAX_AGE,
  });

  res.cookie("refreshToken", refreshToken, {
    ...COOKIE_OPTIONS,
    maxAge: REFRESH_TOKEN_MAX_AGE,
  });
}

/**
 * Clear authentication cookies
 */
export function clearAuthCookies(res: Response): void {
  res.clearCookie("accessToken", COOKIE_OPTIONS);
  res.clearCookie("refreshToken", COOKIE_OPTIONS);
}

/**
 * Extract access token from cookies
 */
export function getAccessTokenFromCookies(cookies: any): string | undefined {
  return cookies?.accessToken;
}

/**
 * Extract refresh token from cookies
 */
export function getRefreshTokenFromCookies(cookies: any): string | undefined {
  return cookies?.refreshToken;
}
