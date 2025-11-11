import mongoose, { Document, Schema } from "mongoose";
import bcrypt from "bcrypt";

export interface IPasswordHistory extends Document {
  userId: string;
  passwordHash: string;
  changedAt: Date;
  comparePassword(password: string): Promise<boolean>;
}

const passwordHistorySchema = new Schema<IPasswordHistory>({
  userId: { type: String, required: true, index: true },
  passwordHash: { type: String, required: true },
  changedAt: { type: Date, default: Date.now },
});

// Index to limit historical passwords per user
passwordHistorySchema.index({ userId: 1, changedAt: -1 });

passwordHistorySchema.methods.comparePassword = async function (
  password: string
): Promise<boolean> {
  return bcrypt.compare(password, this.passwordHash);
};

export default mongoose.model<IPasswordHistory>("PasswordHistory", passwordHistorySchema);
