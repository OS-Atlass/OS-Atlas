import mongoose, { Document, Schema } from "mongoose";

export interface IWishlistItem {
  organization_id: mongoose.Types.ObjectId;
  added_at: Date;
  notes?: string; // User's personal notes about this organization
}

export interface IWishlist extends Document {
  user_id: mongoose.Types.ObjectId;
  items: IWishlistItem[];
  createdAt: Date;
  updatedAt: Date;
}

const WishlistItemSchema = new Schema<IWishlistItem>({
  organization_id: {
    type: Schema.Types.ObjectId,
    ref: "Organization",
    required: true,
  },
  added_at: { type: Date, default: Date.now },
  notes: String,
});

const WishlistSchema = new Schema<IWishlist>(
  {
    user_id: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true, // One wishlist per user
    },
    items: [WishlistItemSchema],
  },
  {
    timestamps: true,
  }
);

// Create indexes (user_id index is automatically created by unique: true)
WishlistSchema.index({ "items.organization_id": 1 });

export default mongoose.model<IWishlist>("Wishlist", WishlistSchema);
