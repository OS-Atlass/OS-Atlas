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
const subscriptionRoutes = (await import("./routes/subscriptionRoutes.js")).default;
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
const sessionSecret = process.env.SESSION_SECRET || "default-secret-do-not-use-in-production";

if (!process.env.SESSION_SECRET) {
  console.warn("⚠️ SESSION_SECRET environment variable is not set! Using default (unsafe) secret.");
}

app.use(
  session({
    secret: sessionSecret,
    resave: false,
    saveUninitialized: true,
  })
);
app.use(passport.initialize());
app.use(passport.session());

// Connect to MongoDB
const connectToMongoDB = async () => {
  const mongoUri = process.env.MONGO_URI;

  if (!mongoUri) {
    console.warn("⚠️ MONGO_URI environment variable is not set! Database features will not work.");
    return;
  }

  try {
    console.log("🔄 Attempting to connect to MongoDB...");
    await mongoose.connect(mongoUri, {
      serverSelectionTimeoutMS: 5000,
      socketTimeoutMS: 45000,
    });
    console.log("✅ MongoDB Connected Successfully");
  } catch (err: any) {
    console.error("❌ MongoDB Connection Failed:", err.message);
    // Don't exit process here, let the server run so health checks pass
  }
};

const PORT = Number(process.env.PORT) || 4000;

app.listen(PORT, "0.0.0.0", async () => {
  console.log(`🚀 Server is running on port ${PORT}`);
  console.log(`   Environment: ${process.env.NODE_ENV || "development"}`);
  if (process.env.NODE_ENV !== "production") {
    console.log(`   Local URL: http://localhost:${PORT}`);
  }

  // Connect to DB after server is listening
  await connectToMongoDB();

  // Start keep-alive service only in non-production (Cloud Run handles this)
  if (process.env.NODE_ENV !== "production") {
    keepAliveService.start();
  }
});
