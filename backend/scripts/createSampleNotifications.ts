import dotenv from "dotenv";
import mongoose from "mongoose";
import User from "../models/User.js";
import Organization from "../models/Organization.js";
import {
  createPRMergedNotification,
  createPRClosedNotification,
  createIssueAssignedNotification,
  createMessageNotification,
  createProgramUpdateNotification,
  createOrganizationUpdateNotification,
} from "../utils/notificationService.js";

// Load environment variables
dotenv.config();

async function createSampleNotifications() {
  try {
    // Connect to MongoDB
    const mongoUri = process.env.MONGO_URI;
    if (!mongoUri) {
      throw new Error("MONGO_URI environment variable is not set");
    }

    await mongoose.connect(mongoUri);
    console.log("✅ Connected to MongoDB");

    // Get a sample user (first user in the database)
    const user = await User.findOne();
    if (!user) {
      console.log("❌ No users found in database. Please create a user first.");
      return;
    }

    console.log(`📧 Creating sample notifications for user: ${user.username}`);

    // Get a sample organization
    const organization = await Organization.findOne();
    const orgName = organization?.name || "Sample Organization";
    const orgId = organization?._id;

    // Create sample PR merged notification
    await createPRMergedNotification(
      user._id,
      orgName,
      123,
      "https://github.com/sample-org/repo/pull/123",
      "https://github.com/sample-org/repo",
      orgId
    );

    // Create sample PR closed notification
    await createPRClosedNotification(
      user._id,
      orgName,
      124,
      "https://github.com/sample-org/repo/pull/124",
      "https://github.com/sample-org/repo",
      orgId
    );

    // Create sample issue assigned notification
    await createIssueAssignedNotification(
      user._id,
      orgName,
      456,
      "https://github.com/sample-org/repo/issues/456",
      "https://github.com/sample-org/repo",
      orgId
    );

    // Create sample message notification
    await createMessageNotification(
      user._id,
      "John Doe",
      "Hey! I saw your contribution to the project. Great work on the new feature implementation. Would love to collaborate on future PRs!",
      undefined,
      "msg_123"
    );

    // Create sample program update notification
    await createProgramUpdateNotification(
      user._id,
      "Google Summer of Code 2024",
      "The GSoC 2024 results are now available! Check your dashboard to see if your proposal was accepted.",
      orgId
    );

    // Create sample organization update notification
    await createOrganizationUpdateNotification(
      user._id,
      orgName,
      "We've updated our contribution guidelines and added new beginner-friendly issues. Check them out!",
      orgId
    );

    console.log("✅ Sample notifications created successfully!");
    console.log("🔔 You should now see notifications in the dashboard");
  } catch (error) {
    console.error("❌ Error creating sample notifications:", error);
  } finally {
    await mongoose.disconnect();
    console.log("📝 Disconnected from MongoDB");
  }
}

// Run the script
createSampleNotifications();
