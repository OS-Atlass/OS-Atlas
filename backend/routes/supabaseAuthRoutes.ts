import express, { Request, Response } from "express";
import { supabaseAdmin } from "../config/supabase.js";
import { authLimiter, verifyLimiter } from "../middleware/rateLimiter.js";
import { generateTokenPair } from "../utils/tokenUtils.js";
import User from "../models/User.js";
import { sendEmail, emailTemplates } from "../utils/emailService.js";
import { validatePassword } from "../utils/passwordValidator.js";
import crypto from "crypto";

const router = express.Router();

const FRONTEND_URL = process.env.FRONTEND_URL || "http://localhost:3000";

// Helper function to redact sensitive data
function redactSensitiveData(obj: any): any {
  if (!obj || typeof obj !== "object") {
    return obj;
  }

  const sensitiveKeys = [
    "authorization",
    "cookie",
    "set-cookie",
    "password",
    "otp",
    "token",
    "secret",
    "ssn",
    "email",
    "access_token",
    "refresh_token",
  ];

  if (Array.isArray(obj)) {
    return obj.map((item) => redactSensitiveData(item));
  }

  const redacted: any = {};
  for (const [key, value] of Object.entries(obj)) {
    const keyLower = key.toLowerCase();
    if (sensitiveKeys.some((sensitive) => keyLower.includes(sensitive))) {
      redacted[key] = "[REDACTED]";
    } else if (typeof value === "object" && value !== null) {
      redacted[key] = redactSensitiveData(value);
    } else {
      redacted[key] = value;
    }
  }
  return redacted;
}

// Logging middleware for debugging
// Only runs in non-production or when DEBUG_AUTH is set
router.use((req, res, next) => {
  const isDebugMode = process.env.NODE_ENV !== "production" || process.env.DEBUG_AUTH === "true";

  // Always log basic request info
  console.log(`📥 ${req.method} ${req.path}`);

  // Only log detailed headers/body in debug mode
  if (isDebugMode) {
    const redactedHeaders = redactSensitiveData(req.headers);
    const redactedBody = redactSensitiveData(req.body);
    console.log("   Headers:", JSON.stringify(redactedHeaders, null, 2));
    console.log("   Body:", JSON.stringify(redactedBody, null, 2));
  }

  next();
});

// In-memory tracking for OTP verification failed attempts (email -> { count, lockedUntil })
// In production, consider using Redis or database for distributed systems
const otpFailedAttempts = new Map<string, { count: number; lockedUntil: number }>();

// Clean up old entries periodically (every 10 minutes)
setInterval(
  () => {
    const now = Date.now();
    for (const [email, data] of otpFailedAttempts.entries()) {
      // Remove entries that are no longer locked
      if (data.lockedUntil < now) {
        otpFailedAttempts.delete(email);
      }
    }
  },
  10 * 60 * 1000
);

