import express, { Request, Response } from "express";
import passport from "passport";
import jwt from "jsonwebtoken";
import crypto from "crypto";
import { authLimiter, refreshLimiter, verifyLimiter } from "../middleware/rateLimiter.js";
import { generateTokenPair, verifyRefreshToken, verifyAccessToken } from "../utils/tokenUtils.js";
import { validatePassword, validateEmail, validateUsername } from "../utils/passwordValidator.js";
import { sendEmail, emailTemplates } from "../utils/emailService.js";
import Activity from "../models/Activity.js";
import {
  setAuthCookies,
  clearAuthCookies,
  getRefreshTokenFromCookies,
} from "../utils/cookieUtils.js";

const router = express.Router();

const FRONTEND_URL = process.env.FRONTEND_URL || "http://localhost:3000";
const DEFAULT_AVATAR = "https://api.dicebear.com/7.x/avataaars/svg?seed=";

// Request tracking for debugging excessive requests
const authRequestTracker = new Map<string, { count: number; lastSeen: number }>();
const AUTH_REQUEST_TRACKING_WINDOW = 60000; // 1 minute window

// Clean up old tracking entries
setInterval(() => {
  const now = Date.now();
  for (const [key, data] of authRequestTracker.entries()) {
    if (now - data.lastSeen > AUTH_REQUEST_TRACKING_WINDOW) {
      authRequestTracker.delete(key);
    }
  }
}, 30000);

// Add request tracking middleware
router.use((req, res, next) => {
  const now = Date.now();
  const trackingKey = `${req.method}:${req.path}:${req.ip}`;

  const existing = authRequestTracker.get(trackingKey);
  if (existing) {
    existing.count++;
    existing.lastSeen = now;

    // Log if we're seeing too many requests
    if (existing.count > 5) {
      console.log(
        `⚠️  AUTH HIGH FREQUENCY: ${trackingKey} - ${existing.count} requests in last minute`
      );
    }
  } else {
    authRequestTracker.set(trackingKey, { count: 1, lastSeen: now });
  }

  const freq = existing ? ` (${existing.count}x)` : "";
  console.log(`🔐 ${req.method} ${req.path}${freq}`);

  next();
});

