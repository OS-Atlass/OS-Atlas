import nodemailer from "nodemailer";

// Email service configuration
// For production, use environment variables for SMTP credentials
// For development, uses Ethereal Email (test account) if SMTP not configured
let etherealAccount: nodemailer.TestAccount | null = null;

const createTransporter = async () => {
  const isProduction = process.env.NODE_ENV === "production";

  // Use environment variables if available
  if (process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS) {
    // Trim and remove any extra whitespace from password
    const smtpPass = String(process.env.SMTP_PASS).trim();

    // For Gmail App Passwords, remove spaces (they're often formatted with spaces for readability)
    const cleanedPass =
      process.env.SMTP_HOST === "smtp.gmail.com" ? smtpPass.replace(/\s+/g, "") : smtpPass;

    const transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: parseInt(process.env.SMTP_PORT || "587"),
      secure: process.env.SMTP_SECURE === "true",
      auth: {
        user: process.env.SMTP_USER.trim(),
        pass: cleanedPass,
      },
      // Add connection timeout and other options
      connectionTimeout: 10000, // 10 seconds
      greetingTimeout: 10000,
      socketTimeout: 10000,
      // For Gmail, use TLS
      requireTLS: process.env.SMTP_HOST === "smtp.gmail.com",
    });

    // Log SMTP configuration (without sensitive data)
    console.log("📧 SMTP configured:");
    console.log("   Host:", process.env.SMTP_HOST);
    console.log("   Port:", process.env.SMTP_PORT || "587");
    console.log("   User:", process.env.SMTP_USER);
    if (process.env.SMTP_HOST === "smtp.gmail.com") {
      console.log("   ✅ Using Gmail SMTP");
      console.log("   ⚠️  Make sure you're using an App Password, not your regular Gmail password");
      console.log("   📖 Get App Password: https://myaccount.google.com/apppasswords");
      // Log password length (not the actual password) to help debug
      console.log("   🔑 App Password length:", cleanedPass.length, "characters (should be 16)");
      if (smtpPass !== cleanedPass) {
        console.log(
          "   ⚠️  Removed spaces from App Password (Gmail App Passwords should not have spaces)"
        );
      }
    }

    // Verify SMTP connection
    try {
      await transporter.verify();
      console.log("   ✅ SMTP connection verified successfully");
    } catch (error) {
      console.error("   ❌ SMTP connection verification failed:");
      if (error instanceof Error) {
        console.error("      Error:", error.message);
        if (error.message.includes("Invalid login")) {
          console.error("      💡 Check your SMTP_USER and SMTP_PASS credentials");
          if (process.env.SMTP_HOST === "smtp.gmail.com") {
            console.error("      💡 For Gmail, use an App Password, not your regular password");
          }
        } else if (error.message.includes("ECONNREFUSED") || error.message.includes("ETIMEDOUT")) {
          console.error("      💡 Check your SMTP_HOST and SMTP_PORT settings");
          console.error(
            "      💡 Ensure your firewall allows outbound connections on port",
            process.env.SMTP_PORT || "587"
          );
        }
      }
      // Don't throw here - let sendEmail handle it
    }

    return transporter;
  }

  // In production, fail fast if SMTP credentials are missing
  if (isProduction) {
    console.error("❌ CRITICAL: SMTP credentials are required in production!");
    console.error("   Please set SMTP_HOST, SMTP_USER, and SMTP_PASS in your .env file");
    throw new Error(
      "SMTP configuration is required in production. Set SMTP_HOST, SMTP_USER, and SMTP_PASS environment variables."
    );
  }

  // For development only, use Ethereal Email (creates a test account)
  if (!isProduction) {
    if (!etherealAccount) {
      try {
        console.log("📧 Creating Ethereal Email test account for development...");
        etherealAccount = await nodemailer.createTestAccount();
        console.log("✅ Ethereal Email account created!");
        console.log("📧 Test Email Account:");
        console.log("   User: ", etherealAccount.user);
        console.log("   Pass: ", etherealAccount.pass);
        console.log("   SMTP: smtp.ethereal.email:587");
        console.log("   Web: https://ethereal.email");
      } catch (error) {
        console.error("❌ Failed to create Ethereal Email account:", error);
        return null;
      }
    }

    if (etherealAccount) {
      return nodemailer.createTransport({
        host: "smtp.ethereal.email",
        port: 587,
        secure: false,
        auth: {
          user: etherealAccount.user,
          pass: etherealAccount.pass,
        },
      });
    }
  }

  return null;
};

export interface EmailOptions {
  to: string;
  subject: string;
  html: string;
  text?: string;
}

