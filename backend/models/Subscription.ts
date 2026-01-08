import mongoose, { Document, Schema } from "mongoose";

export interface ISubscription extends Document {
    userId: mongoose.Types.ObjectId;
    razorpaySubscriptionId: string;
    razorpayPlanId: string;
    planKey: string;
    status: string;
    cancellationScheduled: boolean;
    currentPeriodEnd: Date | null;
    createdAt: Date;
    updatedAt: Date;
}

const subscriptionSchema = new Schema<ISubscription>(
    {
        userId: {
            type: Schema.Types.ObjectId,
            ref: "User",
            required: true,
        },
        razorpaySubscriptionId: {
            type: String,
            required: true,
            unique: true,
        },
        razorpayPlanId: {
            type: String,
            required: true,
        },
        planKey: {
            type: String,
            required: true,
        },
        status: {
            type: String,
            required: true,
        },
        cancellationScheduled: {
            type: Boolean,
            default: false,
        },
        currentPeriodEnd: {
            type: Date,
            default: null,
        },
    },
    {
        timestamps: true,
    }
);

export default mongoose.model<ISubscription>("Subscription", subscriptionSchema);
