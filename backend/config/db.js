import mongoose from 'mongoose'
const connectDB = async () => {
    try {
        const connect = await mongoose.connect(process.env.MONGO_URI);
        console.log(`MongoDB Connected`)
    } catch(error) {
        console.log("MongoDB Connection Failed");
        process.exit(1)
    }
};
export default connectDB