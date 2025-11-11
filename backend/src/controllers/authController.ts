import { Request, Response } from "express";
import crypto from "crypto";
import jwt from "jsonwebtoken";
import User from "../models/User.js";
import { generateTokenPair, verifyRefreshToken, verifyAccessToken } from "../utils/tokenUtils.js";
import { validatePassword, validateEmail, validateUsername } from "../utils/passwordValidator.js";
import {
  HTTP_STATUS,
  ERROR_MESSAGES,
  SUCCESS_MESSAGES,
  DEFAULT_AVATAR_URL,
  TOKEN_CONFIG,
} from "../constants/index.js";
import { env } from "../config/env.js";
import {
  ValidationError,
  UnauthorizedError,
  ConflictError,
  NotFoundError,
} from "../errors/AppError.js";
import emailService from "../services/emailService.js";
import auditService, { AuditEventType } from "../services/auditService.js";

export const signup = async (req: Request, res: Response): Promise<void> => {
  const { email, password, username } = req.body;
  const ipAddress = req.ip || req.socket.remoteAddress;
  const userAgent = req.headers["user-agent"];

  if (!email || !password || !username) {
    throw new ValidationError("Email, password, and username are required");
  }

  if (!validateEmail(email)) {
    throw new ValidationError(ERROR_MESSAGES.INVALID_EMAIL);
  }

  const usernameValidation = validateUsername(username);
  if (!usernameValidation.isValid) {
    throw new ValidationError(ERROR_MESSAGES.INVALID_USERNAME, usernameValidation.errors);
  }

  const passwordValidation = validatePassword(password);
  if (!passwordValidation.isValid) {
    throw new ValidationError(ERROR_MESSAGES.PASSWORD_REQUIREMENTS, passwordValidation.errors);
  }

  const existingUser = await User.findOne({ email: email.toLowerCase() });
  if (existingUser) {
    throw new ConflictError(ERROR_MESSAGES.USER_EXISTS);
  }

  const existingUsername = await User.findOne({ username });
  if (existingUsername) {
    throw new ConflictError(ERROR_MESSAGES.USERNAME_TAKEN);
  }

  // Generate email verification token
  const verificationToken = crypto.randomBytes(32).toString("hex");
  const verificationTokenHash = crypto.createHash("sha256").update(verificationToken).digest("hex");

  const user = await User.create({
    email: email.toLowerCase(),
    password,
    username,
    avatar: `${DEFAULT_AVATAR_URL}${encodeURIComponent(username)}`,
    provider: "local",
    isEmailVerified: false,
    emailVerificationToken: verificationTokenHash,
    emailVerificationExpires: new Date(Date.now() + TOKEN_CONFIG.EMAIL_VERIFICATION_EXPIRY),
    accountStatus: "pending_verification",
  });

  // Send verification email (async, don't wait)
  emailService
    .sendVerificationEmail(user.email, user.username, verificationToken)
    .catch((error) => {
      console.error("Failed to send verification email:", error);
    });

  // Log signup event
  await auditService.logSignup({
    userId: (user._id as any).toString(),
    email: user.email,
    ipAddress,
    userAgent,
    provider: "local",
  });

  // Don't generate tokens for unverified accounts in strict mode
  // For better UX, we can generate tokens but restrict access to certain features
  const { accessToken, refreshToken } = generateTokenPair((user._id as any).toString());

  user.refreshToken = refreshToken;
  await user.save();

  const userResponse = user.toObject();
  delete userResponse.password;
  delete userResponse.refreshToken;
  delete userResponse.emailVerificationToken;

  res.status(HTTP_STATUS.CREATED).json({
    message: SUCCESS_MESSAGES.USER_CREATED,
    user: userResponse,
    accessToken,
    refreshToken,
    requiresEmailVerification: true,
  });
};

