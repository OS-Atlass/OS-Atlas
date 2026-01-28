import mongoose from "mongoose";
import Notification from "../models/Notification.js";
import User from "../models/User.js";
import Organization from "../models/Organization.js";
import Activity from "../models/Activity.js";

export interface CreateNotificationData {
  userId: string | mongoose.Types.ObjectId;
  type:
    | "pr_merged"
    | "pr_closed"
    | "issue_assigned"
    | "message"
    | "program_update"
    | "organization_update";
  title: string;
  message: string;
  data?: {
    organizationId?: string | mongoose.Types.ObjectId;
    organizationName?: string;
    repositoryUrl?: string;
    prNumber?: number;
    issueNumber?: number;
    prUrl?: string;
    issueUrl?: string;
    messageId?: string;
    senderId?: string | mongoose.Types.ObjectId;
    senderName?: string;
    programName?: string;
    phaseName?: string;
    year?: number;
    timelineEventType?: "start" | "end";
  };
}

/**
 * Create a notification for a user
 */
export async function createNotification(notificationData: CreateNotificationData): Promise<void> {
  try {
    const { userId, type, title, message, data = {} } = notificationData;

    // Validate user exists
    const user = await User.findById(userId);
    if (!user) {
      console.error(`User not found for notification: ${userId}`);
      return;
    }

    // Create the notification
    const notification = new Notification({
      user: new mongoose.Types.ObjectId(userId.toString()),
      type,
      title,
      message,
      data: {
        ...data,
        organizationId: data.organizationId
          ? new mongoose.Types.ObjectId(data.organizationId.toString())
          : undefined,
        senderId: data.senderId ? new mongoose.Types.ObjectId(data.senderId.toString()) : undefined,
      },
    });

    await notification.save();

    // Log activity
    await Activity.create({
      user: new mongoose.Types.ObjectId(userId.toString()),
      action:
        type === "pr_merged"
          ? "pr_merged"
          : type === "pr_closed"
            ? "pr_closed"
            : type === "issue_assigned"
              ? "issue_opened"
              : "notification_created",
      details: `Notification: ${title}`,
    });

    console.log(`✅ Notification created for user ${userId}: ${title}`);
  } catch (error) {
    console.error("Error creating notification:", error);
  }
}

/**
 * Create PR merged notification
 */
export async function createPRMergedNotification(
  userId: string | mongoose.Types.ObjectId,
  organizationName: string,
  prNumber: number,
  prUrl: string,
  repositoryUrl?: string,
  organizationId?: string | mongoose.Types.ObjectId
): Promise<void> {
  await createNotification({
    userId,
    type: "pr_merged",
    title: `PR #${prNumber} merged in ${organizationName}`,
    message: `Your pull request #${prNumber} has been successfully merged into ${organizationName}. Great work!`,
    data: {
      organizationId,
      organizationName,
      repositoryUrl,
      prNumber,
      prUrl,
    },
  });
}

/**
 * Create PR closed notification
 */
export async function createPRClosedNotification(
  userId: string | mongoose.Types.ObjectId,
  organizationName: string,
  prNumber: number,
  prUrl: string,
  repositoryUrl?: string,
  organizationId?: string | mongoose.Types.ObjectId
): Promise<void> {
  await createNotification({
    userId,
    type: "pr_closed",
    title: `PR #${prNumber} closed in ${organizationName}`,
    message: `Your pull request #${prNumber} in ${organizationName} has been closed. Don't give up - keep contributing!`,
    data: {
      organizationId,
      organizationName,
      repositoryUrl,
      prNumber,
      prUrl,
    },
  });
}

/**
 * Create issue assigned notification
 */
export async function createIssueAssignedNotification(
  userId: string | mongoose.Types.ObjectId,
  organizationName: string,
  issueNumber: number,
  issueUrl: string,
  repositoryUrl?: string,
  organizationId?: string | mongoose.Types.ObjectId
): Promise<void> {
  await createNotification({
    userId,
    type: "issue_assigned",
    title: `Issue #${issueNumber} assigned in ${organizationName}`,
    message: `You've been assigned to issue #${issueNumber} in ${organizationName}. Time to make an impact!`,
    data: {
      organizationId,
      organizationName,
      repositoryUrl,
      issueNumber,
      issueUrl,
    },
  });
}

/**
 * Create message notification
 */
export async function createMessageNotification(
  userId: string | mongoose.Types.ObjectId,
  senderName: string,
  messagePreview: string,
  senderId?: string | mongoose.Types.ObjectId,
  messageId?: string
): Promise<void> {
  await createNotification({
    userId,
    type: "message",
    title: `New message from ${senderName}`,
    message:
      messagePreview.length > 100 ? `${messagePreview.substring(0, 100)}...` : messagePreview,
    data: {
      senderId,
      senderName,
      messageId,
    },
  });
}

/**
 * Create program update notification
 */
export async function createProgramUpdateNotification(
  userId: string | mongoose.Types.ObjectId,
  programName: string,
  updateMessage: string,
  organizationId?: string | mongoose.Types.ObjectId
): Promise<void> {
  await createNotification({
    userId,
    type: "program_update",
    title: `${programName} program update`,
    message: updateMessage,
    data: {
      organizationId,
      organizationName: programName,
    },
  });
}

/**
 * Create organization update notification
 */
export async function createOrganizationUpdateNotification(
  userId: string | mongoose.Types.ObjectId,
  organizationName: string,
  updateMessage: string,
  organizationId?: string | mongoose.Types.ObjectId
): Promise<void> {
  await createNotification({
    userId,
    type: "organization_update",
    title: `${organizationName} update`,
    message: updateMessage,
    data: {
      organizationId,
      organizationName,
    },
  });
}

/**
 * Bulk create notifications for multiple users
 */
export async function createBulkNotifications(
  userIds: (string | mongoose.Types.ObjectId)[],
  notificationData: Omit<CreateNotificationData, "userId">
): Promise<void> {
  try {
    const notifications = userIds.map((userId) => ({
      user: new mongoose.Types.ObjectId(userId.toString()),
      type: notificationData.type,
      title: notificationData.title,
      message: notificationData.message,
      data: {
        ...notificationData.data,
        organizationId: notificationData.data?.organizationId
          ? new mongoose.Types.ObjectId(notificationData.data.organizationId.toString())
          : undefined,
        senderId: notificationData.data?.senderId
          ? new mongoose.Types.ObjectId(notificationData.data.senderId.toString())
          : undefined,
      },
    }));

    await Notification.insertMany(notifications);
    console.log(
      `✅ Bulk notifications created for ${userIds.length} users: ${notificationData.title}`
    );
  } catch (error) {
    console.error("Error creating bulk notifications:", error);
  }
}

/**
 * Clean up old read notifications (older than 30 days)
 */
export async function cleanupOldNotifications(): Promise<void> {
  try {
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const result = await Notification.deleteMany({
      isRead: true,
      createdAt: { $lt: thirtyDaysAgo },
    });

    console.log(`✅ Cleaned up ${result.deletedCount} old read notifications`);
  } catch (error) {
    console.error("Error cleaning up old notifications:", error);
  }
}