router.post("/signup", authLimiter, async (req: Request, res: Response) => {
  try {
    const { email, password, username, wantToBeMentor } = req.body;

    if (!email || !password || !username) {
      return res.status(400).json({
        error: "Email, password, and username are required",
      });
    }

    if (!validateEmail(email)) {
      return res.status(400).json({
        error: "Invalid email format",
      });
    }

    const usernameValidation = validateUsername(username);
    if (!usernameValidation.isValid) {
      return res.status(400).json({
        error: "Invalid username",
        details: usernameValidation.errors,
      });
    }

    const passwordValidation = validatePassword(password);
    if (!passwordValidation.isValid) {
      return res.status(400).json({
        error: "Password does not meet requirements",
        details: passwordValidation.errors,
      });
    }

    const User = (await import("../models/User.js")).default;

    const existingUser = await User.findOne({ email: email.toLowerCase() });

    // Security: Prevent account takeover by refusing to overwrite unverified users
    if (existingUser && !existingUser.isEmailVerified) {
      return res.status(409).json({
        error: "An unverified account with this email already exists",
        message: "Please verify your email or request a new verification code",
        requiresResend: true,
      });
    }

    if (existingUser && existingUser.isEmailVerified) {
      return res.status(409).json({
        error: "User with this email already exists",
      });
    }

    const existingUsername = await User.findOne({ username });
    if (existingUsername) {
      return res.status(409).json({
        error: "Username is already taken",
      });
    }

    // Generate OTP
    const otp = crypto.randomInt(100000, 999999).toString();
    const otpHash = crypto.createHash("sha256").update(otp).digest("hex");
    const otpExpires = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes

    // Development logging
    if (process.env.NODE_ENV !== "production") {
      console.log("🔒 DEVELOPMENT ONLY - OTP:", otp);
    }

    // Try to send email FIRST before persisting user
    // This prevents orphaned unverified accounts if email sending fails
    const emailSent = await sendEmail({
      to: email.toLowerCase(),
      ...emailTemplates.emailVerificationOTP(otp),
    });

    if (!emailSent) {
      console.error(`Failed to send verification email to ${email.toLowerCase()}`);
      return res.status(500).json({
        error: "Failed to send verification email. Please try again later.",
        details: "Email service is currently unavailable",
      });
    }

    // Email sent successfully, now create the user
    let user;
    try {
      user = await User.create({
        email: email.toLowerCase(),
        password,
        username,
        avatar: `${DEFAULT_AVATAR}${encodeURIComponent(username)}`,
        provider: "local",
        isEmailVerified: false,
        emailVerificationOTP: otpHash,
        emailVerificationOTPExpires: otpExpires,
        isMentor: false,
      });

      console.log(`✅ User created successfully: ${user.email} (ID: ${user._id})`);

      // If user wants to be a mentor, create a mentor application
      if (wantToBeMentor) {
        const MentorApplication = (await import("../models/MentorApplication.js")).default;
        try {
          await MentorApplication.create({
            userId: user._id,
            fullName: username, // Default to username, can be updated later
            bio: "Mentor application submitted during signup",
            expertise: [],
            experience: "",
            whyMentor: "Applied during signup",
            weeklyAvailability: "",
            status: "PENDING",
          });
          console.log(`✅ Mentor application created for: ${user.email}`);
        } catch (appError: any) {
          console.error("Error creating mentor application:", appError);
          // Don't fail signup if application creation fails
        }
      }
    } catch (dbError: any) {
      // User creation failed after email was sent
      // Log this critical error for manual cleanup if needed
      console.error("❌ CRITICAL: Email sent but user creation failed!", {
        email: email.toLowerCase(),
        error: dbError.message,
      });

      return res.status(500).json({
        error: "Account creation failed. Please contact support.",
        details: "Your verification email was sent, but we couldn't create your account.",
      });
    }

    res.status(201).json({
      message: "Signup successful. Please verify your email.",
      email: user.email,
    });
  } catch (error: any) {
    console.error("Signup error:", error);
    res.status(500).json({
      error: "Error creating user",
      message: error.message,
    });
  }
});

router.post("/resend-otp", authLimiter, async (req: Request, res: Response) => {
  try {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({
        error: "Email is required",
      });
    }

    if (!validateEmail(email)) {
      return res.status(400).json({
        error: "Invalid email format",
      });
    }

    const User = (await import("../models/User.js")).default;

    const user = await User.findOne({ email: email.toLowerCase() });

    if (!user) {
      // Don't reveal whether user exists or not for security
      return res.json({
        message:
          "If an unverified account exists with this email, a new verification code has been sent",
      });
    }

    if (user.isEmailVerified) {
      return res.status(400).json({
        error: "This email is already verified. Please log in.",
      });
    }

    // Generate new OTP
    const otp = crypto.randomInt(100000, 999999).toString();
    const otpHash = crypto.createHash("sha256").update(otp).digest("hex");
    const otpExpires = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes

    // Development logging
    if (process.env.NODE_ENV !== "production") {
      console.log("🔒 DEVELOPMENT ONLY - Resend OTP:", otp);
    }

    // Try to send email FIRST before updating user
    // This prevents inconsistent state if email sending fails
    const emailSent = await sendEmail({
      to: user.email,
      ...emailTemplates.emailVerificationOTP(otp),
    });

    if (!emailSent) {
      console.error(`Failed to resend verification email to ${user.email}`);
      return res.status(500).json({
        error: "Failed to send verification email. Please try again later.",
        details: "Email service is currently unavailable",
      });
    }

    // Email sent successfully, now update the user's OTP
    try {
      user.emailVerificationOTP = otpHash;
      user.emailVerificationOTPExpires = otpExpires;
      await user.save();

      console.log(`✅ OTP resent successfully for: ${user.email}`);
    } catch (dbError: any) {
      // User update failed after email was sent
      console.error("❌ WARNING: Email sent but OTP update failed!", {
        email: user.email,
        error: dbError.message,
      });

      // User can still use old OTP if it hasn't expired, or request another resend
      return res.status(500).json({
        error: "Failed to update verification code. Please try again.",
      });
    }

    res.json({
      message:
        "If an unverified account exists with this email, a new verification code has been sent",
      email: user.email,
    });
  } catch (error: any) {
    console.error("Resend OTP error:", error);
    res.status(500).json({
      error: "Error resending verification code",
      message: error.message,
    });
  }
});

