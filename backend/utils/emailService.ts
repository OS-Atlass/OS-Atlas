import nodemailer from "nodemailer";

// Email service configuration
// For production, use environment variables for SMTP credentials
const createTransporter = () => {
  // Use environment variables if available, otherwise use a test account
  if (process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS) {
    return nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: parseInt(process.env.SMTP_PORT || "587"),
      secure: process.env.SMTP_SECURE === "true",
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    });
  }

  // For development, use a test account (ethereal.email or similar)
  // In production, you should configure real SMTP credentials
  console.warn(
    "⚠️  Email service not configured. Set SMTP_HOST, SMTP_USER, and SMTP_PASS in .env"
  );
  return null;
};

export interface EmailOptions {
  to: string;
  subject: string;
  html: string;
  text?: string;
}

export const sendEmail = async (options: EmailOptions): Promise<boolean> => {
  const transporter = createTransporter();
  if (!transporter) {
    console.warn("Email service not configured. Email not sent:", options.subject);
    return false;
  }

  try {
    await transporter.sendMail({
      from: process.env.SMTP_FROM || "noreply@opensourcetracker.com",
      to: options.to,
      subject: options.subject,
      html: options.html,
      text: options.text || options.html.replace(/<[^>]*>/g, ""), // Strip HTML for text version
    });
    return true;
  } catch (error) {
    console.error("Error sending email:", error);
    return false;
  }
};

// Email templates
export const emailTemplates = {
  programAnnouncement: (program: string, year: number) => ({
    subject: `${program} ${year} Organizations Announced!`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #333;">${program} ${year} Organizations Announced!</h2>
        <p>Great news! The organizations for ${program} ${year} have been announced.</p>
        <p>Check out the new organizations and start exploring projects:</p>
        <a href="${process.env.FRONTEND_URL || "http://localhost:3000"}/organizations?program=${program}&year=${year}" 
           style="display: inline-block; padding: 12px 24px; background-color: #4F46E5; color: white; text-decoration: none; border-radius: 6px; margin-top: 16px;">
          View Organizations
        </a>
        <p style="margin-top: 24px; color: #666; font-size: 14px;">
          You're receiving this because you subscribed to ${program} announcements.
          <a href="${process.env.FRONTEND_URL || "http://localhost:3000"}/settings/alerts">Manage your alerts</a>
        </p>
      </div>
    `,
  }),

  newMentorship: (technology: string) => ({
    subject: `New ${technology} Mentorships Available`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #333;">New ${technology} Mentorships Available</h2>
        <p>We found new mentorship opportunities tagged with "${technology}".</p>
        <a href="${process.env.FRONTEND_URL || "http://localhost:3000"}/organizations?technology=${encodeURIComponent(technology)}" 
           style="display: inline-block; padding: 12px 24px; background-color: #4F46E5; color: white; text-decoration: none; border-radius: 6px; margin-top: 16px;">
          View Mentorships
        </a>
        <p style="margin-top: 24px; color: #666; font-size: 14px;">
          You're receiving this because you subscribed to ${technology} mentorship alerts.
          <a href="${process.env.FRONTEND_URL || "http://localhost:3000"}/settings/alerts">Manage your alerts</a>
        </p>
      </div>
    `,
  }),

  applicationReminder: (program: string, daysLeft: number) => ({
    subject: `${program} Applications Close in ${daysLeft} Day${daysLeft !== 1 ? "s" : ""}!`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #333;">⏰ ${program} Applications Closing Soon!</h2>
        <p><strong>Applications close in ${daysLeft} day${daysLeft !== 1 ? "s" : ""}!</strong></p>
        <p>Don't miss your chance to apply. Make sure your proposal is ready and submitted on time.</p>
        <a href="${process.env.FRONTEND_URL || "http://localhost:3000"}/organizations?program=${program}" 
           style="display: inline-block; padding: 12px 24px; background-color: #4F46E5; color: white; text-decoration: none; border-radius: 6px; margin-top: 16px;">
          View Organizations
        </a>
        <p style="margin-top: 24px; color: #666; font-size: 14px;">
          You're receiving this because you subscribed to ${program} application reminders.
          <a href="${process.env.FRONTEND_URL || "http://localhost:3000"}/settings/alerts">Manage your alerts</a>
        </p>
      </div>
    `,
  }),
};