export const login = async (req: Request, res: Response): Promise<void> => {
  const { email, password } = req.body;
  const ipAddress = req.ip || req.socket.remoteAddress;
  const userAgent = req.headers["user-agent"];

  if (!email || !password) {
    throw new ValidationError(ERROR_MESSAGES.EMAIL_PASSWORD_REQUIRED);
  }

  const user = await User.findOne({ email: email.toLowerCase() }).select(
    "+password +accountLockedUntil +failedLoginAttempts"
  );

  if (!user) {
    await auditService.logFailedLogin({
      email: email.toLowerCase(),
      ipAddress,
      userAgent,
      reason: "User not found",
    });
    throw new UnauthorizedError(ERROR_MESSAGES.INVALID_CREDENTIALS);
  }

  // Check if account is locked
  if (user.isAccountLocked()) {
    await auditService.logFailedLogin({
      email: user.email,
      ipAddress,
      userAgent,
      reason: "Account locked",
    });
    throw new UnauthorizedError(ERROR_MESSAGES.ACCOUNT_LOCKED);
  }

  // Check if account is suspended
  if (user.accountStatus === "suspended") {
    await auditService.logFailedLogin({
      email: user.email,
      ipAddress,
      userAgent,
      reason: "Account suspended",
    });
    throw new UnauthorizedError(ERROR_MESSAGES.ACCOUNT_SUSPENDED);
  }

  if (user.provider !== "local") {
    await auditService.logFailedLogin({
      email: user.email,
      ipAddress,
      userAgent,
      reason: "Wrong auth provider",
    });
    throw new UnauthorizedError(
      `This account was registered using ${user.provider}. Please use ${user.provider} to log in.`
    );
  }

  const isPasswordValid = await user.comparePassword(password);
  if (!isPasswordValid) {
    await user.incrementFailedLogins();
    await auditService.logFailedLogin({
      email: user.email,
      ipAddress,
      userAgent,
      reason: "Invalid password",
    });
    throw new UnauthorizedError(ERROR_MESSAGES.INVALID_CREDENTIALS);
  }

  // Reset failed login attempts on successful login
  await user.resetFailedLogins();

  // Update last login info
  user.lastLoginAt = new Date();
  user.lastLoginIp = ipAddress;

  const { accessToken, refreshToken } = generateTokenPair((user._id as any).toString());

  user.refreshToken = refreshToken;
  await user.save();

  // Log successful login
  await auditService.logLogin({
    userId: (user._id as any).toString(),
    email: user.email,
    ipAddress,
    userAgent,
    success: true,
  });

  const userResponse = user.toObject();
  delete userResponse.password;
  delete userResponse.refreshToken;
  delete userResponse.accountLockedUntil;
  delete userResponse.emailVerificationToken;

  res.json({
    message: SUCCESS_MESSAGES.LOGIN_SUCCESS,
    user: userResponse,
    accessToken,
    refreshToken,
    emailVerified: user.isEmailVerified,
  });
};

export const forgotPassword = async (req: Request, res: Response): Promise<void> => {
  const { email } = req.body;

  if (!email) {
    throw new ValidationError(ERROR_MESSAGES.EMAIL_REQUIRED);
  }

  const user = await User.findOne({ email: email.toLowerCase() });

  if (!user || user.provider !== "local") {
    res.json({ message: SUCCESS_MESSAGES.PASSWORD_RESET_SENT });
    return;
  }

  const resetToken = crypto.randomBytes(32).toString("hex");
  const resetTokenHash = crypto.createHash("sha256").update(resetToken).digest("hex");

  user.passwordResetToken = resetTokenHash;
  user.passwordResetExpires = new Date(Date.now() + TOKEN_CONFIG.PASSWORD_RESET_EXPIRY);
  await user.save();

  // Send password reset email
  await emailService.sendPasswordResetEmail(user.email, user.username, resetToken);

  // Log the event
  await auditService.log({
    eventType: AuditEventType.PASSWORD_RESET_REQUEST,
    userId: (user._id as any).toString(),
    email: user.email,
    success: true,
  });

  res.json({
    message: SUCCESS_MESSAGES.PASSWORD_RESET_SENT,
  });
};

export const resetPassword = async (req: Request, res: Response): Promise<void> => {
  const { token, newPassword } = req.body;

  if (!token || !newPassword) {
    throw new ValidationError("Token and new password are required");
  }

  const passwordValidation = validatePassword(newPassword);
  if (!passwordValidation.isValid) {
    throw new ValidationError(ERROR_MESSAGES.PASSWORD_REQUIREMENTS, passwordValidation.errors);
  }

  const resetTokenHash = crypto.createHash("sha256").update(token).digest("hex");

  const user = await User.findOne({
    passwordResetToken: resetTokenHash,
    passwordResetExpires: { $gt: Date.now() },
  }).select("+password +passwordResetToken +passwordResetExpires");

  if (!user) {
    throw new ValidationError("Invalid or expired reset token");
  }

  user.password = newPassword;
  user.passwordResetToken = undefined;
  user.passwordResetExpires = undefined;
  user.refreshToken = undefined;
  await user.save();

  res.json({ message: SUCCESS_MESSAGES.PASSWORD_RESET_SUCCESS });
};

