import mongoose from "mongoose";

let isConnected = false;

const connectDB = async () => {
    if (isConnected || mongoose.connection.readyState === 1) {
        return;
    }

    if (!process.env.MONGODB_URI) {
        console.error("MONGODB_URI environment variable is not defined!");
        return;
    }

    try {
        mongoose.connection.on("connected", () => console.log("MONGO DB CONNECT"));
        const db = await mongoose.connect(process.env.MONGODB_URI);
        isConnected = !!db.connections[0].readyState;
    } catch (error) {
        console.error("Error connecting to MongoDB:", error);
    }
};

export default connectDB;