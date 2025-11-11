import speakeasy from "speakeasy";
import QRCode from "qrcode";
import crypto from "crypto";

export const generateTwoFactorSecret = (email: string): { secret: string; otpauthUrl: string } => {
  const secret = speakeasy.generateSecret({
    name: `Open Source Tracker (${email})`,
    length: 32,
  });

  return {
    secret: secret.base32,
    otpauthUrl: secret.otpauth_url!,
  };
};

export const generateQRCode = async (otpauthUrl: string): Promise<string> => {
  try {
    return await QRCode.toDataURL(otpauthUrl);
  } catch (error) {
    throw new Error("Failed to generate QR code");
  }
};

export const verifyTwoFactorToken = (token: string, secret: string): boolean => {
  return speakeasy.totp.verify({
    secret,
    encoding: "base32",
    token,
    window: 2, // Allow 2 time steps before and after
  });
};

export const generateBackupCodes = (count: number = 8): string[] => {
  const codes: string[] = [];
  for (let i = 0; i < count; i++) {
    const code = crypto.randomBytes(4).toString("hex").toUpperCase();
    codes.push(`${code.slice(0, 4)}-${code.slice(4, 8)}`);
  }
  return codes;
};

export const hashBackupCode = (code: string): string => {
  return crypto.createHash("sha256").update(code).digest("hex");
};

export const verifyBackupCode = (code: string, hashedCodes: string[]): boolean => {
  const hashedInput = hashBackupCode(code);
  return hashedCodes.includes(hashedInput);
};