export const changePassword = async (req: Request, res: Response): Promise<void> => {
  const token = req.headers.authorization?.replace("Bearer ", "");
  if (!token) {
    throw new UnauthorizedError(ERROR_MESSAGES.NO_TOKEN);
  }

  const decoded = verifyAccessToken(token);
  const { currentPassword, newPassword } = req.body;
  const ipAddress = req.ip || req.socket.remoteAddress;
  const userAgent = req.headers["user-agent"];

  if (!currentPassword || !newPassword) {
    throw new ValidationError("Current password and new password are required");
  }

  const passwordValidation = validatePassword(newPassword);
  if (!passwordValidation.isValid) {
    throw new ValidationError(ERROR_MESSAGES.PASSWORD_REQUIREMENTS, passwordValidation.errors);
  }

  const user = await User.findById(decoded.id).select("+password");

  if (!user) {
    throw new NotFoundError(ERROR_MESSAGES.USER_NOT_FOUND);
  }

  if (user.provider !== "local") {
    throw new ValidationError("Cannot change password for OAuth accounts");
  }

  const isPasswordValid = await user.comparePassword(currentPassword);
  if (!isPasswordValid) {
    throw new UnauthorizedError("Current password is incorrect");
  }

  user.password = newPassword;
  user.passwordChangedAt = new Date();
  user.refreshToken = undefined;
  await user.save();

  const { accessToken, refreshToken } = generateTokenPair((user._id as any).toString());
  user.refreshToken = refreshToken;
  await user.save();

  // Log password change
  await auditService.logPasswordChange({
    userId: (user._id as any).toString(),
    email: user.email,
    ipAddress,
    userAgent,
  });

  res.json({
    message: SUCCESS_MESSAGES.PASSWORD_CHANGED,
    accessToken,
    refreshToken,
  });
};

export const verifyToken = async (req: Request, res: Response): Promise<void> => {
  const token = req.headers.authorization?.replace("Bearer ", "");
  if (!token) {
    throw new UnauthorizedError(ERROR_MESSAGES.NO_TOKEN);
  }

  const decoded = verifyAccessToken(token);
  const user = await User.findById(decoded.id).select("-__v -refreshToken");

  if (!user) {
    throw new UnauthorizedError(ERROR_MESSAGES.USER_NOT_FOUND);
  }

  res.json({ user, valid: true });
};

export const refreshToken = async (req: Request, res: Response): Promise<void> => {
  const { refreshToken } = req.body;

  if (!refreshToken) {
    throw new UnauthorizedError(ERROR_MESSAGES.REFRESH_TOKEN_REQUIRED);
  }

  const decoded = verifyRefreshToken(refreshToken);

  const user = await User.findById(decoded.id);

  if (!user || user.refreshToken !== refreshToken) {
    throw new UnauthorizedError(ERROR_MESSAGES.INVALID_REFRESH_TOKEN);
  }

  const { accessToken, refreshToken: newRefreshToken } = generateTokenPair(
    (user._id as any).toString()
  );

  user.refreshToken = newRefreshToken;
  await user.save();

  res.json({
    accessToken,
    refreshToken: newRefreshToken,
    message: SUCCESS_MESSAGES.TOKENS_REFRESHED,
  });
};

export const logout = async (req: Request, res: Response): Promise<void> => {
  try {
    const token = req.headers.authorization?.replace("Bearer ", "");

    if (token) {
      const decoded = jwt.decode(token) as { id: string } | null;
      if (decoded?.id) {
        await User.findByIdAndUpdate(decoded.id, { refreshToken: null });
      }
    }

    res.json({ message: SUCCESS_MESSAGES.LOGOUT_SUCCESS });
  } catch {
    res.json({ message: SUCCESS_MESSAGES.LOGOUT_SUCCESS });
  }
};

export const handleOAuthCallback = async (req: Request, provider: string): Promise<string> => {
  const user = req.user as any;
  if (!user) {
    return `${env.FRONTEND_URL}/login?error=authentication_failed`;
  }

  const { accessToken, refreshToken } = generateTokenPair(user._id.toString());

  await User.findByIdAndUpdate(user._id, { refreshToken });

  return `${env.FRONTEND_URL}/auth/callback?token=${accessToken}&refreshToken=${refreshToken}&provider=${provider}`;
};