router.post("/verify-email", authLimiter, async (req: Request, res: Response) => {
  try {
    const { email, otp } = req.body;

    if (!email || !otp) {
      return res.status(400).json({
        error: "Email and OTP are required",
      });
    }

    const User = (await import("../models/User.js")).default;

    // Find user with matching email and valid OTP
    // We need to fetch the user first to check the hashed OTP
    const user = await User.findOne({
      email: email.toLowerCase(),
      emailVerificationOTPExpires: { $gt: Date.now() },
    }).select("+emailVerificationOTP +emailVerificationOTPExpires");

    if (!user) {
      return res.status(400).json({
        error: "Invalid or expired OTP",
      });
    }

    const otpHash = crypto.createHash("sha256").update(otp).digest("hex");

    if (user.emailVerificationOTP !== otpHash) {
      return res.status(400).json({
        error: "Invalid OTP",
      });
    }

    // Verify user
    user.isEmailVerified = true;
    user.emailVerificationOTP = undefined;
    user.emailVerificationOTPExpires = undefined;

    // Generate tokens
    const { accessToken, refreshToken } = generateTokenPair((user._id as any).toString());
    user.refreshToken = refreshToken;

    // Automagically give 7-day Pro trial to new users
    let trialJustGranted = false;
    if (!user.trialUsed && (!user.subscriptionPlan || user.subscriptionPlan === "free")) {
      user.subscriptionPlan = "pro";
      user.subscriptionStatus = "active";
      user.subscriptionExpiry = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
      user.trialUsed = true;
      trialJustGranted = true;
      console.log(`🎁 Granted 7-day Pro trial to new user ${user.email}`);
    }

    await user.save();

    const userResponse = user.toObject();
    delete userResponse.password;
    delete userResponse.refreshToken;
    delete userResponse.emailVerificationOTP;
    delete userResponse.emailVerificationOTPExpires;

    // Log activity
    await Activity.create({
      user: user._id,
      action: "email_verified",
      details: "Email verification successful",
      ipAddress: req.ip,
    });

    // Set authentication cookies (HttpOnly, Secure, SameSite)
    setAuthCookies(res, accessToken, refreshToken);

    res.json({
      message: "Email verified successfully",
      user: userResponse,
      trialJustGranted,
      // Tokens are now in HttpOnly cookies, not in response
    });
  } catch (error: any) {
    console.error("Email verification error:", error);
    res.status(500).json({
      error: "Error verifying email",
      message: error.message,
    });
  }
});

