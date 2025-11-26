import mongoose, { Document, Schema } from "mongoose";

export interface IMentorService {
  _id?: mongoose.Types.ObjectId;
  name: string;
  price: number; // Price in paise
  description?: string;
  duration?: number; // Duration in minutes
  isActive: boolean;
}

export interface IMentor extends Document {
  userId: mongoose.Types.ObjectId;
  listingPaidTill?: Date;
  services: IMentorService[];
  bio?: string;
  expertise?: string[];
  rating?: number;
  totalEarnings: number; // Total earnings in paise
  pendingPayouts: number; // Pending payout amount in paise
  createdAt: Date;
  updatedAt: Date;
}

const mentorServiceSchema = new Schema<IMentorService>(
  {
    name: {
      type: String,
      required: true,
    },
    price: {
      type: Number,
      required: true,
    },
    description: {
      type: String,
    },
    duration: {
      type: Number, // in minutes
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  { _id: false }
);

const mentorSchema = new Schema<IMentor>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
      index: true,
    },
    listingPaidTill: {
      type: Date,
      index: true,
    },
    services: {
      type: [mentorServiceSchema],
      default: [],
    },
    bio: {
      type: String,
    },
    expertise: {
      type: [String],
      default: [],
    },
    rating: {
      type: Number,
      min: 0,
      max: 5,
    },
    totalEarnings: {
      type: Number,
      default: 0,
    },
    pendingPayouts: {
      type: Number,
      default: 0,
    },
  },
  {
    timestamps: true,
  }
);

export default mongoose.model<IMentor>("Mentor", mentorSchema);

