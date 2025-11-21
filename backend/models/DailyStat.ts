import mongoose from "mongoose";

const dailyStatSchema = new mongoose.Schema(
    {
        date: {
            type: String, // Format: YYYY-MM-DD
            required: true,
            unique: true,
            index: true,
        },
        newUsers: {
            type: Number,
            default: 0,
        },
        activeTimeSeconds: {
            type: Number,
            default: 0,
        },
        totalSessions: {
            type: Number,
            default: 0,
        },
    },
    {
        timestamps: true,
    }
);

const DailyStat = mongoose.model("DailyStat", dailyStatSchema);

export default DailyStat;
