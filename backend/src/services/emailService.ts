import nodemailer from "nodemailer";
import { env } from "../config/env.js";

export interface EmailOptions {
  to: string;
  subject: string;
  html: string;
  text?: string;
}

class EmailService {
  private transporter: nodemailer.Transporter | null = null;

  constructor() {
    this.initializeTransporter();
  }

  private initializeTransporter() {
    // In production, use real SMTP credentials
    // For development, we'll use ethereal email (test account)
    if (env.NODE_ENV === "production" && env.SMTP_HOST) {
      this.transporter = nodemailer.createTransport({
        host: env.SMTP_HOST,
        port: env.SMTP_PORT,
        secure: env.SMTP_SECURE,
        auth: {
          user: env.SMTP_USER,
          pass: env.SMTP_PASSWORD,
        },
      });
    } else {
      // For development, log emails to console
      console.log(
        "⚠️  Email service running in development mode - emails will be logged to console"
      );
    }
  }

  async sendEmail(options: EmailOptions): Promise<boolean> {
    try {
      if (this.transporter) {
        const info = await this.transporter.sendMail({
          from: env.EMAIL_FROM || '"Open Source Tracker" <noreply@ost.com>',
          to: options.to,
          subject: options.subject,
          text: options.text,
          html: options.html,
        });

        console.log("✅ Email sent:", info.messageId);
        return true;
      } else {
        // Development mode - log to console
        console.log("\n📧 ========== EMAIL (Development Mode) ==========");
        console.log(`To: ${options.to}`);
        console.log(`Subject: ${options.subject}`);
        console.log(`HTML: ${options.html}`);
        console.log("================================================\n");
        return true;
      }
    } catch (error) {
      console.error("❌ Error sending email:", error);
      return false;
    }
  }

  async sendVerificationEmail(email: string, username: string, token: string): Promise<boolean> {
    const verificationUrl = `${env.FRONTEND_URL}/verify-email?token=${token}`;

    const html = `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <title>Verify Your Email</title>
          <style>
            body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
            .container { max-width: 600px; margin: 0 auto; padding: 20px; }
            .header { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 30px; text-align: center; border-radius: 10px 10px 0 0; }
            .content { background: #f9f9f9; padding: 30px; border-radius: 0 0 10px 10px; }
            .button { display: inline-block; padding: 12px 30px; background: #667eea; color: white; text-decoration: none; border-radius: 5px; margin: 20px 0; }
            .footer { text-align: center; margin-top: 20px; font-size: 12px; color: #666; }
            .warning { background: #fff3cd; border-left: 4px solid #ffc107; padding: 15px; margin: 20px 0; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1>🎉 Welcome to Open Source Tracker!</h1>
            </div>
            <div class="content">
              <h2>Hi ${username},</h2>
              <p>Thank you for signing up! We're excited to have you on board.</p>
              <p>To complete your registration and start tracking your favorite open source projects, please verify your email address by clicking the button below:</p>
              
              <div style="text-align: center;">
                <a href="${verificationUrl}" class="button">Verify Email Address</a>
              </div>
              
              <p>Or copy and paste this link into your browser:</p>
              <p style="background: white; padding: 10px; border-radius: 5px; word-break: break-all;">
                ${verificationUrl}
              </p>
              
              <div class="warning">
                <strong>⏱️ This link will expire in 24 hours.</strong>
              </div>
              
              <p>If you didn't create an account, you can safely ignore this email.</p>
            </div>
            <div class="footer">
              <p>© ${new Date().getFullYear()} Open Source Tracker. All rights reserved.</p>
              <p>This is an automated email, please do not reply.</p>
            </div>
          </div>
        </body>
      </html>
    `;

    const text = `
Hi ${username},

Thank you for signing up for Open Source Tracker!

To verify your email address, please click the link below or copy and paste it into your browser:

${verificationUrl}

This link will expire in 24 hours.

If you didn't create an account, you can safely ignore this email.

© ${new Date().getFullYear()} Open Source Tracker. All rights reserved.
    `;

    return this.sendEmail({
      to: email,
      subject: "Verify Your Email - Open Source Tracker",
      html,
      text,
    });
  }

