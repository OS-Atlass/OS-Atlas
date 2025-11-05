import dotenv from "dotenv";
import express from "express";
import mongoose from "mongoose";
import session from "express-session";
import cors from "cors";

// Load environment variables first
dotenv.config();

// Dynamic imports to ensure env vars are loaded
const passport = (await import("./config/passport.js")).default;
const healthRoutes = (await import("./routes/healthRoutes.js")).default;
const authRoutes = (await import("./routes/authRoutes.js")).default;
const userRoutes = (await import("./routes/userRoutes.js")).default;

const app = express();
app.use(cors());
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
  await mongoose.connect(process.env.MONGO_URI, {
    serverSelectionTimeoutMS: 5000,
  });
  console.log("✅ MongoDB Connected Successfully");
} catch (err) {
  console.error("❌ MongoDB Connection Failed:", err.message);
  console.error(
    "Please check:\n" +
      "  1. Your MongoDB URI is correct\n" +
      "  2. Your IP address is whitelisted in MongoDB Atlas\n" +
      "  3. Your database credentials are valid"
  );
  process.exit(1);
}

app.use("/", healthRoutes);
app.use("/auth", authRoutes);
app.use("/user", userRoutes);

app.listen(process.env.PORT, () => {
  console.log(`Server is running on http://localhost:${process.env.PORT}`);
});