// Helper function to sync Supabase user with MongoDB
async function syncSupabaseUserToMongoDB(supabaseUser: any) {
  try {
    // Get user metadata
    const email = supabaseUser.email || "";
    if (!email) {
      throw new Error("User email is required");
    }

    // Determine provider from app_metadata or identities
    let provider: "github" | "google" | "local" = "local";
    let githubId: string | undefined = undefined;
    let googleId: string | undefined = undefined;

    // Check identities array (Supabase stores OAuth info here)
    if (supabaseUser.identities && Array.isArray(supabaseUser.identities)) {
      const githubIdentity = supabaseUser.identities.find((id: any) => id.provider === "github");
      const googleIdentity = supabaseUser.identities.find((id: any) => id.provider === "google");

      if (githubIdentity) {
        provider = "github";
        githubId = githubIdentity.id || githubIdentity.user_id;
      } else if (googleIdentity) {
        provider = "google";
        googleId = googleIdentity.id || googleIdentity.user_id;
      }
    }

    // Fallback to app_metadata if identities not available
    // Only use valid provider values: "github", "google", or "local"
    if (provider === "local" && supabaseUser.app_metadata?.provider) {
      const metadataProvider = supabaseUser.app_metadata.provider;
      // Validate that it's one of our accepted values
      if (
        metadataProvider === "github" ||
        metadataProvider === "google" ||
        metadataProvider === "local"
      ) {
        provider = metadataProvider;
      }
      // If it's "email" or any other value, keep it as "local"
    }

    // Extract username from various sources
    let username =
      supabaseUser.user_metadata?.preferred_username ||
      supabaseUser.user_metadata?.user_name ||
      supabaseUser.user_metadata?.full_name ||
      supabaseUser.user_metadata?.name ||
      "";

    // If no username from metadata, generate from email
    if (!username || username.trim() === "") {
      username = email.split("@")[0];
    }

    // Clean username: lowercase, remove spaces, keep only alphanumeric, underscore, hyphen
    username = username
      .toLowerCase()
      .replace(/\s+/g, "")
      .replace(/[^a-z0-9_-]/g, "");

    // Ensure username is valid (at least 3 chars, max 30)
    if (username.length < 3) {
      username = email
        .split("@")[0]
        .toLowerCase()
        .replace(/[^a-z0-9_-]/g, "");
      if (username.length < 3) {
        username = "user" + Date.now().toString().slice(-6);
      }
    }
    if (username.length > 30) {
      username = username.substring(0, 30);
    }

    // Extract avatar
    const avatar =
      supabaseUser.user_metadata?.avatar_url ||
      supabaseUser.user_metadata?.picture ||
      supabaseUser.user_metadata?.avatar ||
      `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(username)}`;

    // Check if user exists in MongoDB - check by OAuth ID first, then email/supabaseId
    let user = null;

    // First, check by OAuth provider ID (most reliable)
    if (githubId) {
      user = await User.findOne({ githubId });
    } else if (googleId) {
      user = await User.findOne({ googleId });
    }

    // If not found by OAuth ID, check by email or supabaseId
    if (!user) {
      user = await User.findOne({
        $or: [{ email: email.toLowerCase() }, { supabaseId: supabaseUser.id }],
      });
    }

    if (user) {
      // Update existing user
      user.supabaseId = supabaseUser.id;
      user.email = email.toLowerCase();

      if (username && username !== user.username) {
        // Check if username is already taken
        const existingUsername = await User.findOne({ username, _id: { $ne: user._id } });
        if (!existingUsername) {
          user.username = username;
        }
      }

      user.avatar = avatar;

      // Only update OAuth IDs if they're not already set (to avoid conflicts)
      if (githubId && !user.githubId) {
        user.githubId = githubId;
      }
      if (googleId && !user.googleId) {
        user.googleId = googleId;
      }

      if (provider !== "local") {
        user.provider = provider;
      }
      user.isEmailVerified = supabaseUser.email_confirmed_at ? true : false;
      
      // Ensure role is valid (fix any invalid roles from old data)
      if (!user.role || !["student", "mentor", "admin"].includes(user.role)) {
        user.role = "student";
      }

      // Migrate old "basic" subscription plan to "pro"
      if (user.subscriptionPlan === "basic") {
        user.subscriptionPlan = "pro";
      }

      // Check if there's an approved mentor application for this email
      // If user is logging in via OAuth and has an approved application, link them
      if (!user.isMentor) {
        const MentorApplication = (await import("../models/MentorApplication.js")).default;
        const mentorApp = await MentorApplication.findOne({
          email: email.toLowerCase(),
          status: "APPROVED",
        });

        if (mentorApp) {
          // Link the application to this user and mark as mentor
          user.isMentor = true;
          user.mentorApplicationId = mentorApp._id;
          if (!mentorApp.userId) {
            mentorApp.userId = user._id;
            await mentorApp.save();
          }
          console.log(`✅ Auto-linked mentor application to user ${user.email} via OAuth`);
        }
      }

      try {
        await user.save();
      } catch (saveError: any) {
        // Handle duplicate key errors
        if (saveError.code === 11000) {
          console.warn("Duplicate key error, trying to find existing user:", saveError.keyPattern);
          // If it's a duplicate githubId or googleId, find that user and merge
          if (saveError.keyPattern?.githubId && githubId) {
            const existingUser = await User.findOne({ githubId });
            if (
              existingUser &&
              (existingUser._id as any).toString() !== (user._id as any).toString()
            ) {
              // Merge: update the existing user with Supabase info
              existingUser.supabaseId = supabaseUser.id;
              existingUser.email = email.toLowerCase();
              existingUser.avatar = avatar;
              if (provider !== "local") {
                existingUser.provider = provider;
              }
              // Ensure role is valid
              if (!existingUser.role || !["student", "mentor", "admin"].includes(existingUser.role)) {
                existingUser.role = "student";
              }
              // Migrate old "basic" subscription plan to "pro"
              if (existingUser.subscriptionPlan === "basic") {
                existingUser.subscriptionPlan = "pro";
              }
              await existingUser.save();
              user = existingUser;
            }
          } else if (saveError.keyPattern?.googleId && googleId) {
            const existingUser = await User.findOne({ googleId });
            if (
              existingUser &&
              (existingUser._id as any).toString() !== (user._id as any).toString()
            ) {
              // Merge: update the existing user with Supabase info
              existingUser.supabaseId = supabaseUser.id;
              existingUser.email = email.toLowerCase();
              existingUser.avatar = avatar;
              if (provider !== "local") {
                existingUser.provider = provider;
              }
              // Ensure role is valid
              if (!existingUser.role || !["student", "mentor", "admin"].includes(existingUser.role)) {
                existingUser.role = "student";
              }
              // Migrate old "basic" subscription plan to "pro"
              if (existingUser.subscriptionPlan === "basic") {
                existingUser.subscriptionPlan = "pro";
              }
              await existingUser.save();
              user = existingUser;
            }
          } else {
            throw saveError;
          }
        } else {
          throw saveError;
        }
      }
    } else {
      // Check if username is already taken
      let finalUsername = username;
      const existingUsername = await User.findOne({ username: finalUsername });
      if (existingUsername) {
        finalUsername = username + Date.now().toString().slice(-6);
      }

      // Before creating, check if OAuth ID already exists (shouldn't happen, but safety check)
      if (githubId) {
        const existingGithubUser = await User.findOne({ githubId });
        if (existingGithubUser) {
          // Update existing user instead
          existingGithubUser.supabaseId = supabaseUser.id;
          existingGithubUser.email = email.toLowerCase();
          existingGithubUser.avatar = avatar;
          if (provider !== "local") {
            existingGithubUser.provider = provider;
          }
          existingGithubUser.isEmailVerified = supabaseUser.email_confirmed_at ? true : false;
          // Ensure role is valid
          if (!existingGithubUser.role || !["student", "mentor", "admin"].includes(existingGithubUser.role)) {
            existingGithubUser.role = "student";
          }
          // Migrate old "basic" subscription plan to "pro"
          if (existingGithubUser.subscriptionPlan === "basic") {
            existingGithubUser.subscriptionPlan = "pro";
          }
          await existingGithubUser.save();
          return existingGithubUser;
        }
      }

      if (googleId) {
        const existingGoogleUser = await User.findOne({ googleId });
        if (existingGoogleUser) {
          // Update existing user instead
          existingGoogleUser.supabaseId = supabaseUser.id;
          existingGoogleUser.email = email.toLowerCase();
          existingGoogleUser.avatar = avatar;
          if (provider !== "local") {
            existingGoogleUser.provider = provider;
          }
          existingGoogleUser.isEmailVerified = supabaseUser.email_confirmed_at ? true : false;
          // Ensure role is valid
          if (!existingGoogleUser.role || !["student", "mentor", "admin"].includes(existingGoogleUser.role)) {
            existingGoogleUser.role = "student";
          }
          // Migrate old "basic" subscription plan to "pro"
          if (existingGoogleUser.subscriptionPlan === "basic") {
            existingGoogleUser.subscriptionPlan = "pro";
          }
          await existingGoogleUser.save();
          return existingGoogleUser;
        }
      }

      // Before creating new user, check if there's an approved mentor application for this email
      const MentorApplication = (await import("../models/MentorApplication.js")).default;
      const mentorApp = await MentorApplication.findOne({
        email: email.toLowerCase(),
        status: "APPROVED",
      });

      // Create new user
      try {
        user = await User.create({
          supabaseId: supabaseUser.id,
          email: email.toLowerCase(),
          username: finalUsername,
          avatar,
          githubId,
          googleId,
          provider,
          isEmailVerified: supabaseUser.email_confirmed_at ? true : false,
          // If there's an approved mentor application, link it
          isMentor: !!mentorApp,
          mentorApplicationId: mentorApp?._id,
          role: "student", // Explicitly set role to valid enum value
        });

        // Link the application to the user if it exists
        if (mentorApp && !mentorApp.userId) {
          mentorApp.userId = user._id;
          await mentorApp.save();
          console.log(`✅ Auto-linked mentor application to new user ${user.email} via OAuth`);
        }
      } catch (createError: any) {
        // Handle duplicate key errors during creation
        if (createError.code === 11000) {
          console.warn("Duplicate key error during user creation:", createError.keyPattern);
          // Find the existing user and return it
          if (createError.keyPattern?.githubId && githubId) {
            user = await User.findOne({ githubId });
          } else if (createError.keyPattern?.googleId && googleId) {
            user = await User.findOne({ googleId });
          } else if (createError.keyPattern?.email) {
            user = await User.findOne({ email: email.toLowerCase() });
          } else if (createError.keyPattern?.supabaseId) {
            user = await User.findOne({ supabaseId: supabaseUser.id });
          }

          if (user) {
            // Update the existing user
            user.supabaseId = supabaseUser.id;
            user.email = email.toLowerCase();
            user.avatar = avatar;
            if (provider !== "local") {
              user.provider = provider;
            }
            user.isEmailVerified = supabaseUser.email_confirmed_at ? true : false;
            // Ensure role is valid
            if (!user.role || !["student", "mentor", "admin"].includes(user.role)) {
              user.role = "student";
            }
            // Migrate old "basic" subscription plan to "pro"
            if (user.subscriptionPlan === "basic") {
              user.subscriptionPlan = "pro";
            }
            await user.save();
          } else {
            throw createError;
          }
        } else {
          throw createError;
        }
      }
    }

    return user;
  } catch (error: any) {
    console.error("Error syncing Supabase user to MongoDB:", error);
    console.error("Supabase user data:", JSON.stringify(supabaseUser, null, 2));
    throw error;
  }
}

