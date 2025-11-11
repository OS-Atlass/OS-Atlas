import { Request, Response } from "express";
import crypto from "crypto";
import jwt from "jsonwebtoken";
import User from "../models/User.js";
import { generateTokenPair, verifyRefreshToken, verifyAccessToken } from "../utils/tokenUtils.js";
import { validatePassword, validateEmail, validateUsername } from "../utils/passwordValidator.js";
import { HTTP_STATUS, ERROR_MESSAGES, SUCCESS_MESSAGES, DEFAULT_AVATAR_URL } from "../constants/index.js";
import { env } from "../config/env.js";
import { ValidationError, UnauthorizedError, ConflictError, NotFoundError } from "../errors/AppError.js";

export const signup = async (req: Request, res: Response): Promise<void> => {
  const { email, password, username } = req.body;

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

  const user = await User.create({
    email: email.toLowerCase(),
    password,
    username,
    avatar: `${DEFAULT_AVATAR_URL}${encodeURIComponent(username)}`,
    provider: "local",
    isEmailVerified: false,
  });

  const { accessToken, refreshToken } = generateTokenPair((user._id as any).toString());

  user.refreshToken = refreshToken;
  await user.save();

  const userResponse = user.toObject();
  delete userResponse.password;
  delete userResponse.refreshToken;

  res.status(HTTP_STATUS.CREATED).json({
    message: SUCCESS_MESSAGES.USER_CREATED,
    user: userResponse,
    accessToken,
    refreshToken,
  });
};

export const login = async (req: Request, res: Response): Promise<void> => {
  const { email, password } = req.body;

  if (!email || !password) {
    throw new ValidationError(ERROR_MESSAGES.EMAIL_PASSWORD_REQUIRED);
  }

  const user = await User.findOne({ email: email.toLowerCase() }).select("+password");

  if (!user) {
    throw new UnauthorizedError(ERROR_MESSAGES.INVALID_CREDENTIALS);
  }

  if (user.provider !== "local") {
    throw new UnauthorizedError(
      `This account was registered using ${user.provider}. Please use ${user.provider} to log in.`
    );
  }

  const isPasswordValid = await user.comparePassword(password);
  if (!isPasswordValid) {
    throw new UnauthorizedError(ERROR_MESSAGES.INVALID_CREDENTIALS);
  }

  const { accessToken, refreshToken } = generateTokenPair((user._id as any).toString());

  user.refreshToken = refreshToken;
  await user.save();

  const userResponse = user.toObject();
  delete userResponse.password;
  delete userResponse.refreshToken;

  res.json({
    message: SUCCESS_MESSAGES.LOGIN_SUCCESS,
    user: userResponse,
    accessToken,
    refreshToken,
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
  user.passwordResetExpires = new Date(Date.now() + 3600000);
  await user.save();

  const resetUrl = `${env.FRONTEND_URL}/reset-password?token=${resetToken}`;

  console.log("Password reset URL:", resetUrl);

  res.json({
    message: SUCCESS_MESSAGES.PASSWORD_RESET_SENT,
    resetUrl,
    resetToken,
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
  user.refreshToken = undefined;
  await user.save();

  const { accessToken, refreshToken } = generateTokenPair((user._id as any).toString());
  user.refreshToken = refreshToken;
  await user.save();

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