export const sendEmail = async (options: EmailOptions): Promise<boolean> => {
  const transporter = await createTransporter();
  if (!transporter) {
    console.error("❌ Email service not configured. Email not sent:", options.subject);
    console.error("   To: ", options.to);
    return false;
  }

  try {
    const info = await transporter.sendMail({
      from: process.env.SMTP_FROM || etherealAccount?.user || "noreply@opensourcetracker.com",
      to: options.to,
      subject: options.subject,
      html: options.html,
      text: options.text || options.html.replace(/<[^>]*>/g, ""), // Strip HTML for text version
    });

    // If using Ethereal Email, log the preview URL for development (non-production only)
    if (etherealAccount && process.env.NODE_ENV !== "production") {
      try {
        // getTestMessageUrl is available when using test accounts
        const getTestMessageUrl = (nodemailer as any).getTestMessageUrl;
        if (getTestMessageUrl) {
          const previewUrl = getTestMessageUrl(info);
          if (previewUrl) {
            console.log("📧 Email sent! Preview URL:", previewUrl);
            console.log("   To: ", options.to);
            console.log("   Subject: ", options.subject);
            console.log("   ⚠️  This is a test email. Open the preview URL to view it.");
          }
        }
      } catch (err) {
        // Fallback if getTestMessageUrl is not available
        console.log("✅ Email sent successfully (Ethereal Email)!");
        console.log("   To: ", options.to);
        console.log("   Subject: ", options.subject);
        console.log("   Check https://ethereal.email for test emails");
      }
    } else if (!etherealAccount) {
      console.log("✅ Email sent successfully!");
      console.log("   To: ", options.to);
      console.log("   Subject: ", options.subject);
      if (info.messageId) {
        console.log("   Message ID: ", info.messageId);
      }
      if (process.env.SMTP_HOST === "smtp.gmail.com") {
        console.log("   💡 If you don't see the email, check your spam folder");
        console.log("   💡 Gmail may take a few moments to deliver the email");
      }
    }

    return true;
  } catch (error) {
    console.error("❌ Error sending email:");
    console.error("   To: ", options.to);
    console.error("   Subject: ", options.subject);
    if (error instanceof Error) {
      console.error("   Error message: ", error.message);
      console.error("   Error code: ", (error as any).code);

      // Provide helpful error messages
      if (
        error.message.includes("Invalid login") ||
        error.message.includes("authentication failed")
      ) {
        console.error("   💡 Authentication failed. Check your SMTP credentials:");
        console.error("      - Verify SMTP_USER and SMTP_PASS are correct");
        if (process.env.SMTP_HOST === "smtp.gmail.com") {
          console.error(
            "      - For Gmail, you MUST use an App Password, not your regular password"
          );
          console.error("      - Get App Password: https://myaccount.google.com/apppasswords");
          console.error("      - Make sure 2-Step Verification is enabled on your Google account");
        }
      } else if (error.message.includes("ECONNREFUSED") || error.message.includes("ETIMEDOUT")) {
        console.error("   💡 Connection failed. Check your SMTP settings:");
        console.error("      - Verify SMTP_HOST is correct:", process.env.SMTP_HOST);
        console.error("      - Verify SMTP_PORT is correct:", process.env.SMTP_PORT || "587");
        console.error("      - Check your internet connection");
        console.error("      - Check firewall settings");
      } else if (error.message.includes("self signed certificate")) {
        console.error("   💡 SSL/TLS certificate issue. Try setting SMTP_SECURE=false");
      } else {
        console.error("   💡 Full error details:", error);
      }
    } else {
      console.error("   💡 Unknown error:", error);
    }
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

  passwordResetOTP: (otp: string) => ({
    subject: "Password Reset OTP",
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
        <h2 style="color: #333; text-align: center;">Password Reset Request</h2>
        <p style="color: #666; font-size: 16px;">You requested to reset your password. Use the following OTP to verify your identity:</p>
        <div style="background-color: #f5f5f5; border-radius: 8px; padding: 20px; text-align: center; margin: 30px 0;">
          <p style="font-size: 32px; font-weight: bold; letter-spacing: 8px; color: #4F46E5; margin: 0;">${otp}</p>
        </div>
        <p style="color: #666; font-size: 14px;">This OTP will expire in 10 minutes.</p>
        <p style="color: #999; font-size: 12px; margin-top: 30px;">If you didn't request this password reset, please ignore this email.</p>
      </div>
    `,
  }),

  emailVerificationOTP: (otp: string) => ({
    subject: "Verify Your Email - OS Atlas",
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
        <h2 style="color: #333; text-align: center;">Verify Your Email</h2>
        <p style="color: #666; font-size: 16px;">Welcome to OS Atlas! Please use the following OTP to verify your email address:</p>
        <div style="background-color: #f5f5f5; border-radius: 8px; padding: 20px; text-align: center; margin: 30px 0;">
          <p style="font-size: 32px; font-weight: bold; letter-spacing: 8px; color: #4F46E5; margin: 0;">${otp}</p>
        </div>
        <p style="color: #666; font-size: 14px;">This OTP will expire in 10 minutes.</p>
        <p style="color: #999; font-size: 12px; margin-top: 30px;">If you didn't create an account on OS Atlas, please ignore this email.</p>
      </div>
    `,
  }),
};