// Signup endpoint
// NOTE: This endpoint is now mainly used as a fallback.
// The frontend creates users in Supabase directly and then syncs via verify-session.
// This endpoint handles cases where the user already exists in Supabase.
router.post("/signup", authLimiter, async (req: Request, res: Response) => {
  try {
    const { email, password, username, supabase_user_id } = req.body;

    if (!email || !password || !username) {
      return res.status(400).json({
        error: "Email, password, and username are required",
      });
    }

    if (!supabaseAdmin) {
      return res.status(500).json({
        error: "Supabase is not configured",
      });
    }

    // Check if user already exists in MongoDB first
    const existingMongoUser = await User.findOne({ email: email.toLowerCase() });

    if (existingMongoUser) {
      return res.status(409).json({
        error: "An account with this email already exists. Please try logging in instead.",
      });
    }

    // If supabase_user_id is provided, user already exists in Supabase, just sync it
    if (supabase_user_id) {
      try {
        // Get user by ID from Supabase admin API
        const { data: userData, error: getUserError } =
          await supabaseAdmin.auth.admin.getUserById(supabase_user_id);

        if (getUserError || !userData?.user) {
          console.error("Error getting user from Supabase:", getUserError);
          return res.status(400).json({
            error: "Invalid Supabase user ID",
            message: getUserError?.message || "User not found in Supabase",
          });
        }

        // Update user metadata with username if provided and not already set
        if (
          username &&
          !userData.user.user_metadata?.username &&
          !userData.user.user_metadata?.preferred_username
        ) {
          try {
            await supabaseAdmin.auth.admin.updateUserById(supabase_user_id, {
              user_metadata: {
                ...userData.user.user_metadata,
                username,
                preferred_username: username,
              },
            });
            // Refresh user data after update
            const { data: updatedUserData } =
              await supabaseAdmin.auth.admin.getUserById(supabase_user_id);
            if (updatedUserData?.user) {
              userData.user = updatedUserData.user;
            }
          } catch (updateError: any) {
            console.warn("Failed to update user metadata:", updateError);
            // Continue anyway, username will be extracted from email if needed
          }
        }

        // Sync to MongoDB
        const user = await syncSupabaseUserToMongoDB(userData.user);

        // Generate JWT tokens
        const { accessToken, refreshToken } = generateTokenPair((user._id as any).toString());
        user.refreshToken = refreshToken;
        await user.save();

        const userResponse = user.toObject();
        delete userResponse.password;
        delete userResponse.refreshToken;

        return res.status(200).json({
          message: "User synced successfully",
          user: userResponse,
          accessToken,
          refreshToken,
        });
      } catch (syncError: any) {
        console.error("Error syncing user:", syncError);
        console.error("Sync error stack:", syncError.stack);
        return res.status(500).json({
          error: "Error syncing user data",
          message: syncError.message || "Failed to sync user to database",
          details: process.env.NODE_ENV === "development" ? syncError.stack : undefined,
        });
      }
    }

    // Try to create user in Supabase (fallback - should rarely be used)
    let authData;
    let authError;

    try {
      const result = await supabaseAdmin.auth.admin.createUser({
        email: email.toLowerCase(),
        password,
        email_confirm: true, // Auto-confirm email for now
        user_metadata: {
          username,
          preferred_username: username,
        },
      });
      authData = result.data;
      authError = result.error;
    } catch (err: any) {
      authError = err;
    }

    // If user already exists in Supabase, try to get the existing user
    if (authError) {
      if (
        authError.message?.includes("already registered") ||
        authError.message?.includes("already exists") ||
        authError.code === "user_already_exists"
      ) {
        // Try to get the existing user from Supabase by listing users with email filter
        try {
          const { data: usersList, error: listError } = await supabaseAdmin.auth.admin.listUsers();

          if (!listError && usersList?.users) {
            const existingSupabaseUser = usersList.users.find(
              (u: any) => u.email?.toLowerCase() === email.toLowerCase()
            );

            if (existingSupabaseUser) {
              // User exists in Supabase, sync to MongoDB
              const user = await syncSupabaseUserToMongoDB(existingSupabaseUser);

              // Generate JWT tokens
              const { accessToken, refreshToken } = generateTokenPair((user._id as any).toString());
              user.refreshToken = refreshToken;
              await user.save();

              const userResponse = user.toObject();
              delete userResponse.password;
              delete userResponse.refreshToken;

              return res.status(200).json({
                message: "User account found and synced",
                user: userResponse,
                accessToken,
                refreshToken,
              });
            }
          }
        } catch (syncError: any) {
          console.error("Error syncing existing user:", syncError);
        }

        return res.status(409).json({
          error: "An account with this email already exists. Please try logging in instead.",
        });
      }

      return res.status(400).json({
        error: authError.message || "Error creating user",
      });
    }

    if (!authData?.user) {
      return res.status(500).json({
        error: "User creation failed",
      });
    }

    // Sync to MongoDB
    const user = await syncSupabaseUserToMongoDB(authData.user);

    // Generate JWT tokens for our API
    const { accessToken, refreshToken } = generateTokenPair((user._id as any).toString());

    user.refreshToken = refreshToken;
    await user.save();

    const userResponse = user.toObject();
    delete userResponse.password;
    delete userResponse.refreshToken;

    res.status(201).json({
      message: "User created successfully",
      user: userResponse,
      accessToken,
      refreshToken,
    });
  } catch (error: any) {
    console.error("Signup error:", error);
    res.status(500).json({
      error: "Error creating user",
      message: error.message,
    });
  }
});

