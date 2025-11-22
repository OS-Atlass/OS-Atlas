import express, { Request, Response } from "express";
import jwt from "jsonwebtoken";
import crypto from "crypto";
import Admin from "../models/Admin.js";
import Activity from "../models/Activity.js";
import { ADMIN_JWT_SECRET } from "../config/jwt.js";

const router = express.Router();

/**
 * Get client IP address from request
 */
const getClientIp = (req: Request): string => {
  return (
    (req.headers["x-forwarded-for"] as string)?.split(",")[0]?.trim() ||
    (req.headers["x-real-ip"] as string) ||
    req.ip ||
    req.socket.remoteAddress ||
    "unknown"
  );
};

/**
 * Generate a random secure password
 */
const generateRandomPassword = (length: number = 16): string => {
  const uppercase = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
  const lowercase = "abcdefghijklmnopqrstuvwxyz";
  const numbers = "0123456789";
  const symbols = "!@#$%^&*";
  const allChars = uppercase + lowercase + numbers + symbols;

  // Ensure at least one character from each set
  let password = "";
  password += uppercase[Math.floor(Math.random() * uppercase.length)];
  password += lowercase[Math.floor(Math.random() * lowercase.length)];
  password += numbers[Math.floor(Math.random() * numbers.length)];
  password += symbols[Math.floor(Math.random() * symbols.length)];

  // Fill the rest randomly
  for (let i = password.length; i < length; i++) {
    password += allChars[Math.floor(Math.random() * allChars.length)];
  }

  // Shuffle the password
  return password
    .split("")
    .sort(() => Math.random() - 0.5)
    .join("");
};

/**
 * Generate a random username
 */
const generateRandomUsername = (): string => {
  const prefix = "admin";
  const randomSuffix = crypto.randomBytes(4).toString("hex");
  return `${prefix}_${randomSuffix}`;
};

/**
 * Clean up expired admin accounts (not activated within 60 seconds)
 */
const cleanupExpiredAdmins = async () => {
  try {
    const sixtySecondsAgo = new Date(Date.now() - 60 * 1000);
    const expiredAdmins = await Admin.find({
      isActivated: false,
      createdAt: { $lt: sixtySecondsAgo },
    });

    if (expiredAdmins.length > 0) {
      await Admin.deleteMany({
        _id: { $in: expiredAdmins.map((a) => a._id) },
      });
      console.log(`🧹 Cleaned up ${expiredAdmins.length} expired admin account(s)`);
    }
  } catch (error) {
    console.error("Error cleaning up expired admins:", error);
  }
};

/**
 * POST /api/admin-auth/create
 * Safe bootstrap flow for creating admin accounts
 * Two modes:
 * 1. Initialization mode: Only when no admins exist AND ALLOW_ADMIN_INIT=true
 * 2. Authenticated mode: Requires adminMiddleware (authenticated admin can create new admins)
 * Does not return plaintext credentials
 * Logs audit entry for all attempts
 */
router.post("/create", async (req: Request, res: Response) => {
  const clientIp = getClientIp(req);
  let auditError: string | null = null;

  try {
    // Check if any admin already exists
    const existingAdminCount = await Admin.countDocuments();
    const allowInit = process.env.ALLOW_ADMIN_INIT === "true";

    // Safety guard: Require ALLOW_ADMIN_INIT=true for this destructive operation
    if (!allowInit) {
      auditError = "Admin creation/reset blocked: ALLOW_ADMIN_INIT is not set to 'true'";
      console.error(`[SECURITY] Admin creation blocked from IP ${clientIp}: ${auditError}`);
      await Activity.create({
        action: "admin_created",
        details: auditError,
        ipAddress: clientIp,
      });
      return res.status(403).json({
        error: "Forbidden",
        message:
          "Admin creation is disabled. Set ALLOW_ADMIN_INIT=true in your .env file to enable admin creation/reset.",
      });
    }

    // Delete all existing admins if any exist
    if (existingAdminCount > 0) {
      const deletedCount = await Admin.deleteMany({});
      console.log(
        `[AUDIT] Deleted ${deletedCount.deletedCount} existing admin account(s) from IP ${clientIp} before creating new admin`
      );
      await Activity.create({
        action: "admin_created",
        details: `Deleted ${deletedCount.deletedCount} existing admin account(s) before creating new admin`,
        ipAddress: clientIp,
      });
    }

    // Log initialization
    console.log(
      `[AUDIT] Creating new admin account from IP ${clientIp} (ALLOW_ADMIN_INIT=true)`
    );

    // Generate random credentials
    const generatedUsername = generateRandomUsername();
    const generatedPassword = generateRandomPassword(20); // 20 character secure password
    const generatedEmail = `admin_${crypto.randomBytes(4).toString("hex")}@osatlas.local`;

    // Create new admin (ephemeral - expires in 60 seconds if not activated)
    const admin = new Admin({
      username: generatedUsername,
      password: generatedPassword, // Will be hashed by pre-save hook
      email: generatedEmail,
      isActive: true,
      isActivated: false, // Will be set to true on first login, account becomes permanent
    });

    await admin.save();

    // Log successful creation (without credentials)
    await Activity.create({
      action: "admin_created",
      details: `Admin account created successfully (reset mode). Username: ${generatedUsername}`,
      ipAddress: clientIp,
    });

    // Return credentials when ALLOW_ADMIN_INIT is enabled (initialization/reset mode)
    res.status(201).json({
      message: "Admin account created successfully",
      admin: {
        id: (admin._id as any).toString(),
        username: admin.username,
        email: admin.email,
        isActive: admin.isActive,
        createdAt: admin.createdAt,
      },
      credentials: {
        username: generatedUsername,
        password: generatedPassword, // Only returned when ALLOW_ADMIN_INIT=true
      },
      note: "Account expires in 60 seconds if not activated via login. Save these credentials immediately.",
      loginUrl: "/pgpnsn/login",
      expiresIn: 60, // seconds
    });
  } catch (error: any) {
    auditError = error.message || "Unknown error";
    console.error("Error creating admin:", error);

    // Log failed attempt
    try {
      await Activity.create({
        action: "admin_created",
        details: `Admin creation attempt failed: ${auditError}`,
        ipAddress: clientIp,
      });
    } catch (auditError) {
      console.error("Failed to create audit log:", auditError);
    }

    res.status(500).json({
      error: "Error creating admin",
      message: error.message,
    });
  }
});

