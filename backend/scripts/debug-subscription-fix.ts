
import mongoose from "mongoose";
import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";

// Load environment variables
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.join(__dirname, "../.env") });

async function debugSubscription() {
    try {
        console.log("Connecting to MongoDB...");
        if (!process.env.MONGO_URI) {
            throw new Error("MONGO_URI is not defined");
        }
        await mongoose.connect(process.env.MONGO_URI);
        console.log("Connected.");

        // Import models
        // Point to .ts files directly for ts-node execution
        const User = (await import("../models/User.ts")).default;
        const PaymentRequest = (await import("../models/PaymentRequest.ts")).default;

        // 1. Create a dummy user
        const testEmail = `debug-${Date.now()}@example.com`;
        console.log(`Creating dummy user: ${testEmail}`);
        const user = await User.create({
            username: `debuguser-${Date.now()}`,
            email: testEmail,
            password: "password123",
            avatar: "https://example.com/avatar.png",
            provider: "local",
            subscriptionPlan: "free",
            subscriptionStatus: "active"
        });

        console.log("User created:", {
            id: user._id,
            plan: user.subscriptionPlan,
            status: user.subscriptionStatus
        });

        // 2. Create a PaymentRequest
        const planKey = "pro_monthly";
        const amount = 99;

        console.log(`Creating PaymentRequest for ${planKey}...`);
        const paymentRequest = new PaymentRequest({
            userId: user._id,
            planKey,
            planName: "Pro",
            billingPeriod: "monthly",
            amount,
            utr: "TEST_UTR_123",
            status: "pending"
        });
        await paymentRequest.save();
        console.log("PaymentRequest created:", paymentRequest._id);

        // 3. Simulate Approval Logic (copied from paymentRequestRoutes.ts)
        console.log("Simulating approval...");

        // Determine plan type from planKey
        const planType = paymentRequest.planKey.startsWith("premium") ? "premium" : "pro";
        console.log("Determined PlanType:", planType);

        // Calculate expiry date based on billing period
        const expiryDate = new Date();
        switch (paymentRequest.billingPeriod) {
            case "monthly":
                expiryDate.setMonth(expiryDate.getMonth() + 1);
                break;
            case "quarterly":
                expiryDate.setMonth(expiryDate.getMonth() + 3);
                break;
            case "halfYearly":
                expiryDate.setMonth(expiryDate.getMonth() + 6);
                break;
        }
        console.log("Calculated Expiry:", expiryDate);

        // Update user
        user.subscriptionPlan = planType as "free" | "pro" | "premium";
        user.subscriptionStatus = "active";
        user.subscriptionExpiry = expiryDate;

        console.log("Saving user update...");
        // Force saving if modified path logic is weird, but mongoose usually handles it
        // We can check user.isModified()
        console.log("Is plan modified?", user.isModified('subscriptionPlan'));
        console.log("Is status modified?", user.isModified('subscriptionStatus'));
        console.log("Is expiry modified?", user.isModified('subscriptionExpiry'));

        await user.save();
        console.log("User save called.");

        // 4. Verify in DB
        const updatedUser = await User.findById(user._id);
        if (!updatedUser) throw new Error("User not found after update");

        console.log("Updated User from DB:", {
            id: updatedUser._id,
            plan: updatedUser.subscriptionPlan,
            status: updatedUser.subscriptionStatus,
            expiry: updatedUser.subscriptionExpiry
        });

        if (updatedUser.subscriptionPlan === "pro" && updatedUser.subscriptionExpiry) {
            console.log("SUCCESS: User subscription updated correctly.");
        } else {
            console.error("FAILURE: User subscription NOT updated correctly.");
        }

        // Cleanup
        await User.findByIdAndDelete(user._id);
        await PaymentRequest.findByIdAndDelete(paymentRequest._id);

    } catch (error) {
        console.error("Error:", error);
    } finally {
        await mongoose.disconnect();
    }
}

debugSubscription();
