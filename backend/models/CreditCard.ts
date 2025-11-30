import mongoose, { Document, Schema } from "mongoose";
import crypto from "crypto";

export interface ICreditCard extends Document {
  userId: mongoose.Types.ObjectId;
  cardholderName: string;
  cardNumber: string; // Encrypted
  expiryMonth: number;
  expiryYear: number;
  cardType: "visa" | "mastercard" | "amex" | "discover" | "other";
  last4Digits: string; // For display purposes
  isDefault: boolean;
  createdAt: Date;
  updatedAt: Date;
  encryptCardNumber(plainCardNumber: string): void;
  decryptCardNumber(): string | null;
}

const creditCardSchema = new Schema<ICreditCard>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    cardholderName: {
      type: String,
      required: true,
      trim: true,
    },
    cardNumber: {
      type: String,
      required: true,
      select: false, // Don't return in queries by default for security
    },
    expiryMonth: {
      type: Number,
      required: true,
      min: 1,
      max: 12,
    },
    expiryYear: {
      type: Number,
      required: true,
      min: new Date().getFullYear(),
    },
    cardType: {
      type: String,
      enum: ["visa", "mastercard", "amex", "discover", "other"],
      required: true,
    },
    last4Digits: {
      type: String,
      required: true,
      length: 4,
    },
    isDefault: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
  }
);

// Encryption/Decryption helpers for credit card numbers
const ENCRYPTION_ALGORITHM = "aes-256-gcm";
const IV_LENGTH = 12; // GCM standard IV length
const KEY_LENGTH = 32; // 256 bits

/**
 * Get encryption key from environment variable
 */
function getEncryptionKey(): Buffer {
  const key = process.env.CARD_ENCRYPTION_KEY;

  if (!key) {
    if (process.env.NODE_ENV === "production") {
      console.error("❌ CRITICAL: CARD_ENCRYPTION_KEY environment variable is not set!");
      throw new Error("CARD_ENCRYPTION_KEY is required in production");
    }

    console.warn("⚠️  WARNING: CARD_ENCRYPTION_KEY not set. Using default development key.");
    console.warn("   This is INSECURE and should only be used in development!");
    return crypto.scryptSync("default-card-key-change-in-production", "salt", KEY_LENGTH);
  }

  // Derive a 32-byte key from the provided key
  return crypto.scryptSync(key, "card-encryption-salt", KEY_LENGTH);
}

/**
 * Encrypt credit card number
 */
function encryptCardNumber(plaintext: string): string {
  if (!plaintext || plaintext.trim() === "") {
    return "";
  }

  try {
    const key = getEncryptionKey();
    const iv = crypto.randomBytes(IV_LENGTH);
    const cipher = crypto.createCipheriv(ENCRYPTION_ALGORITHM, key, iv);

    let encrypted = cipher.update(plaintext, "utf8", "hex");
    encrypted += cipher.final("hex");
    const authTag = cipher.getAuthTag();

    // Return format: iv:authTag:encrypted (all hex-encoded)
    return `${iv.toString("hex")}:${authTag.toString("hex")}:${encrypted}`;
  } catch (error) {
    console.error("Error encrypting card number:", error);
    throw new Error("Failed to encrypt card number");
  }
}

/**
 * Decrypt credit card number
 */
function decryptCardNumber(encrypted: string): string | null {
  if (!encrypted || encrypted.trim() === "") {
    return null;
  }

  try {
    const key = getEncryptionKey();
    const parts = encrypted.split(":");

    if (parts.length !== 3) {
      console.warn("Invalid encrypted card number format");
      return null;
    }

    const [ivHex, authTagHex, encryptedHex] = parts;
    const iv = Buffer.from(ivHex, "hex");
    const authTag = Buffer.from(authTagHex, "hex");

    const decipher = crypto.createDecipheriv(ENCRYPTION_ALGORITHM, key, iv);
    decipher.setAuthTag(authTag);

    let decrypted = decipher.update(encryptedHex, "hex", "utf8");
    decrypted += decipher.final("utf8");

    return decrypted;
  } catch (error) {
    console.error("Error decrypting card number:", error);
    return null;
  }
}

/**
 * Detect card type from card number
 */
function detectCardType(cardNumber: string): ICreditCard["cardType"] {
  const cleanNumber = cardNumber.replace(/\D/g, "");

  if (/^4/.test(cleanNumber)) return "visa";
  if (/^5[1-5]/.test(cleanNumber) || /^2[2-7]/.test(cleanNumber)) return "mastercard";
  if (/^3[47]/.test(cleanNumber)) return "amex";
  if (/^6(?:011|5)/.test(cleanNumber)) return "discover";

  return "other";
}

// Encrypt card number before saving
creditCardSchema.pre("save", async function (next) {
  if (!this.isModified("cardNumber")) return next();

  if (!this.cardNumber || this.cardNumber.trim() === "") {
    return next(new Error("Card number is required"));
  }

  // If already encrypted (format: iv:authTag:encrypted), skip encryption
  if (this.cardNumber.includes(":") && this.cardNumber.split(":").length === 3) {
    return next();
  }

  try {
    // Clean the card number (remove spaces, dashes)
    const cleanCardNumber = this.cardNumber.replace(/\D/g, "");

    // Validate card number length
    if (cleanCardNumber.length < 13 || cleanCardNumber.length > 19) {
      return next(new Error("Invalid card number length"));
    }

    // Set last 4 digits and card type
    this.last4Digits = cleanCardNumber.slice(-4);
    this.cardType = detectCardType(cleanCardNumber);

    // Encrypt the card number
    this.cardNumber = encryptCardNumber(cleanCardNumber);
  } catch (error) {
    console.error("Error processing card number in pre-save hook:", error);
    return next(error as Error);
  }

  next();
});

// Ensure only one default card per user
creditCardSchema.pre("save", async function (next) {
  if (this.isDefault && this.isModified("isDefault")) {
    // Remove default flag from other cards for this user
    await mongoose
      .model("CreditCard")
      .updateMany({ userId: this.userId, _id: { $ne: this._id } }, { isDefault: false });
  }
  next();
});

// Method to encrypt card number
creditCardSchema.methods.encryptCardNumber = function (plainCardNumber: string): void {
  this.cardNumber = encryptCardNumber(plainCardNumber);
};

// Method to decrypt card number
creditCardSchema.methods.decryptCardNumber = function (): string | null {
  if (!this.cardNumber || this.cardNumber.trim() === "") {
    return null;
  }

  try {
    return decryptCardNumber(this.cardNumber);
  } catch (error) {
    console.error(`Error decrypting card number for card ${this._id}:`, error);
    return null;
  }
};

export default mongoose.model<ICreditCard>("CreditCard", creditCardSchema);
