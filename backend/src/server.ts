import app from "./app.js";
import { env } from "./config/env.js";
import { connectDatabase } from "./config/database.js";

// Handle uncaught exceptions
process.on("uncaughtException", (error: Error) => {
  console.error("💥 UNCAUGHT EXCEPTION! Shutting down...");
  console.error(error.name, error.message);
  process.exit(1);
});

// Connect to database and start server
const startServer = async () => {
  try {
    // Connect to MongoDB
    await connectDatabase();

    // Start Express server
    const server = app.listen(env.PORT, () => {
      console.log(`🚀 Server is running on ${env.BACKEND_URL}`);
      console.log(`📝 Environment: ${env.NODE_ENV}`);
    });

    // Handle unhandled promise rejections
    process.on("unhandledRejection", (reason: Error) => {
      console.error("💥 UNHANDLED REJECTION! Shutting down...");
      console.error(reason.name, reason.message);
      server.close(() => {
        process.exit(1);
      });
    });

    // Graceful shutdown
    process.on("SIGTERM", () => {
      console.log("👋 SIGTERM RECEIVED. Shutting down gracefully");
      server.close(() => {
        console.log("💥 Process terminated!");
      });
    });
  } catch (error) {
    console.error("Failed to start server:", error);
    process.exit(1);
  }
};

startServer();

