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
// const subscriptionRoutes = (await import("./routes/subscriptionRoutes.js")).default; // Temporarily disabled
const { keepAliveService } = await import("./utils/keepAlive.js");

const app: Express = express();

// Enable compression for all responses
app.use(compression());

// CORS configuration - allow credentials for cookie-based auth
const FRONTEND_URL = process.env.FRONTEND_URL || "http://localhost:3000";

// Allow multiple origins for development and production
const allowedOrigins = [
  FRONTEND_URL,
  "http://localhost:3000", // Local development
  "https://os-atlas-main.vercel.app", // Vercel preview
  "https://osatlas.tech", // Production domain
  "https://www.osatlas.tech", // Production domain with www
].filter(Boolean); // Remove any undefined values

app.use(
  cors({
    origin: (origin, callback) => {
      // Allow requests with no origin (like mobile apps or curl requests)
      if (!origin) {
        // console.log("CORS: Request with no origin, allowing");
        return callback(null, true);
      }

      // Reduced CORS logging to prevent spam
      // console.log(`CORS: Checking origin: ${origin}`);
      // console.log(`CORS: Allowed origins:`, allowedOrigins);

      // Check if origin is in allowed list
      if (allowedOrigins.includes(origin)) {
        // console.log(`CORS: Origin ${origin} is allowed`);
        callback(null, true);
      } else {
        // For development, allow localhost variations
        if (origin.startsWith("http://localhost:") || origin.startsWith("https://localhost:")) {
          // console.log(`CORS: Localhost origin ${origin} is allowed`);
          callback(null, true);
        } else {
          console.log(`CORS: Origin ${origin} is NOT allowed`); // Keep this for security
          callback(new Error(`Not allowed by CORS: ${origin}`));
        }
      }
    },
    credentials: true, // Allow cookies to be sent
    methods: ["GET", "POST", "PUT", "DELETE", "PATCH", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization", "X-Requested-With"],
  })
);

// Body parser
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve uploaded files
app.use("/uploads", express.static(path.join(process.cwd(), "uploads")));

// Cookie parser for reading cookies
app.use(cookieParser());

// Ensure SESSION_SECRET is set
if (!process.env.SESSION_SECRET) {
  throw new Error("SESSION_SECRET environment variable is not set.");
}

app.use(
  session({
    secret: process.env.SESSION_SECRET,
    resave: false,
    saveUninitialized: true,
  })
);
app.use(passport.initialize());
app.use(passport.session());

// Connect to MongoDB before starting the server
const connectToMongoDB = async () => {
  const mongoUri = process.env.MONGO_URI;

  if (!mongoUri) {
    console.error("❌ MONGO_URI environment variable is not set!");
    console.error("Please set MONGO_URI in your .env file");
    process.exit(1);
  }

  try {
    console.log("🔄 Attempting to connect to MongoDB...");
    await mongoose.connect(mongoUri, {
      serverSelectionTimeoutMS: 10000, // Increased timeout to 10 seconds
      socketTimeoutMS: 45000,
    });
    console.log("✅ MongoDB Connected Successfully");
  } catch (err: any) {
    console.error("❌ MongoDB Connection Failed:", err.message);
    console.error("\n📋 Troubleshooting Steps:");
    console.error("  1. Check your MongoDB URI in .env file");
    console.error("  2. For MongoDB Atlas:");
    console.error(
      "     - Verify your IP address is whitelisted: https://www.mongodb.com/docs/atlas/security-whitelist/"
    );
    console.error("     - Check your database user credentials");
    console.error("     - Ensure your cluster is running");
    console.error("  3. For local MongoDB:");
    console.error("     - Ensure MongoDB is running: brew services start mongodb-community (Mac)");
    console.error("     - Use: mongodb://localhost:27017/your-database-name");
    console.error("  4. Check your network connection");
    console.error(
      "\n💡 Tip: You can whitelist all IPs (0.0.0.0/0) in Atlas for development (not recommended for production)"
    );
    process.exit(1);
  }
};

await connectToMongoDB();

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
// app.use("/api/subscription", subscriptionRoutes); // Temporarily disabled - will implement new payment system later

const PORT = Number(process.env.PORT) || 4000;

app.listen(PORT, "0.0.0.0", () => {
  console.log(`🚀 Server is running on port ${PORT}`);
  console.log(`   Environment: ${process.env.NODE_ENV || "development"}`);
  if (process.env.NODE_ENV !== "production") {
    console.log(`   Local URL: http://localhost:${PORT}`);
  }

  // Start keep-alive service only in non-production (Cloud Run handles this)
  if (process.env.NODE_ENV !== "production") {
    keepAliveService.start();
  }
});
