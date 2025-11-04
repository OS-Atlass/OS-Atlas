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

mongoose
  .connect(process.env.MONGO_URI)
  .then(() => console.log("MongoDB Connected"))
  .catch((err) => console.log("MongoDB Error:", err));

app.use("/", healthRoutes);
app.use("/auth", authRoutes);
app.use("/user", userRoutes);

app.listen(process.env.PORT, () => {
  console.log(`Server is running on https://localhost:${process.env.PORT}`);
});
