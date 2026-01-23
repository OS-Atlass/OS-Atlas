import dotenv from "dotenv";
import express, { Express } from "express";
import mongoose from "mongoose";
import session from "express-session";
import cors from "cors";
import compression from "compression";
import cookieParser from "cookie-parser";
import path from "path";

// Load environment variables first
dotenv.config();

// Secure console logging in production
import "./utils/console-override.js";

// Dynamic imports to ensure env vars are loaded
const passport = (await import("./config/passport.js")).default;
const healthRoutes = (await import("./routes/healthRoutes.js")).default;
const authRoutes = (await import("./routes/authRoutes.js")).default;
const supabaseAuthRoutes = (await import("./routes/supabaseAuthRoutes.js")).default;
const userRoutes = (await import("./routes/userRoutes.js")).default;
const organizationRoutes = (await import("./routes/organizationRoutes.js")).default;
const wishlistRoutes = (await import("./routes/wishlistRoutes.js")).default;
const timelineRoutes = (await import("./routes/timelineRoutes.js")).default;
const statisticsRoutes = (await import("./routes/statisticsRoutes.js")).default;
const emailAlertRoutes = (await import("./routes/emailAlertRoutes.js")).default;
const showcaseRoutes = (await import("./routes/showcaseRoutes.js")).default;
const communitySuggestionRoutes = (await import("./routes/communitySuggestionRoutes.js")).default;
const analyticsRoutes = (await import("./routes/analyticsRoutes.js")).default;
const adminRoutes = (await import("./routes/adminRoutes.js")).default;
const adminAuthRoutes = (await import("./routes/adminAuthRoutes.js")).default;
const mentorRoutes = (await import("./routes/mentorRoutes.js")).default;
const notificationRoutes = (await import("./routes/notificationRoutes.js")).default;
const webhookRoutes = (await import("./routes/webhookRoutes.js")).default;
const creditCardRoutes = (await import("./routes/creditCardRoutes.js")).default;
const bugReportRoutes = (await import("./routes/bugReportRoutes.js")).default;
const leadRoutes = (await import("./routes/leadRoutes.js")).default;
const paymentRequestRoutes = (await import("./routes/paymentRequestRoutes.js")).default;
const paymentLinkRoutes = (await import("./routes/paymentLinkRoutes.js")).default;
const ticketRoutes = (await import("./routes/ticketRoutes.js")).default;
const adminTicketRoutes = (await import("./routes/adminTicketRoutes.js")).default;
// const subscriptionRoutes = (await import("./routes/subscriptionRoutes.js")).default; // Temporarily disabled
const { keepAliveService } = await import("./utils/keepAlive.js");
const connectDB = (await import("./config/db.js")).default;

const app: Express = express();

// Connect to MongoDB
await connectDB();

// Middleware
app.use(
  cors({
    origin: [
      process.env.FRONTEND_URL || "http://localhost:3000",
      "chrome-extension://eppiocemhmnlbhjplcgkofciiegomcon", // For extension testing
    ],
    credentials: true,
    methods: ["GET", "POST", "PUT", "DELETE", "PATCH", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization", "X-Requested-With"],
  })
);
app.use(compression());
app.use(express.json({ limit: "50mb" }));
app.use(express.urlencoded({ extended: true, limit: "50mb" }));
app.use(cookieParser());
app.use(
  session({
    secret: process.env.SESSION_SECRET || "default-secret-key",
    resave: false,
    saveUninitialized: false,
    cookie: {
      secure: process.env.NODE_ENV === "production",
      maxAge: 24 * 60 * 60 * 1000, // 24 hours
      sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
    },
  })
);
app.use(passport.initialize());
app.use(passport.session());

// Routes
app.use("/", healthRoutes);
app.use("/api/auth", authRoutes); // Keep old routes for backward compatibility
app.use("/api/supabase-auth", supabaseAuthRoutes); // New Supabase auth routes
app.use("/user", userRoutes); // User routes (profile, heartbeat, activities)
app.use("/api/user", userRoutes); // Also mount under /api/user for consistency
app.use("/api/organizations", organizationRoutes);
app.use("/api/wishlist", wishlistRoutes);
app.use("/api/timeline", timelineRoutes);
app.use("/api/statistics", statisticsRoutes);
app.use("/api/email-alerts", emailAlertRoutes);
app.use("/api/showcase", showcaseRoutes);
app.use("/api/community-suggestions", communitySuggestionRoutes);
app.use("/api/analytics", analyticsRoutes);
app.use("/api/admin-auth", adminAuthRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/mentor", mentorRoutes);
app.use("/api/notifications", notificationRoutes);
app.use("/api/webhooks", webhookRoutes);
app.use("/api/credit-cards", creditCardRoutes);
app.use("/api/bug-reports", bugReportRoutes);
app.use("/api/leads", leadRoutes);
app.use("/api/payment-requests", paymentRequestRoutes);
app.use("/api/payment-links", paymentLinkRoutes);
app.use("/api/tickets", ticketRoutes);
app.use("/api/admin/tickets", adminTicketRoutes);
// app.use("/api/subscription", subscriptionRoutes); // Temporarily disabled - will implement new payment system later

const PORT = Number(process.env.PORT) || 4000;

app.listen(PORT, "0.0.0.0", () => {
  console.log(`🚀 Server is running on port ${PORT}`);
  console.log(`   Environment: ${process.env.NODE_ENV || "development"}`);
  console.log(
    `   Mongoose ReadyState: ${mongoose.connection.readyState} (0=disconnected, 1=connected, 2=connecting, 3=disconnecting)`
  );
  if (process.env.NODE_ENV !== "production") {
    console.log(`   Local URL: http://localhost:${PORT}`);
  }

  // Start keep-alive service only in non-production (Cloud Run handles this)
  if (process.env.NODE_ENV !== "production") {
    keepAliveService.start();
  }
});
