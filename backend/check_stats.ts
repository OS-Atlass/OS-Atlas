import mongoose from "mongoose";
import User from "./models/User.js";
import DailyStat from "./models/DailyStat.js";
import dotenv from "dotenv";

dotenv.config();

const checkStats = async () => {
  try {
    const mongoUri = process.env.MONGO_URI;
    if (!mongoUri) {
      console.error("Error: MONGO_URI environment variable is not set");
      process.exit(1);
    }
    await mongoose.connect(mongoUri);
    console.log("Connected to MongoDB");

    const totalUsers = await User.countDocuments();
    const usersWithActivity = await User.find({ totalActiveTime: { $gt: 0 } });

    console.log(`Total Users: ${totalUsers}`);
    console.log(`Users with activity > 0: ${usersWithActivity.length}`);

    let totalActiveSeconds = 0;
    usersWithActivity.forEach((u) => {
      console.log(`- User ${u.username}: ${u.totalActiveTime}s`);
      totalActiveSeconds += u.totalActiveTime || 0;
    });

    console.log(`Total Active Seconds (All Users): ${totalActiveSeconds}`);
    console.log(`Average Active Time: ${totalUsers > 0 ? totalActiveSeconds / totalUsers : 0}s`);

    const today = new Date().toISOString().split("T")[0];
    const dailyStat = await DailyStat.findOne({ date: today });
    console.log(`DailyStat for ${today}:`, dailyStat);
  } catch (error) {
    console.error("Error:", error);
  } finally {
    await mongoose.disconnect();
  }
};

checkStats();