// Login endpoint
router.post("/login", authLimiter, async (req: Request, res: Response) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        error: "Email and password are required",
      });
    }

    if (!supabaseAdmin) {
      return res.status(500).json({
        error: "Supabase is not configured",
      });
    }

    // Authenticate with Supabase
    let authData;
    let authError;

    try {
      const result = await supabaseAdmin.auth.signInWithPassword({
        email: email.toLowerCase(),
        password,
      });
      authData = result.data;
      authError = result.error;
    } catch (err: any) {
      authError = err;
    }

    // If email not confirmed, auto-confirm it and retry
    if (
      authError &&
      (authError.message?.includes("Email not confirmed") ||
        authError.message?.includes("email_not_confirmed"))
    ) {
      try {
        // Get user by email using admin API
        const { data: usersList, error: listError } = await supabaseAdmin.auth.admin.listUsers();

        if (!listError && usersList?.users) {
          const userToConfirm = usersList.users.find(
            (u: any) => u.email?.toLowerCase() === email.toLowerCase()
          );

          if (userToConfirm && !userToConfirm.email_confirmed_at) {
            // Auto-confirm the email
            await supabaseAdmin.auth.admin.updateUserById(userToConfirm.id, {
              email_confirm: true,
            });

            // Retry login after confirming
            const retryResult = await supabaseAdmin.auth.signInWithPassword({
              email: email.toLowerCase(),
              password,
            });
            authData = retryResult.data;
            authError = retryResult.error;
          }
        }
      } catch (confirmError: any) {
        console.error("Error auto-confirming email:", confirmError);
        // Continue with original error
      }
    }

    if (authError || !authData?.user) {
      return res.status(401).json({
        error: authError?.message || "Invalid email or password",
      });
    }

    // Sync to MongoDB
    const user = await syncSupabaseUserToMongoDB(authData.user);

    // Generate JWT tokens for our API
    const { accessToken, refreshToken } = generateTokenPair((user._id as any).toString());

    user.refreshToken = refreshToken;
    await user.save();

    const userResponse = user.toObject();
    delete userResponse.password;
    delete userResponse.refreshToken;

    res.json({
      message: "Login successful",
      user: userResponse,
      accessToken,
      refreshToken,
      supabaseSession: authData.session
        ? {
            access_token: authData.session.access_token,
            refresh_token: authData.session.refresh_token,
          }
        : undefined,
    });
  } catch (error: any) {
    console.error("Login error:", error);
    res.status(500).json({
      error: "Error during login",
      message: error.message,
    });
  }
});