// Email Verification
export const verifyEmail = async (req: Request, res: Response): Promise<void> => {
  const { token } = req.body;
  const ipAddress = req.ip || req.socket.remoteAddress;

  if (!token) {
    throw new ValidationError("Verification token is required");
  }

  const tokenHash = crypto.createHash("sha256").update(token).digest("hex");

  const user = await User.findOne({
    emailVerificationToken: tokenHash,
    emailVerificationExpires: { $gt: Date.now() },
  }).select("+emailVerificationToken +emailVerificationExpires");

  if (!user) {
    throw new ValidationError(ERROR_MESSAGES.INVALID_VERIFICATION_TOKEN);
  }

  if (user.isEmailVerified) {
    throw new ValidationError(ERROR_MESSAGES.EMAIL_ALREADY_VERIFIED);
  }

  user.isEmailVerified = true;
  user.emailVerificationToken = undefined;
  user.emailVerificationExpires = undefined;
  user.accountStatus = "active";
  await user.save();

  // Send welcome email
  await emailService.sendWelcomeEmail(user.email, user.username);

  // Log verification
  await auditService.logEmailVerification({
    userId: (user._id as any).toString(),
    email: user.email,
    ipAddress,
  });

  res.json({
    message: SUCCESS_MESSAGES.EMAIL_VERIFIED,
    success: true,
  });
};

export const resendVerificationEmail = async (req: Request, res: Response): Promise<void> => {
  const { email } = req.body;

  if (!email) {
    throw new ValidationError(ERROR_MESSAGES.EMAIL_REQUIRED);
  }

  const user = await User.findOne({ email: email.toLowerCase() });

  if (!user) {
    // Don't reveal if email exists or not
    res.json({ message: SUCCESS_MESSAGES.VERIFICATION_EMAIL_SENT });
    return;
  }

  if (user.isEmailVerified) {
    throw new ValidationError(ERROR_MESSAGES.EMAIL_ALREADY_VERIFIED);
  }

  // Generate new verification token
  const verificationToken = crypto.randomBytes(32).toString("hex");
  const verificationTokenHash = crypto.createHash("sha256").update(verificationToken).digest("hex");

  user.emailVerificationToken = verificationTokenHash;
  user.emailVerificationExpires = new Date(Date.now() + TOKEN_CONFIG.EMAIL_VERIFICATION_EXPIRY);
  await user.save();

  // Send verification email
  await emailService.sendVerificationEmail(user.email, user.username, verificationToken);

  // Log the event
  await auditService.log({
    eventType: AuditEventType.EMAIL_VERIFICATION_SENT,
    userId: (user._id as any).toString(),
    email: user.email,
    success: true,
  });

  res.json({
    message: SUCCESS_MESSAGES.VERIFICATION_EMAIL_SENT,
  });
};

// Availability Checks
export const checkEmailAvailability = async (req: Request, res: Response): Promise<void> => {
  const { email } = req.body;

  if (!email) {
    throw new ValidationError(ERROR_MESSAGES.EMAIL_REQUIRED);
  }

  if (!validateEmail(email)) {
    throw new ValidationError(ERROR_MESSAGES.INVALID_EMAIL);
  }

  const existingUser = await User.findOne({ email: email.toLowerCase() });

  if (existingUser) {
    res.json({
      available: false,
      message: ERROR_MESSAGES.USER_EXISTS,
    });
  } else {
    res.json({
      available: true,
      message: SUCCESS_MESSAGES.EMAIL_AVAILABLE,
    });
  }
};

export const checkUsernameAvailability = async (req: Request, res: Response): Promise<void> => {
  const { username } = req.body;

  if (!username) {
    throw new ValidationError("Username is required");
  }

  const usernameValidation = validateUsername(username);
  if (!usernameValidation.isValid) {
    throw new ValidationError(ERROR_MESSAGES.INVALID_USERNAME, usernameValidation.errors);
  }

  const existingUser = await User.findOne({ username });

  if (existingUser) {
    res.json({
      available: false,
      message: ERROR_MESSAGES.USERNAME_TAKEN,
    });
  } else {
    res.json({
      available: true,
      message: SUCCESS_MESSAGES.USERNAME_AVAILABLE,
    });
  }
};