  async sendWelcomeEmail(email: string, username: string): Promise<boolean> {
    const html = `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <title>Welcome!</title>
          <style>
            body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
            .container { max-width: 600px; margin: 0 auto; padding: 20px; }
            .header { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 30px; text-align: center; border-radius: 10px 10px 0 0; }
            .content { background: #f9f9f9; padding: 30px; border-radius: 0 0 10px 10px; }
            .feature { background: white; padding: 15px; margin: 10px 0; border-radius: 5px; border-left: 4px solid #667eea; }
            .button { display: inline-block; padding: 12px 30px; background: #667eea; color: white; text-decoration: none; border-radius: 5px; margin: 20px 0; }
            .footer { text-align: center; margin-top: 20px; font-size: 12px; color: #666; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1>✨ Welcome Aboard, ${username}!</h1>
            </div>
            <div class="content">
              <p>Your email has been verified successfully! You're all set to start your journey with Open Source Tracker.</p>
              
              <h3>🚀 Here's what you can do:</h3>
              
              <div class="feature">
                <strong>📊 Track Organizations</strong>
                <p>Follow your favorite open source organizations and stay updated with their latest contributions.</p>
              </div>
              
              <div class="feature">
                <strong>🔍 Discover Projects</strong>
                <p>Explore thousands of open source projects and find opportunities to contribute.</p>
              </div>
              
              <div class="feature">
                <strong>💡 Get Insights</strong>
                <p>Analyze contribution patterns, track metrics, and gain valuable insights.</p>
              </div>
              
              <div style="text-align: center;">
                <a href="${env.FRONTEND_URL}/organizations" class="button">Start Exploring</a>
              </div>
              
              <p>If you have any questions or need help, feel free to reach out to our support team.</p>
              
              <p>Happy tracking! 🎉</p>
            </div>
            <div class="footer">
              <p>© ${new Date().getFullYear()} Open Source Tracker. All rights reserved.</p>
            </div>
          </div>
        </body>
      </html>
    `;

    return this.sendEmail({
      to: email,
      subject: "Welcome to Open Source Tracker! 🎉",
      html,
    });
  }

  async sendPasswordResetEmail(email: string, username: string, token: string): Promise<boolean> {
    const resetUrl = `${env.FRONTEND_URL}/reset-password?token=${token}`;

    const html = `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <title>Password Reset Request</title>
          <style>
            body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
            .container { max-width: 600px; margin: 0 auto; padding: 20px; }
            .header { background: #dc3545; color: white; padding: 30px; text-align: center; border-radius: 10px 10px 0 0; }
            .content { background: #f9f9f9; padding: 30px; border-radius: 0 0 10px 10px; }
            .button { display: inline-block; padding: 12px 30px; background: #dc3545; color: white; text-decoration: none; border-radius: 5px; margin: 20px 0; }
            .warning { background: #fff3cd; border-left: 4px solid #ffc107; padding: 15px; margin: 20px 0; }
            .footer { text-align: center; margin-top: 20px; font-size: 12px; color: #666; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1>🔒 Password Reset Request</h1>
            </div>
            <div class="content">
              <h2>Hi ${username},</h2>
              <p>We received a request to reset your password. Click the button below to create a new password:</p>
              
              <div style="text-align: center;">
                <a href="${resetUrl}" class="button">Reset Password</a>
              </div>
              
              <p>Or copy and paste this link into your browser:</p>
              <p style="background: white; padding: 10px; border-radius: 5px; word-break: break-all;">
                ${resetUrl}
              </p>
              
              <div class="warning">
                <strong>⏱️ This link will expire in 1 hour.</strong>
              </div>
              
              <div style="background: #f8d7da; border-left: 4px solid #dc3545; padding: 15px; margin: 20px 0;">
                <strong>⚠️ Security Note:</strong> If you didn't request a password reset, please ignore this email and consider changing your password if you suspect unauthorized access.
              </div>
            </div>
            <div class="footer">
              <p>© ${new Date().getFullYear()} Open Source Tracker. All rights reserved.</p>
            </div>
          </div>
        </body>
      </html>
    `;

    return this.sendEmail({
      to: email,
      subject: "Password Reset Request - Open Source Tracker",
      html,
    });
  }
}

export default new EmailService();
