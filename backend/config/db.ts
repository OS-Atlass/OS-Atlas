import mongoose from "mongoose";

const connectDB = async () => {
  try {
    // Optimized connection options for starter tier
    const options = {
      // Connection pool settings - reduced for starter tier
      maxPoolSize: 5, // Reduced from 10 for starter tier
      minPoolSize: 1,  // Reduced from 2 for starter tier
      maxIdleTimeMS: 30000, // Close connections after 30 seconds of inactivity
      serverSelectionTimeoutMS: 5000, // How long to try selecting a server
      socketTimeoutMS: 45000, // How long a socket stays open
      
      // Buffering settings
      bufferMaxEntries: 0, // Disable mongoose buffering
      bufferCommands: false, // Disable mongoose buffering
      
      // Heartbeat settings
      heartbeatFrequencyMS: 10000, // Heartbeat every 10 seconds
      
      // Retry settings
      retryWrites: true,
      retryReads: true,
    };

    await mongoose.connect(process.env.MONGO_URI!, options);
    console.log(`MongoDB Connected with starter tier optimized settings`);
    
    // Handle connection events
    mongoose.connection.on('error', (err) => {
      console.error('MongoDB connection error:', err);
    });
    
    mongoose.connection.on('disconnected', () => {
      console.warn('MongoDB disconnected');
    });
    
    mongoose.connection.on('reconnected', () => {
      console.log('MongoDB reconnected');
    });
    
  } catch (error) {
    console.log(
      "MongoDB Connection Failed:",
      error instanceof Error ? error.message : String(error)
    );
    process.exit(1);
  }
};

export default connectDB;