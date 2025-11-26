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

  subscriptionActivated: (planType: "pro" | "premium", amount: number, expiryDate: Date) => {
    const planName = planType === "pro" ? "Pro" : "Premium";
    const features =
      planType === "premium"
        ? ["Everything in Pro Plan", "Proposal Showcase", "Mentor Features", "Priority Support"]
        : [
            "Access to all organizations",
            "Timeline tracking",
            "Program comparison",
            "Statistics & Analytics",
            "Wishlist features",
          ];

    return {
      subject: `🎉 Welcome to ${planName} Plan - OS Atlas`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; background-color: #f9fafb;">
          <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 30px; border-radius: 10px 10px 0 0; text-align: center;">
            <h1 style="color: white; margin: 0; font-size: 28px;">🎉 Congratulations!</h1>
            <p style="color: rgba(255,255,255,0.9); margin: 10px 0 0 0; font-size: 16px;">Your ${planName} Subscription is Active</p>
          </div>
          <div style="background: white; padding: 30px; border-radius: 0 0 10px 10px;">
            <p style="color: #333; font-size: 16px; line-height: 1.6;">Hello,</p>
            <p style="color: #666; font-size: 16px; line-height: 1.6;">Thank you for subscribing to OS Atlas ${planName} Plan! We're excited to have you on board.</p>
            
            <div style="background-color: #f3f4f6; border-radius: 8px; padding: 20px; margin: 20px 0;">
              <h3 style="color: #333; margin-top: 0;">Subscription Details:</h3>
              <table style="width: 100%; border-collapse: collapse;">
                <tr>
                  <td style="padding: 8px 0; color: #666;">Plan:</td>
                  <td style="padding: 8px 0; color: #333; font-weight: bold; text-align: right;">${planName}</td>
                </tr>
                <tr>
                  <td style="padding: 8px 0; color: #666;">Amount Paid:</td>
                  <td style="padding: 8px 0; color: #333; font-weight: bold; text-align: right;">₹${amount.toFixed(2)}</td>
                </tr>
                <tr>
                  <td style="padding: 8px 0; color: #666;">Expires On:</td>
                  <td style="padding: 8px 0; color: #333; font-weight: bold; text-align: right;">${expiryDate.toLocaleDateString()}</td>
                </tr>
              </table>
            </div>

            <div style="margin: 30px 0;">
              <h3 style="color: #333; margin-bottom: 15px;">Your ${planName} Plan Features:</h3>
              <ul style="color: #666; font-size: 15px; line-height: 1.8; padding-left: 20px;">
                ${features.map((feature) => `<li style="margin-bottom: 8px;">${feature}</li>`).join("")}
              </ul>
            </div>

            <div style="text-align: center; margin: 30px 0;">
              <a href="${process.env.FRONTEND_URL || "http://localhost:3000"}/dashboard" 
                 style="display: inline-block; padding: 14px 28px; background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; text-decoration: none; border-radius: 6px; font-weight: bold;">
                Go to Dashboard
              </a>
            </div>

            <p style="color: #999; font-size: 12px; margin-top: 30px; border-top: 1px solid #e5e7eb; padding-top: 20px;">
              If you have any questions, feel free to reach out to our support team.
            </p>
          </div>
        </div>
      `,
    };
  },

  subscriptionUpgraded: (planType: "premium", amount: number, expiryDate: Date) => {
    return {
      subject: `🚀 Plan Upgraded to Premium - OS Atlas`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; background-color: #f9fafb;">
          <div style="background: linear-gradient(135deg, #f093fb 0%, #f5576c 100%); padding: 30px; border-radius: 10px 10px 0 0; text-align: center;">
            <h1 style="color: white; margin: 0; font-size: 28px;">🚀 Plan Upgraded!</h1>
            <p style="color: rgba(255,255,255,0.9); margin: 10px 0 0 0; font-size: 16px;">You're now on Premium Plan</p>
          </div>
          <div style="background: white; padding: 30px; border-radius: 0 0 10px 10px;">
            <p style="color: #333; font-size: 16px; line-height: 1.6;">Hello,</p>
            <p style="color: #666; font-size: 16px; line-height: 1.6;">Great news! Your subscription has been upgraded to Premium Plan. Enjoy all the premium features!</p>
            
            <div style="background-color: #f3f4f6; border-radius: 8px; padding: 20px; margin: 20px 0;">
              <h3 style="color: #333; margin-top: 0;">Upgrade Details:</h3>
              <table style="width: 100%; border-collapse: collapse;">
                <tr>
                  <td style="padding: 8px 0; color: #666;">New Plan:</td>
                  <td style="padding: 8px 0; color: #333; font-weight: bold; text-align: right;">Premium</td>
                </tr>
                <tr>
                  <td style="padding: 8px 0; color: #666;">Upgrade Amount:</td>
                  <td style="padding: 8px 0; color: #333; font-weight: bold; text-align: right;">₹${amount.toFixed(2)}</td>
                </tr>
                <tr>
                  <td style="padding: 8px 0; color: #666;">Subscription Expires:</td>
                  <td style="padding: 8px 0; color: #333; font-weight: bold; text-align: right;">${expiryDate.toLocaleDateString()}</td>
                </tr>
              </table>
            </div>

            <div style="margin: 30px 0;">
              <h3 style="color: #333; margin-bottom: 15px;">New Premium Features Unlocked:</h3>
              <ul style="color: #666; font-size: 15px; line-height: 1.8; padding-left: 20px;">
                <li style="margin-bottom: 8px;">Everything in Pro Plan</li>
                <li style="margin-bottom: 8px;">Proposal Showcase</li>
                <li style="margin-bottom: 8px;">Mentor Features</li>
                <li style="margin-bottom: 8px;">Priority Support</li>
              </ul>
            </div>

            <div style="text-align: center; margin: 30px 0;">
              <a href="${process.env.FRONTEND_URL || "http://localhost:3000"}/dashboard" 
                 style="display: inline-block; padding: 14px 28px; background: linear-gradient(135deg, #f093fb 0%, #f5576c 100%); color: white; text-decoration: none; border-radius: 6px; font-weight: bold;">
                Explore Premium Features
              </a>
            </div>

            <p style="color: #999; font-size: 12px; margin-top: 30px; border-top: 1px solid #e5e7eb; padding-top: 20px;">
              Thank you for upgrading! We're here to help you make the most of your Premium subscription.
            </p>
          </div>
        </div>
      `,
    };
  },

  subscriptionChangedByAdmin: (
    newPlan: "pro" | "premium" | "free",
    previousPlan: string | null
  ) => {
    const isPromotion =
      (previousPlan === null || previousPlan === "free" || previousPlan === "pro") &&
      (newPlan === "premium" || newPlan === "pro");
    const isDemotion =
      (previousPlan === "premium" || previousPlan === "pro") &&
      (newPlan === "free" || newPlan === "pro");

    const planName = newPlan === "free" ? "Free" : newPlan === "pro" ? "Pro" : "Premium";
    const previousPlanName =
      previousPlan === "pro"
        ? "Pro"
        : previousPlan
          ? previousPlan.charAt(0).toUpperCase() + previousPlan.slice(1)
          : "Free";

    return {
      subject: isPromotion
        ? `🎉 Your Subscription Has Been Upgraded - OS Atlas`
        : isDemotion
          ? `📋 Your Subscription Plan Has Been Changed - OS Atlas`
          : `📋 Your Subscription Plan Has Been Updated - OS Atlas`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; background-color: #f9fafb;">
          <div style="background: ${isPromotion ? "linear-gradient(135deg, #667eea 0%, #764ba2 100%)" : "linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)"}; padding: 30px; border-radius: 10px 10px 0 0; text-align: center;">
            <h1 style="color: white; margin: 0; font-size: 28px;">${isPromotion ? "🎉 Plan Upgraded!" : "📋 Plan Changed"}</h1>
            <p style="color: rgba(255,255,255,0.9); margin: 10px 0 0 0; font-size: 16px;">Your subscription has been updated</p>
          </div>
          <div style="background: white; padding: 30px; border-radius: 0 0 10px 10px;">
            <p style="color: #333; font-size: 16px; line-height: 1.6;">Hello,</p>
            <p style="color: #666; font-size: 16px; line-height: 1.6;">
              ${
                isPromotion
                  ? `Great news! Your subscription has been upgraded from ${previousPlanName} to ${planName} Plan by our admin team.`
                  : isDemotion
                    ? `Your subscription plan has been changed from ${previousPlanName} to ${planName} Plan by our admin team.`
                    : `Your subscription plan has been updated from ${previousPlanName} to ${planName} Plan by our admin team.`
              }
            </p>
            
            <div style="background-color: #f3f4f6; border-radius: 8px; padding: 20px; margin: 20px 0;">
              <h3 style="color: #333; margin-top: 0;">Plan Change Details:</h3>
              <table style="width: 100%; border-collapse: collapse;">
                <tr>
                  <td style="padding: 8px 0; color: #666;">Previous Plan:</td>
                  <td style="padding: 8px 0; color: #333; font-weight: bold; text-align: right;">${previousPlanName}</td>
                </tr>
                <tr>
                  <td style="padding: 8px 0; color: #666;">New Plan:</td>
                  <td style="padding: 8px 0; color: #333; font-weight: bold; text-align: right;">${planName}</td>
                </tr>
              </table>
            </div>

            ${
              newPlan !== "free"
                ? `
            <div style="margin: 30px 0;">
              <h3 style="color: #333; margin-bottom: 15px;">Your ${planName} Plan Features:</h3>
              <ul style="color: #666; font-size: 15px; line-height: 1.8; padding-left: 20px;">
                ${
                  newPlan === "premium"
                    ? `
                    <li style="margin-bottom: 8px;">Everything in Pro Plan</li>
                    <li style="margin-bottom: 8px;">Proposal Showcase</li>
                    <li style="margin-bottom: 8px;">Mentor Features</li>
                    <li style="margin-bottom: 8px;">Priority Support</li>
                  `
                    : `
                    <li style="margin-bottom: 8px;">Access to all organizations</li>
                    <li style="margin-bottom: 8px;">Timeline tracking</li>
                    <li style="margin-bottom: 8px;">Program comparison</li>
                    <li style="margin-bottom: 8px;">Statistics & Analytics</li>
                    <li style="margin-bottom: 8px;">Wishlist features</li>
                  `
                }
              </ul>
            </div>
            `
                : ""
            }

            <div style="text-align: center; margin: 30px 0;">
              <a href="${process.env.FRONTEND_URL || "http://localhost:3000"}/dashboard" 
                 style="display: inline-block; padding: 14px 28px; background: ${isPromotion ? "linear-gradient(135deg, #667eea 0%, #764ba2 100%)" : "linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)"}; color: white; text-decoration: none; border-radius: 6px; font-weight: bold;">
                Go to Dashboard
              </a>
            </div>

            <p style="color: #999; font-size: 12px; margin-top: 30px; border-top: 1px solid #e5e7eb; padding-top: 20px;">
              If you have any questions about this change, please contact our support team.
            </p>
          </div>
        </div>
      `,
    };
  },

  subscriptionCancelled: (previousPlan: string | null) => {
    const planName = previousPlan
      ? previousPlan.charAt(0).toUpperCase() + previousPlan.slice(1)
      : "Active";

    return {
      subject: `Subscription Cancelled - OS Atlas`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; background-color: #f9fafb;">
          <div style="background: linear-gradient(135deg, #fa709a 0%, #fee140 100%); padding: 30px; border-radius: 10px 10px 0 0; text-align: center;">
            <h1 style="color: white; margin: 0; font-size: 28px;">📋 Subscription Cancelled</h1>
            <p style="color: rgba(255,255,255,0.9); margin: 10px 0 0 0; font-size: 16px;">Your subscription has been cancelled</p>
          </div>
          <div style="background: white; padding: 30px; border-radius: 0 0 10px 10px;">
            <p style="color: #333; font-size: 16px; line-height: 1.6;">Hello,</p>
            <p style="color: #666; font-size: 16px; line-height: 1.6;">
              We're writing to inform you that your ${planName} Plan subscription has been cancelled by our admin team.
            </p>
            
            <div style="background-color: #fef2f2; border-left: 4px solid #ef4444; border-radius: 8px; padding: 20px; margin: 20px 0;">
              <h3 style="color: #dc2626; margin-top: 0;">What This Means:</h3>
              <ul style="color: #666; font-size: 15px; line-height: 1.8; padding-left: 20px; margin: 0;">
                <li style="margin-bottom: 8px;">Your subscription access has been removed</li>
                <li style="margin-bottom: 8px;">You'll continue to have access to free features</li>
                <li style="margin-bottom: 8px;">You can resubscribe anytime from your dashboard</li>
              </ul>
            </div>

            <div style="text-align: center; margin: 30px 0;">
              <a href="${process.env.FRONTEND_URL || "http://localhost:3000"}/dashboard/subscription" 
                 style="display: inline-block; padding: 14px 28px; background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; text-decoration: none; border-radius: 6px; font-weight: bold;">
                View Subscription Plans
              </a>
            </div>

            <p style="color: #999; font-size: 12px; margin-top: 30px; border-top: 1px solid #e5e7eb; padding-top: 20px;">
              If you believe this was done in error or have any questions, please contact our support team immediately.
            </p>
          </div>
        </div>
      `,
    };
  },

  teamMemberPromoCode: (
    promoCode: string,
    planType: "pro" | "premium",
    duration: "monthly" | "quarterly" | "half-yearly",
    buyerName?: string
  ) => {
    const planName = planType.charAt(0).toUpperCase() + planType.slice(1);
    const durationText = {
      monthly: "monthly",
      quarterly: "quarterly",
      "half-yearly": "half-yearly",
    }[duration];

    return {
      subject: `🎁 Your Team Subscription Promo Code - OS Atlas`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; background-color: #f9fafb;">
          <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 30px; border-radius: 10px 10px 0 0; text-align: center;">
            <h1 style="color: white; margin: 0; font-size: 28px;">🎁 Team Subscription Gift!</h1>
            <p style="color: rgba(255,255,255,0.9); margin: 10px 0 0 0; font-size: 16px;">You've been invited to join a team subscription</p>
          </div>
          <div style="background: white; padding: 30px; border-radius: 0 0 10px 10px;">
            <p style="color: #333; font-size: 16px; line-height: 1.6;">Hello,</p>
            <p style="color: #666; font-size: 16px; line-height: 1.6;">
              ${buyerName ? `${buyerName} has` : "Someone has"} purchased a team subscription and invited you to join! 
              You've received a special promo code to activate your ${planName} Plan subscription for free.
            </p>
            
            <div style="background: linear-gradient(135deg, #f3f4f6 0%, #e5e7eb 100%); border-radius: 8px; padding: 30px; margin: 30px 0; text-align: center; border: 2px dashed #667eea;">
              <p style="color: #666; font-size: 14px; margin: 0 0 10px 0; text-transform: uppercase; letter-spacing: 1px;">Your Promo Code</p>
              <div style="background: white; border-radius: 6px; padding: 20px; margin: 10px 0;">
                <p style="color: #667eea; font-size: 32px; font-weight: bold; margin: 0; letter-spacing: 3px; font-family: 'Courier New', monospace;">
                  ${promoCode}
                </p>
              </div>
              <p style="color: #666; font-size: 14px; margin: 10px 0 0 0;">
                Use this code to get a free ${planName} ${durationText} subscription
              </p>
            </div>

            <div style="background-color: #f0f9ff; border-left: 4px solid #3b82f6; border-radius: 8px; padding: 20px; margin: 20px 0;">
              <h3 style="color: #1e40af; margin-top: 0;">How to Use Your Promo Code:</h3>
              <ol style="color: #666; font-size: 15px; line-height: 1.8; padding-left: 20px; margin: 0;">
                <li style="margin-bottom: 8px;">Visit the subscription page on OS Atlas</li>
                <li style="margin-bottom: 8px;">Select the ${planName} Plan (${durationText})</li>
                <li style="margin-bottom: 8px;">Enter your promo code: <strong>${promoCode}</strong></li>
                <li style="margin-bottom: 8px;">Complete the checkout - your subscription will be free!</li>
              </ol>
            </div>

            <div style="margin: 30px 0;">
              <h3 style="color: #333; margin-bottom: 15px;">Your ${planName} Plan Includes:</h3>
              <ul style="color: #666; font-size: 15px; line-height: 1.8; padding-left: 20px;">
                ${
                  planType === "premium"
                    ? `
                    <li style="margin-bottom: 8px;">Everything in Pro Plan</li>
                    <li style="margin-bottom: 8px;">Proposal Showcase</li>
                    <li style="margin-bottom: 8px;">Mentor Features</li>
                    <li style="margin-bottom: 8px;">Priority Support</li>
                  `
                    : `
                    <li style="margin-bottom: 8px;">Access to all organizations</li>
                    <li style="margin-bottom: 8px;">Timeline tracking</li>
                    <li style="margin-bottom: 8px;">Program comparison</li>
                    <li style="margin-bottom: 8px;">Statistics & Analytics</li>
                    <li style="margin-bottom: 8px;">Wishlist features</li>
                  `
                }
              </ul>
            </div>

            <div style="text-align: center; margin: 30px 0;">
              <a href="${process.env.FRONTEND_URL || "http://localhost:3000"}/dashboard/subscription" 
                 style="display: inline-block; padding: 14px 28px; background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; text-decoration: none; border-radius: 6px; font-weight: bold;">
                Activate Your Subscription
              </a>
            </div>

            <div style="background-color: #fef3c7; border-left: 4px solid #f59e0b; border-radius: 8px; padding: 15px; margin: 20px 0;">
              <p style="color: #92400e; font-size: 14px; margin: 0;">
                <strong>⏰ Important:</strong> This promo code can only be used once and expires based on your team subscription duration. 
                Make sure to activate your subscription soon!
              </p>
            </div>

            <p style="color: #999; font-size: 12px; margin-top: 30px; border-top: 1px solid #e5e7eb; padding-top: 20px;">
              If you have any questions or need assistance, please don't hesitate to contact our support team.
            </p>
          </div>
        </div>
      `,
    };
  },
};
