import express, { Request, Response } from "express";
import passport from "passport";
import { authLimiter, refreshLimiter, verifyLimiter } from "../middleware/rateLimiter.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import * as authController from "../controllers/authController.js";
import { OAUTH_SCOPES } from "../constants/index.js";
import { env } from "../config/env.js";
import {
  signupValidator,
  loginValidator,
  forgotPasswordValidator,
  resetPasswordValidator,
  changePasswordValidator,
  emailValidator,
  usernameValidator,
} from "../validators/authValidators.js";
import { handleValidationErrors, sanitizeInput } from "../middleware/validationMiddleware.js";

const router = express.Router();

// Local authentication routes
router.post(
  "/signup",
  authLimiter,
  sanitizeInput,
  signupValidator,
  handleValidationErrors,
  asyncHandler(authController.signup)
);

router.post(
  "/login",
  authLimiter,
  sanitizeInput,
  loginValidator,
  handleValidationErrors,
  asyncHandler(authController.login)
);

router.post(
  "/forgot-password",
  authLimiter,
  sanitizeInput,
  forgotPasswordValidator,
  handleValidationErrors,
  asyncHandler(authController.forgotPassword)
);

router.post(
  "/reset-password",
  authLimiter,
  sanitizeInput,
  resetPasswordValidator,
  handleValidationErrors,
  asyncHandler(authController.resetPassword)
);

router.post(
  "/change-password",
  authLimiter,
  sanitizeInput,
  changePasswordValidator,
  handleValidationErrors,
  asyncHandler(authController.changePassword)
);

// Token management
router.get("/verify", verifyLimiter, asyncHandler(authController.verifyToken));
router.post("/refresh", refreshLimiter, asyncHandler(authController.refreshToken));
router.post("/logout", asyncHandler(authController.logout));

// Email verification
router.post("/verify-email", authLimiter, sanitizeInput, asyncHandler(authController.verifyEmail));

router.post(
  "/resend-verification",
  authLimiter,
  sanitizeInput,
  emailValidator,
  handleValidationErrors,
  asyncHandler(authController.resendVerificationEmail)
);

// Availability checks
router.post(
  "/check-email",
  authLimiter,
  sanitizeInput,
  emailValidator,
  handleValidationErrors,
  asyncHandler(authController.checkEmailAvailability)
);

router.post(
  "/check-username",
  authLimiter,
  sanitizeInput,
  usernameValidator,
  handleValidationErrors,
  asyncHandler(authController.checkUsernameAvailability)
);

// GitHub OAuth
router.get("/github", authLimiter, passport.authenticate("github", { scope: OAUTH_SCOPES.GITHUB }));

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
