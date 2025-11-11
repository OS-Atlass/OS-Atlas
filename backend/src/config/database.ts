import mongoose from "mongoose";

export const connectDatabase = async (): Promise<void> => {
  try {
    const mongoUri = process.env.MONGO_URI;
    
    if (!mongoUri) {
      throw new Error("MONGO_URI environment variable is not set");
    }

    await mongoose.connect(mongoUri, {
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
    throw err;
  }
};

export const disconnectDatabase = async (): Promise<void> => {
  await mongoose.disconnect();
  console.log("MongoDB Disconnected");
};