router.post("/login", authLimiter, async (req: Request, res: Response) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        error: "Email and password are required",
      });
    }

    const User = (await import("../models/User.js")).default;
    const user = await User.findOne({ email: email.toLowerCase() }).select("+password");

    if (!user) {
      return res.status(401).json({
        error: "Invalid email or password",
      });
    }

    if (user.provider !== "local") {
      return res.status(401).json({
        error: `This account was registered using ${user.provider}. Please use ${user.provider} to log in.`,
      });
    }

    // Validate password first to prevent account enumeration
    const isPasswordValid = await user.comparePassword(password);
    if (!isPasswordValid) {
      return res.status(401).json({
        error: "Invalid email or password",
      });
    }

    // Check if user is a mentor - mentors must use Google OAuth via "Login as Mentor" button
    // This check happens AFTER password validation to prevent information leakage
    if (user.isMentor) {
      return res.status(403).json({
        error: "mentor_login_required",
        message: "You are a mentor. Please use the 'Login as Mentor' button with Google OAuth.",
      });
    }

    // Check if user has an approved mentor application but isMentor is false
    const MentorApplication = (await import("../models/MentorApplication.js")).default;
    const mentorApp = await MentorApplication.findOne({
      userId: user._id,
      status: "APPROVED",
    });

    if (mentorApp && !user.isMentor) {
      user.isMentor = true;
      await user.save();
      console.log(`✅ Auto-updated user ${user.email} to mentor status`);
    }

    // Check for trial eligibility
    let trialJustGranted = false;
    if (!user.trialUsed && (!user.subscriptionPlan || user.subscriptionPlan === "free")) {
      user.subscriptionPlan = "pro";
      user.subscriptionStatus = "active";
      user.subscriptionExpiry = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
      user.trialUsed = true;
      trialJustGranted = true;
      console.log(`🎁 Granted 7-day Pro trial to user ${user.email}`);
    }

    const { accessToken, refreshToken } = generateTokenPair((user._id as any).toString());

    user.refreshToken = refreshToken;
    await user.save();

    const userResponse = user.toObject();
    delete userResponse.password;
    delete userResponse.refreshToken;

    // Log activity
    await Activity.create({
      user: user._id,
      action: "login",
      details: "User logged in",
      ipAddress: req.ip,
    });

    // Set authentication cookies (HttpOnly, Secure, SameSite)
    setAuthCookies(res, accessToken, refreshToken);

    // Determine redirect path based on mentor status
    const redirectPath = user.isMentor ? "/mentor-portal" : "/dashboard";

    res.json({
      message: "Login successful",
      user: userResponse,
      redirectPath,
      trialJustGranted,
      // Tokens are now in HttpOnly cookies, not in response
    });
  } catch (error: any) {
    console.error("Login error:", error);
    res.status(500).json({
      error: "Error during login",
      message: error.message,
    });
  }
});

router.post("/forgot-password", authLimiter, async (req: Request, res: Response) => {
  try {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({
        error: "Email is required",
      });
    }

    const User = (await import("../models/User.js")).default;
    const user = await User.findOne({ email: email.toLowerCase() });

    if (!user || user.provider !== "local") {
      return res.json({
        message: "If an account with that email exists, a password reset link has been sent",
      });
    }

    const resetToken = crypto.randomBytes(32).toString("hex");
    const resetTokenHash = crypto.createHash("sha256").update(resetToken).digest("hex");

    user.passwordResetToken = resetTokenHash;
    user.passwordResetExpires = new Date(Date.now() + 3600000);
    await user.save();

    const resetUrl = `${FRONTEND_URL}/reset-password?token=${resetToken}`;

    console.log("Password reset URL:", resetUrl);

    res.json({
      message: "If an account with that email exists, a password reset link has been sent",
      resetUrl,
      resetToken,
    });
  } catch (error: any) {
    console.error("Forgot password error:", error);
    res.status(500).json({
      error: "Error processing password reset request",
      message: error.message,
    });
  }
});

