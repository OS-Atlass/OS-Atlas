import express, { Request, Response } from "express";
import passport from "passport";
import { authLimiter, refreshLimiter, verifyLimiter } from "../middleware/rateLimiter.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import * as authController from "../controllers/authController.js";
import { OAUTH_SCOPES } from "../constants/index.js";
import { env } from "../config/env.js";

const router = express.Router();

// Local authentication routes
router.post("/signup", authLimiter, asyncHandler(authController.signup));
router.post("/login", authLimiter, asyncHandler(authController.login));
router.post("/forgot-password", authLimiter, asyncHandler(authController.forgotPassword));
router.post("/reset-password", authLimiter, asyncHandler(authController.resetPassword));
router.post("/change-password", authLimiter, asyncHandler(authController.changePassword));

// Token management
router.get("/verify", verifyLimiter, asyncHandler(authController.verifyToken));
router.post("/refresh", refreshLimiter, asyncHandler(authController.refreshToken));
router.post("/logout", asyncHandler(authController.logout));

// GitHub OAuth
router.get(
  "/github",
  authLimiter,
  passport.authenticate("github", { scope: OAUTH_SCOPES.GITHUB })
);

router.get(
  "/github/callback",
  authLimiter,
  passport.authenticate("github", {
    failureRedirect: `${env.FRONTEND_URL}/login?error=github_auth_failed`,
  }),
  asyncHandler(async (req: Request, res: Response) => {
    const redirectUrl = await authController.handleOAuthCallback(req, "github");
    res.redirect(redirectUrl);
  })
);

// Google OAuth
router.get(
  "/google",
  authLimiter,
  passport.authenticate("google", {
    scope: OAUTH_SCOPES.GOOGLE,
  })
);

router.get(
  "/google/callback",
  authLimiter,
  passport.authenticate("google", {
    failureRedirect: `${env.FRONTEND_URL}/login?error=google_auth_failed`,
  }),
  asyncHandler(async (req: Request, res: Response) => {
    const redirectUrl = await authController.handleOAuthCallback(req, "google");
    res.redirect(redirectUrl);
  })
);

export default router;
