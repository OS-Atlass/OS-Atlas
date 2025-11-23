import dotenv from "dotenv";
import { sendEmail } from "../utils/emailService.js";

// Load environment variables
dotenv.config();

const testEmail = async () => {
  console.log("🧪 Testing Email Service...");
  console.log("   SMTP_HOST:", process.env.SMTP_HOST);
  console.log("   SMTP_USER:", process.env.SMTP_USER);
  // Don't log the full password
  console.log("   SMTP_PASS:", process.env.SMTP_PASS ? "********" : "(not set)");

  const email = process.argv[2];

  if (!email) {
    console.error("❌ Please provide an email address as an argument.");
    console.error("   Usage: npm run test:email <your-email>");
    process.exit(1);
  }

  console.log(`📧 Attempting to send test email to: ${email}`);

  try {
    const result = await sendEmail({
      to: email,
      subject: "Test Email from OS Atlas",
      html: "<h1>It Works!</h1><p>This is a test email to verify your SMTP configuration.</p>",
    });

    if (result) {
      console.log("✅ Email sent successfully!");
    } else {
      console.error("❌ Failed to send email.");
    }
  } catch (error) {
    console.error("❌ Error running test:", error);
  }
};

testEmail();