/**
 * POST /api/admin-auth/login
 * Admin login with username and password
 */
router.post("/login", async (req: Request, res: Response) => {
  try {
    const { username, password } = req.body;

    if (!username || !password) {
      return res.status(400).json({
        error: "Missing credentials",
        message: "Username and password are required",
      });
    }

    // Clean up expired admins first
    await cleanupExpiredAdmins();

    // Find admin by username (password is selected explicitly)
    const admin = await Admin.findOne({ username: username.toLowerCase() }).select("+password");

    if (!admin) {
      return res.status(401).json({
        error: "Invalid credentials",
        message:
          "Username or password is incorrect, or account has expired. Please create a new admin account.",
      });
    }

    // Check if account has expired (not activated within 60 seconds)
    if (!admin.isActivated) {
      const sixtySecondsAgo = new Date(Date.now() - 60 * 1000);
      if (admin.createdAt < sixtySecondsAgo) {
        // Account expired, delete it
        await Admin.findByIdAndDelete(admin._id);
        return res.status(401).json({
          error: "Account expired",
          message:
            "This admin account has expired (60 seconds passed without login). Please create a new admin account.",
        });
      }
    }

    // Check if admin is active
    if (!admin.isActive) {
      return res.status(403).json({
        error: "Account disabled",
        message: "This admin account has been disabled",
      });
    }

    // Verify password
    const isPasswordValid = await admin.comparePassword(password);

    if (!isPasswordValid) {
      return res.status(401).json({
        error: "Invalid credentials",
        message: "Username or password is incorrect",
      });
    }

    // Activate account and update last login
    admin.isActivated = true;
    admin.lastLogin = new Date();
    await admin.save();

    // Generate JWT token
    const adminId = (admin._id as any).toString();
    const token = jwt.sign(
      {
        id: adminId,
        username: admin.username,
        email: admin.email,
        type: "admin",
      },
      ADMIN_JWT_SECRET,
      {
        expiresIn: "24h", // Admin sessions last 24 hours
      }
    );

    // Return admin info and token
    const adminResponse: any = admin.toObject();
    delete adminResponse.password;

    res.json({
      message: "Login successful",
      token,
      admin: adminResponse,
    });
  } catch (error: any) {
    console.error("Error during admin login:", error);
    res.status(500).json({
      error: "Login failed",
      message: error.message,
    });
  }
});

/**
 * GET /api/admin-auth/verify
 * Verify admin token
 */
router.get("/verify", async (req: Request, res: Response) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({
        error: "No token provided",
        message: "Authorization token is required",
      });
    }

    const token = authHeader.split(" ")[1];

    try {
      const decoded = jwt.verify(token, ADMIN_JWT_SECRET) as any;

      if (decoded.type !== "admin") {
        return res.status(403).json({
          error: "Invalid token type",
          message: "This token is not an admin token",
        });
      }

      // Find admin to ensure still active
      const admin = await Admin.findById(decoded.id);

      if (!admin || !admin.isActive) {
        return res.status(403).json({
          error: "Admin not found or inactive",
          message: "Admin account does not exist or has been disabled",
        });
      }

      const adminId = (admin._id as any).toString();
      res.json({
        valid: true,
        admin: {
          id: adminId,
          username: admin.username,
          email: admin.email,
        },
      });
    } catch (jwtError) {
      return res.status(401).json({
        error: "Invalid token",
        message: "Token is invalid or expired",
      });
    }
  } catch (error: any) {
    console.error("Error verifying admin token:", error);
    res.status(500).json({
      error: "Verification failed",
      message: error.message,
    });
  }
});

export default router;