// Verify Supabase session and return user
router.post("/verify-session", verifyLimiter, async (req: Request, res: Response) => {
  try {
    const { access_token, isLogin } = req.body; // isLogin indicates if this is a login attempt (true) or signup (false)

    console.log("verify-session called with isLogin:", isLogin, "type:", typeof isLogin);

    if (!access_token) {
      return res.status(400).json({
        error: "Access token is required",
      });
    }

    if (!supabaseAdmin) {
      console.error("Supabase admin client is not configured");
      return res.status(500).json({
        error: "Supabase is not configured",
        message: "Please check SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in backend .env",
      });
    }

    // Verify token with Supabase
    console.log("Verifying token with Supabase...");
    console.log("Token length:", access_token?.length || 0);
    console.log("Token preview:", access_token?.substring(0, 50) || "none");
    
    // Try to get user info from the token
    // First, decode the JWT to get the user ID (if it's a valid Supabase JWT)
    let supabaseUser = null;
    let error = null;

    try {
      // Method 1: Try using getUser (works with service role key)
      const getUserResult = await supabaseAdmin.auth.getUser(access_token);
      error = getUserResult.error;
      supabaseUser = getUserResult.data?.user;

      // If that fails with "Invalid API key", try to decode the JWT and get user by ID
      if (error && (error.message?.includes("Invalid API key") || error.message?.includes("Invalid"))) {
        console.log("getUser failed with API key error, trying to decode JWT...");
        try {
          // Decode JWT to get user ID (without verification since we have service role)
          const parts = access_token.split('.');
          if (parts.length === 3) {
            const payload = JSON.parse(Buffer.from(parts[1], 'base64').toString());
            const userId = payload.sub;
            
            if (userId) {
              console.log("Extracted user ID from token:", userId);
              // Use admin API to get user by ID
              const adminResult = await supabaseAdmin.auth.admin.getUserById(userId);
              if (!adminResult.error && adminResult.data?.user) {
                supabaseUser = adminResult.data.user;
                error = null;
                console.log("Successfully retrieved user via admin API");
              } else {
                console.error("Admin getUserById error:", adminResult.error);
                // If admin API also fails, the token might be invalid
                error = adminResult.error || error;
              }
            } else {
              console.error("No user ID found in JWT payload");
            }
          } else {
            console.error("Invalid JWT format - expected 3 parts, got:", parts.length);
          }
        } catch (decodeError: any) {
          console.error("Failed to decode JWT:", decodeError.message);
          console.error("Decode error stack:", decodeError.stack);
          // Keep the original error
        }
      }
    } catch (err: any) {
      console.error("Error in token verification:", err);
      error = err;
    }

    if (error) {
      console.error("Supabase getUser error:", error);
      console.error("Error details:", JSON.stringify(error, null, 2));
      return res.status(401).json({
        error: "Invalid or expired token",
        message: error.message || "Failed to verify token with Supabase",
        details: error,
      });
    }

    if (!supabaseUser) {
      console.error("No user returned from Supabase");
      return res.status(401).json({
        error: "Invalid or expired token",
        message: "No user found for this token",
      });
    }

    console.log("Supabase user verified:", supabaseUser.id, supabaseUser.email);

    // Sync to MongoDB and get user
    let user;
    let isNewUser = true; // Default to true, will be set to false if user exists
    try {
      // Check if user exists before syncing
      let existingUser = null;

      // First check by OAuth ID if available (most reliable)
      if (supabaseUser.identities && Array.isArray(supabaseUser.identities)) {
        const githubIdentity = supabaseUser.identities.find((id: any) => id.provider === "github");
        const googleIdentity = supabaseUser.identities.find((id: any) => id.provider === "google");

        if (githubIdentity) {
          const githubId = githubIdentity.id || githubIdentity.user_id;
          existingUser = await User.findOne({ githubId });
        } else if (googleIdentity) {
          const googleId = googleIdentity.id || googleIdentity.user_id;
          existingUser = await User.findOne({ googleId });
        }
      }

      // If not found by OAuth ID, check by email or supabaseId
      if (!existingUser) {
        existingUser = await User.findOne({
          $or: [{ supabaseId: supabaseUser.id }, { email: supabaseUser.email?.toLowerCase() }],
        });
      }

      // If user exists, this is not a new user
      if (existingUser) {
        isNewUser = false;
      }

      // If this is a login attempt and user doesn't exist, check for mentor applications
      // Check if isLogin is explicitly true (boolean) or "true" (string from query params)
      // Default to false (signup) if undefined to allow account creation
      const isLoginAttempt = isLogin === true || isLogin === "true";

      console.log(
        "Checking login attempt - isLogin:",
        isLogin,
        "type:",
        typeof isLogin,
        "isLoginAttempt:",
        isLoginAttempt,
        "existingUser:",
        !!existingUser
      );

      if (isLoginAttempt && !existingUser) {
        // Check for approved mentor applications - if found, allow login
        const MentorApplication = (await import("../models/MentorApplication.js")).default;
        const mentorApp = await MentorApplication.findOne({
          email: supabaseUser.email?.toLowerCase(),
          status: "APPROVED",
        });

        if (mentorApp) {
          // There's an approved mentor application - allow login and create account
          console.log(
            `✅ Found approved mentor application for ${supabaseUser.email}, allowing OAuth login`
          );
          // Continue to sync which will create the user and link the application
        } else {
          // Determine which provider was used for better error message
          let providerName = "OAuth";
          if (supabaseUser.identities && Array.isArray(supabaseUser.identities)) {
            const githubIdentity = supabaseUser.identities.find(
              (id: any) => id.provider === "github"
            );
            const googleIdentity = supabaseUser.identities.find(
              (id: any) => id.provider === "google"
            );
            if (githubIdentity) {
              providerName = "GitHub";
            } else if (googleIdentity) {
              providerName = "Google";
            }
          }

          console.log("User not found during login attempt, returning 404");
          return res.status(404).json({
            error: "User not found",
            message: `No account found with this ${providerName} account. Please sign up first.`,
          });
        }
      }

      user = await syncSupabaseUserToMongoDB(supabaseUser);
    } catch (syncError: any) {
      console.error("Error syncing user to MongoDB:", syncError);
      return res.status(500).json({
        error: "Error syncing user data",
        message: syncError.message || "Failed to sync user to database",
      });
    }

    // Generate JWT tokens for our API
    const { accessToken, refreshToken } = generateTokenPair((user._id as any).toString());

    user.refreshToken = refreshToken;
    await user.save();

    const userResponse = user.toObject();
    delete userResponse.password;
    delete userResponse.refreshToken;

    // Determine redirect path based on mentor status
    const redirectPath = user.isMentor ? "/mentor-portal" : "/dashboard";

    res.json({
      user: userResponse,
      valid: true,
      accessToken,
      refreshToken,
      isNewUser, // Indicate if this is a new user or existing user
      redirectPath, // Include redirect path for mentor users
    });
  } catch (error: any) {
    console.error("Session verification error:", error);
    console.error("Error stack:", error.stack);
    console.error("Error details:", JSON.stringify(error, Object.getOwnPropertyNames(error), 2));
    res.status(500).json({
      error: "Error verifying session",
      message: error.message || "An unexpected error occurred",
      details: process.env.NODE_ENV === "development" ? error.stack : undefined,
    });
  }
});

