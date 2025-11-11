import express, { Express } from "express";
import session from "express-session";
import cors from "cors";
import compression from "compression";
import passport from "./config/passport.js";
import { env } from "./config/env.js";
import { errorHandler, notFoundHandler } from "./middleware/errorHandler.js";

// Import routes
import healthRoutes from "./routes/healthRoutes.js";
import authRoutes from "./routes/authRoutes.js";
import userRoutes from "./routes/userRoutes.js";
import organizationRoutes from "./routes/organizationRoutes.js";

const app: Express = express();

// Enable compression for all responses
app.use(compression());

// CORS configuration
app.use(
  cors({
    origin: env.FRONTEND_URL,
    credentials: true,
  })
);

// Body parser
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Session configuration
app.use(
  session({
    secret: env.SESSION_SECRET,
    resave: false,
    saveUninitialized: true,
    cookie: {
      secure: env.NODE_ENV === "production",
      httpOnly: true,
      maxAge: 24 * 60 * 60 * 1000, // 24 hours
    },
  })
);

// Initialize Passport
app.use(passport.initialize());
app.use(passport.session());

// Routes
app.use("/", healthRoutes);
app.use("/api/auth", authRoutes);
app.use("/user", userRoutes);
app.use("/api/organizations", organizationRoutes);

// Error handling
app.use(notFoundHandler);
app.use(errorHandler);

export default app;
