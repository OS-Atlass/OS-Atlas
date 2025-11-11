import dotenv from "dotenv";
import express, { Express } from "express";
import mongoose from "mongoose";
import session from "express-session";
import cors from "cors";
import compression from "compression";

// Load environment variables first
dotenv.config();

// Dynamic imports to ensure env vars are loaded
const passport = (await import("./config/passport.js")).default;
const healthRoutes = (await import("./routes/healthRoutes.js")).default;
const authRoutes = (await import("./routes/authRoutes.js")).default;
const userRoutes = (await import("./routes/userRoutes.js")).default;
const organizationRoutes = (await import("./routes/organizationRoutes.js")).default;
const wishlistRoutes = (await import("./routes/wishlistRoutes.js")).default;

const app: Express = express();

// Enable compression for all responses
app.use(compression());

// CORS configuration
app.use(cors());

// Body parser
app.use(express.json());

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
try {
  await mongoose.connect(process.env.MONGO_URI!, {
    serverSelectionTimeoutMS: 5000,
  });
  console.log("✅ MongoDB Connected Successfully");
} catch (err: any) {
  console.error("❌ MongoDB Connection Failed:", err.message);
  console.error(
    "Please check:\n" +
      "  1. Your MongoDB URI is correct\n" +
      "  2. Your IP address is whitelisted in MongoDB Atlas\n" +
      "  3. Your database credentials are valid"
  );
  process.exit(1);
}

// Routes
app.use("/", healthRoutes);
app.use("/api/auth", authRoutes);
app.use("/user", userRoutes);
app.use("/api/organizations", organizationRoutes);
app.use("/api/wishlist", wishlistRoutes);

const PORT = process.env.PORT || 4000;

app.listen(PORT, () => {
  console.log(`🚀 Server is running on http://localhost:${PORT}`);
});