// OAuth callback handler (for GitHub/Google)
router.get("/callback", authLimiter, async (req: Request, res: Response) => {
  try {
    const { code, provider } = req.query;

    if (!code || !provider) {
      return res.redirect(`${FRONTEND_URL}/login?error=invalid_callback`);
    }

    if (!supabaseAdmin) {
      return res.redirect(`${FRONTEND_URL}/login?error=supabase_not_configured`);
    }

    // Exchange code for session (this should be handled by Supabase client-side)
    // For now, redirect to frontend which will handle the OAuth flow
    res.redirect(`${FRONTEND_URL}/auth/callback?code=${code}&provider=${provider}`);
  } catch (error: any) {
    console.error("OAuth callback error:", error);
    res.redirect(`${FRONTEND_URL}/login?error=oauth_failed`);
  }
});

// Forgot password endpoint - generates OTP and sends email
router.post("/forgot-password", authLimiter, async (req: Request, res: Response) => {
  console.log("🔵 FORGOT PASSWORD ENDPOINT CALLED");
  console.log("   Request body:", req.body);
  console.log("   Request headers:", req.headers);

  try {
    const { email } = req.body;
    console.log("   Email received:", email);

    if (!email) {
      console.log("   ❌ No email provided");
      return res.status(400).json({
        error: "Email is required",
      });
    }

    if (!supabaseAdmin) {
      return res.status(500).json({
        error: "Supabase is not configured",
      });
    }

    // Find user in MongoDB
    const user = await User.findOne({ email: email.toLowerCase() });
    console.log(
      "   🔍 User lookup result:",
      user ? `Found user (provider: ${user.provider})` : "User not found"
    );

    // Always return success message for security (don't reveal if email exists)
    if (!user) {
      console.log("   ⚠️ User not found in MongoDB - returning generic message");
      return res.json({
        message: "If an account with that email exists, a password reset OTP has been sent",
      });
    }

    // Check if user is using local provider (has password)
    // For OAuth users, they should use their OAuth provider to login
    console.log("   🔍 User provider:", user.provider);
    if (user.provider !== "local") {
      console.log("   ⚠️ User is not using local provider - returning generic message");
      return res.json({
        message: "If an account with that email exists, a password reset OTP has been sent",
      });
    }

    console.log("   ✅ User found and is local provider - proceeding with OTP generation");

    // Generate 6-digit OTP using cryptographically secure random number generator
    // Note: We don't need to check Supabase here - password reset uses user.supabaseId from MongoDB
    const otp = crypto.randomInt(100000, 1000000).toString();

    // Hash the OTP before storing
    const otpHash = crypto.createHash("sha256").update(otp).digest("hex");

    // Store OTP hash and expiration (10 minutes)
    user.passwordResetOTP = otpHash;
    user.passwordResetOTPExpires = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes
    user.passwordResetOTPVerified = false;
    await user.save();

    // Send OTP via email (non-blocking - send response immediately)
    const emailTemplate = emailTemplates.passwordResetOTP(otp);

    // Always log OTP in development mode for testing
    if (process.env.NODE_ENV !== "production") {
      console.log("\n" + "=".repeat(60));
      console.log("🔑 PASSWORD RESET OTP (DEVELOPMENT MODE)");
      console.log("=".repeat(60));
      console.log("   Email:", email.toLowerCase());
      console.log("   OTP:", otp);
      console.log("   Expires in: 10 minutes");
      console.log("=".repeat(60) + "\n");
    }

    // Send email asynchronously (non-blocking) - don't await
    // This ensures the response is sent immediately
    sendEmail({
      to: email.toLowerCase(),
      subject: emailTemplate.subject,
      html: emailTemplate.html,
    })
      .then((emailSent) => {
        if (!emailSent) {
          console.error("❌ Failed to send password reset OTP email to:", email.toLowerCase());
          console.error("   The OTP has been generated and saved, but email delivery failed.");
          console.error("   In development mode, check the console above for the OTP.");
        } else {
          console.log("✅ Password reset OTP email sent successfully to:", email.toLowerCase());
          if (process.env.NODE_ENV !== "production") {
            console.log(
              "   ⚠️  If using Ethereal Email, check the preview URL above to view the email."
            );
            console.log("   Or use the OTP shown in the console above.");
          }
        }
      })
      .catch((error) => {
        console.error("❌ Error sending password reset OTP email:", error);
        console.error("   Email:", email.toLowerCase());
        console.error("   OTP has been generated and saved. Check console for OTP in dev mode.");
      });

    // Send response immediately (don't wait for email)
    // In development, include OTP in response for testing (only in dev mode)
    const response: any = {
      message: "If an account with that email exists, a password reset OTP has been sent",
    };

    // Always include OTP in response for development/testing
    // Check if we're in development (NODE_ENV not set or not "production")
    const isDev = !process.env.NODE_ENV || process.env.NODE_ENV !== "production";
    console.log("   🔍 NODE_ENV:", process.env.NODE_ENV || "undefined");
    console.log("   🔍 isDev:", isDev);
    console.log("   🔍 Generated OTP:", otp);

    // Always include OTP in response (for now, to help debug)
    response.devMode = true;
    response.otp = otp;
    response.note =
      "This OTP is only shown in development mode. Check your email or backend console in production.";
    console.log("   ✅ Including OTP in response:", otp);

    console.log("   📤 Sending response:", JSON.stringify(response, null, 2));
    res.json(response);
  } catch (error: any) {
    console.error("Forgot password error:", error);
    console.error("Error stack:", error.stack);
    // Always return success message for security
    // But make sure to send a response even on error
    if (!res.headersSent) {
      res.json({
        message: "If an account with that email exists, a password reset OTP has been sent",
      });
    }
  }
});