router.post("/reset-password", authLimiter, async (req: Request, res: Response) => {
  try {
    const { token, newPassword } = req.body;

    if (!token || !newPassword) {
      return res.status(400).json({
        error: "Token and new password are required",
      });
    }

    const passwordValidation = validatePassword(newPassword);
    if (!passwordValidation.isValid) {
      return res.status(400).json({
        error: "Password does not meet requirements",
        details: passwordValidation.errors,
      });
    }

    const resetTokenHash = crypto.createHash("sha256").update(token).digest("hex");

    const User = (await import("../models/User.js")).default;
    const user = await User.findOne({
      passwordResetToken: resetTokenHash,
      passwordResetExpires: { $gt: Date.now() },
    }).select("+password +passwordResetToken +passwordResetExpires");

    if (!user) {
      return res.status(400).json({
        error: "Invalid or expired reset token",
      });
    }

    user.password = newPassword;
    user.passwordResetToken = undefined;
    user.passwordResetExpires = undefined;
    user.refreshToken = undefined;
    await user.save();

    res.json({
      message: "Password reset successful. You can now log in with your new password.",
    });
  } catch (error: any) {
    console.error("Reset password error:", error);
    res.status(500).json({
      error: "Error resetting password",
      message: error.message,
    });
  }
});

router.post("/change-password", authLimiter, async (req: Request, res: Response) => {
  try {
    const token = req.headers.authorization?.replace("Bearer ", "");
    if (!token) {
      return res.status(401).json({ error: "No token provided" });
    }

    const decoded = verifyAccessToken(token);
    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) {
      return res.status(400).json({
        error: "Current password and new password are required",
      });
    }

    const passwordValidation = validatePassword(newPassword);
    if (!passwordValidation.isValid) {
      return res.status(400).json({
        error: "New password does not meet requirements",
        details: passwordValidation.errors,
      });
    }

    const User = (await import("../models/User.js")).default;
    const user = await User.findById(decoded.id).select("+password");

    if (!user) {
      return res.status(404).json({ error: "User not found" });
    }

    if (user.provider !== "local") {
      return res.status(400).json({
        error: "Cannot change password for OAuth accounts",
      });
    }

    const isPasswordValid = await user.comparePassword(currentPassword);
    if (!isPasswordValid) {
      return res.status(401).json({
        error: "Current password is incorrect",
      });
    }

    user.password = newPassword;
    user.refreshToken = undefined;
    await user.save();

    const { accessToken, refreshToken } = generateTokenPair((user._id as any).toString());
    user.refreshToken = refreshToken;
    await user.save();

    res.json({
      message: "Password changed successfully",
      accessToken,
      refreshToken,
    });
  } catch (error: any) {
    console.error("Change password error:", error);
    res.status(500).json({
      error: "Error changing password",
      message: error.message,
    });
  }
});

async function handleAuthCallback(req: Request, res: Response, provider: string) {
  const user = req.user as any;

  if (!user) {
    return res.redirect(`${FRONTEND_URL}/login?error=authentication_failed`);
  }

  const { accessToken, refreshToken } = generateTokenPair(user._id.toString());

  const User = (await import("../models/User.js")).default;
  await User.findByIdAndUpdate(user._id, { refreshToken });

  res.redirect(
    `${FRONTEND_URL}/auth/callback?token=${accessToken}&refreshToken=${refreshToken}&provider=${provider}`
  );
}

router.get("/github", authLimiter, passport.authenticate("github", { scope: ["user:email"] }));

router.get(
  "/github/callback",
  authLimiter,
  (req: Request, res: Response, next: any) => {
    passport.authenticate("github", (err: any, user: any, info: any) => {
      if (err) {
        console.error("GitHub OAuth callback error:", err);
        // Check for specific OAuth errors
        if (err.message?.includes("redirect_uri")) {
          return res.redirect(
            `${FRONTEND_URL}/login?error=invalid_redirect_uri&message=${encodeURIComponent(
              "The redirect URI is not registered in your GitHub OAuth app. Please add: " +
                `${process.env.BACKEND_URL || "https://os-atlas-backend-689708011722.us-central1.run.app"}/api/auth/github/callback`
            )}`
          );
        }
        return res.redirect(`${FRONTEND_URL}/login?error=github_auth_failed`);
      }
      if (!user) {
        return res.redirect(`${FRONTEND_URL}/login?error=github_auth_failed`);
      }
      req.user = user;
      next();
    })(req, res, next);
  },
  (req: Request, res: Response) => {
    handleAuthCallback(req, res, "github");
  }
);