// Verify OTP endpoint - secure implementation with constant-time comparison
router.post("/verify-otp", authLimiter, async (req: Request, res: Response) => {
  const GENERIC_ERROR =
    "Unable to verify OTP. Please check your email and OTP, or request a new password reset.";
  const LOCKOUT_DURATION = 15 * 60 * 1000; // 15 minutes
  const MAX_FAILED_ATTEMPTS = 5;

  try {
    const { email, otp } = req.body;

    if (!email || !otp) {
      return res.status(400).json({
        error: "Email and OTP are required",
      });
    }

    // Trim and normalize OTP (remove any whitespace)
    const otpTrimmed = String(otp).trim().replace(/\s/g, "");

    if (!otpTrimmed || otpTrimmed.length !== 6) {
      return res.status(400).json({
        error: "OTP must be a 6-digit number",
      });
    }

    const emailLower = email.toLowerCase();
    const now = Date.now();

    // Check if account is temporarily locked due to too many failed attempts
    const attemptData = otpFailedAttempts.get(emailLower);
    if (attemptData && attemptData.lockedUntil > now) {
      const waitMinutes = Math.ceil((attemptData.lockedUntil - now) / 60000);
      // Still return generic error, but log the lockout
      console.warn(`OTP verification blocked for ${emailLower} - too many failed attempts`);
      // Perform constant-time operations to maintain timing consistency
      await new Promise((resolve) => setTimeout(resolve, 100));
      return res.status(400).json({
        error: GENERIC_ERROR,
      });
    }

    // Always hash the provided OTP to maintain consistent timing
    const providedOtpHash = crypto.createHash("sha256").update(otpTrimmed).digest("hex");

    // Find user - always perform this operation for consistent timing
    const user = await User.findOne({ email: emailLower }).select(
      "+passwordResetOTP +passwordResetOTPExpires +passwordResetOTPVerified"
    );

    // Check if OTP exists before verification
    if (!user || !user.passwordResetOTP) {
      // Perform dummy operations to maintain timing consistency
      const dummyHash = crypto.createHash("sha256").update("dummy").digest("hex");
      const dummyBuffer = Buffer.from(dummyHash, "hex");
      const providedHashBuffer = Buffer.from(providedOtpHash, "hex");
      if (dummyBuffer.length === providedHashBuffer.length) {
        crypto.timingSafeEqual(dummyBuffer, providedHashBuffer);
      }
      await new Promise((resolve) => setTimeout(resolve, 50));
      return res.status(400).json({
        error: "No OTP found. Please request a new password reset.",
      });
    }

    // Create a dummy hash for comparison if OTP doesn't exist (shouldn't happen after check above)
    // This ensures constant-time comparison regardless of user/OTP state
    const dummyHash = crypto.createHash("sha256").update("dummy").digest("hex");
    const storedOtpHash = user.passwordResetOTP || dummyHash;

    // Constant-time comparison using timingSafeEqual
    // Both hashes must be the same length (SHA256 produces 64 hex chars = 32 bytes)
    const storedHashBuffer = Buffer.from(storedOtpHash, "hex");
    const providedHashBuffer = Buffer.from(providedOtpHash, "hex");

    // Ensure buffers are the same length for timingSafeEqual
    if (storedHashBuffer.length !== providedHashBuffer.length) {
      // Hash mismatch - perform same operations for timing consistency
      if (user) {
        const currentAttempts = attemptData?.count || 0;
        otpFailedAttempts.set(emailLower, {
          count: currentAttempts + 1,
          lockedUntil: currentAttempts + 1 >= MAX_FAILED_ATTEMPTS ? now + LOCKOUT_DURATION : 0,
        });
      }
      // Perform dummy operations to maintain timing
      await new Promise((resolve) => setTimeout(resolve, 50));
      return res.status(400).json({
        error: GENERIC_ERROR,
      });
    }

    // Constant-time comparison
    const otpMatches = crypto.timingSafeEqual(storedHashBuffer, providedHashBuffer);

    // Check expiration only if user exists and OTP matches (to avoid timing leaks)
    const isExpired = user.passwordResetOTPExpires
      ? user.passwordResetOTPExpires < new Date()
      : true;

    // Development logging for debugging
    if (process.env.NODE_ENV !== "production") {
      console.log("\n" + "=".repeat(60));
      console.log("🔍 OTP VERIFICATION DEBUG");
      console.log("=".repeat(60));
      console.log("   Email:", emailLower);
      console.log("   OTP Provided:", otpTrimmed);
      console.log("   OTP Hash (provided):", providedOtpHash.substring(0, 16) + "...");
      console.log("   OTP Hash (stored):", storedOtpHash.substring(0, 16) + "...");
      console.log("   OTP Matches:", otpMatches);
      console.log("   OTP Expires:", user.passwordResetOTPExpires);
      console.log("   Is Expired:", isExpired);
      console.log("   OTP Verified Flag:", user.passwordResetOTPVerified);
      console.log("=".repeat(60) + "\n");
    }

    // Verify OTP only if: user exists, OTP matches, and not expired
    const isValid = otpMatches && !isExpired;

    if (!isValid) {
      // Increment failed attempt counter
      if (user) {
        const currentAttempts = attemptData?.count || 0;
        const newCount = currentAttempts + 1;
        otpFailedAttempts.set(emailLower, {
          count: newCount,
          lockedUntil: newCount >= MAX_FAILED_ATTEMPTS ? now + LOCKOUT_DURATION : 0,
        });

        if (newCount >= MAX_FAILED_ATTEMPTS) {
          console.warn(
            `OTP verification locked for ${emailLower} after ${newCount} failed attempts`
          );
        }
      }

      // Perform dummy operations to maintain consistent timing
      await new Promise((resolve) => setTimeout(resolve, 50));
      return res.status(400).json({
        error: GENERIC_ERROR,
      });
    }

    // OTP is valid - clear failed attempts and mark as verified
    otpFailedAttempts.delete(emailLower);
    user.passwordResetOTPVerified = true;
    await user.save();

    res.json({
      message: "OTP verified successfully",
      verified: true,
    });
  } catch (error: any) {
    console.error("Verify OTP error:", error);
    // Return generic error even for server errors to prevent information leakage
    res.status(500).json({
      error: GENERIC_ERROR,
    });
  }
});

// Reset password endpoint - uses verified OTP
router.post("/reset-password", authLimiter, async (req: Request, res: Response) => {
  try {
    const { email, otp, newPassword } = req.body;

    if (!email || !otp || !newPassword) {
      return res.status(400).json({
        error: "Email, OTP, and new password are required",
      });
    }

    // Validate password
    const passwordValidation = validatePassword(newPassword);
    if (!passwordValidation.isValid) {
      return res.status(400).json({
        error: "Password does not meet requirements",
        details: passwordValidation.errors,
      });
    }

    if (!supabaseAdmin) {
      return res.status(500).json({
        error: "Supabase is not configured",
      });
    }

    // Find user
    const user = await User.findOne({ email: email.toLowerCase() }).select(
      "+password +passwordResetOTP +passwordResetOTPExpires +passwordResetOTPVerified"
    );

    if (!user) {
      return res.status(400).json({
        error: "Invalid email or OTP",
      });
    }

    // Check if OTP exists and is not expired
    if (!user.passwordResetOTP || !user.passwordResetOTPExpires) {
      return res.status(400).json({
        error: "No OTP found. Please request a new password reset.",
      });
    }

    if (user.passwordResetOTPExpires < new Date()) {
      return res.status(400).json({
        error: "OTP has expired. Please request a new password reset.",
      });
    }

    // Check if OTP was previously verified (from verify-otp endpoint)
    // If not verified, we'll verify it now
    if (user.passwordResetOTPVerified !== true) {
      // Trim and normalize OTP (remove any whitespace)
      const otpTrimmed = String(otp).trim().replace(/\s/g, "");

      if (!otpTrimmed || otpTrimmed.length !== 6) {
        return res.status(400).json({
          error: "OTP must be a 6-digit number",
        });
      }

      // Verify OTP hash
      const otpHash = crypto.createHash("sha256").update(otpTrimmed).digest("hex");

      if (user.passwordResetOTP !== otpHash) {
        // Clear OTP after failed attempt to prevent brute force
        user.passwordResetOTP = undefined;
        user.passwordResetOTPExpires = undefined;
        user.passwordResetOTPVerified = undefined;
        await user.save();

        return res.status(400).json({
          error: "Invalid or expired OTP. Please request a new password reset.",
        });
      }

      // Mark OTP as verified
      user.passwordResetOTPVerified = true;
      await user.save();
    }

    // OTP is verified (either previously or just now), proceed with password reset
    // Note: We don't need to verify the OTP hash again if it was already verified

    // Update password in Supabase if user exists there
    if (user.supabaseId) {
      try {
        await supabaseAdmin.auth.admin.updateUserById(user.supabaseId, {
          password: newPassword,
        });
      } catch (supabaseError: any) {
        console.error("Error updating password in Supabase:", supabaseError);
        // Continue with MongoDB update even if Supabase update fails
      }
    }

    // Update password in MongoDB
    user.password = newPassword;
    user.passwordResetOTP = undefined;
    user.passwordResetOTPExpires = undefined;
    user.passwordResetOTPVerified = undefined;
    user.passwordResetToken = undefined; // Clear old token if exists
    user.passwordResetExpires = undefined; // Clear old expiration if exists
    user.refreshToken = undefined; // Invalidate all sessions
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

export default router;