router.get(
  "/google",
  authLimiter,
  passport.authenticate("google", {
    scope: ["profile", "email"],
  })
);

router.get(
  "/google/callback",
  authLimiter,
  passport.authenticate("google", {
    failureRedirect: `${FRONTEND_URL}/login?error=google_auth_failed`,
  }),
  (req: Request, res: Response) => {
    handleAuthCallback(req, res, "google");
  }
);

router.get("/verify", verifyLimiter, async (req: Request, res: Response) => {
  try {
    // Try to get token from Authorization header first
    let token = req.headers.authorization?.replace("Bearer ", "");

    // If no token in header, try to get from cookies (for cookie-based auth)
    if (!token) {
      const { getAccessTokenFromCookies } = await import("../utils/cookieUtils.js");
      token = getAccessTokenFromCookies(req.cookies);
    }

    if (!token) {
      return res.status(401).json({ error: "No token provided" });
    }

    const decoded = verifyAccessToken(token);
    const User = (await import("../models/User.js")).default;
    const user = await User.findById(decoded.id).select("-__v -refreshToken");

    if (!user) {
      return res.status(401).json({ error: "User not found" });
    }

    // Check for trial eligibility during verify
    let trialJustGranted = false;
    if (!user.trialUsed && (!user.subscriptionPlan || user.subscriptionPlan === "free")) {
      user.subscriptionPlan = "pro";
      user.subscriptionStatus = "active";
      user.subscriptionExpiry = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
      user.trialUsed = true;
      trialJustGranted = true;
      await user.save();
      console.log(`🎁 Granted 7-day Pro trial to user ${user.email} during verify`);
    }

    const userResponse = user.toObject();
    delete userResponse.password;
    delete userResponse.refreshToken;

    res.json({ user: userResponse, valid: true, trialJustGranted });
  } catch (error: any) {
    res.status(401).json({ error: "Invalid token", message: error.message });
  }
});

router.post("/refresh", refreshLimiter, async (req: Request, res: Response) => {
  try {
    // Read refresh token from cookie instead of body
    const refreshToken = getRefreshTokenFromCookies(req.cookies);

    if (!refreshToken) {
      return res.status(401).json({ error: "Refresh token required" });
    }

    const decoded = verifyRefreshToken(refreshToken);

    const User = (await import("../models/User.js")).default;
    const user = await User.findById(decoded.id);

    if (!user || user.refreshToken !== refreshToken) {
      return res.status(401).json({ error: "Invalid refresh token" });
    }

    const { accessToken, refreshToken: newRefreshToken } = generateTokenPair(
      (user._id as any).toString()
    );

    user.refreshToken = newRefreshToken;
    await user.save();

    // Set new authentication cookies
    setAuthCookies(res, accessToken, newRefreshToken);

    res.json({
      message: "Tokens refreshed successfully",
      // Tokens are now in HttpOnly cookies, not in response
    });
  } catch (error: any) {
    res.status(401).json({ error: "Invalid or expired refresh token", message: error.message });
  }
});

router.post("/logout", async (req: Request, res: Response) => {
  try {
    const token = req.headers.authorization?.replace("Bearer ", "");

    if (token) {
      const decoded = jwt.decode(token) as { id: string } | null;
      if (decoded?.id) {
        const User = (await import("../models/User.js")).default;
        await User.findByIdAndUpdate(decoded.id, { refreshToken: null });

        // Log activity
        await Activity.create({
          user: decoded.id,
          action: "logout",
          details: "User logged out",
          ipAddress: req.ip,
        });
      }
    }

    // Clear authentication cookies
    clearAuthCookies(res);

    res.json({ message: "Logged out successfully" });
  } catch {
    // Clear cookies even on error
    clearAuthCookies(res);
    res.json({ message: "Logged out successfully" });
  }
});

export default router;
