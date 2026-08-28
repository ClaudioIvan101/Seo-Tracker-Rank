import mongoose from "mongoose";

let connectionPromise = null;

export class DatabaseUnavailableError extends Error {
    constructor(message = "La base de datos no está disponible") {
        super(message);
        this.code = "DATABASE_UNAVAILABLE";
        this.statusCode = 503;
    }
}

export const isDatabaseReady = () => mongoose.connection.readyState === 1;

const connectDB = () => {
    if (isDatabaseReady()) return Promise.resolve(mongoose.connection);
    if (connectionPromise) return connectionPromise;

    if (!process.env.MONGODB_URI) {
        return Promise.reject(new DatabaseUnavailableError("Falta configurar MONGODB_URI"));
    }

    connectionPromise = mongoose.connect(process.env.MONGODB_URI, {
        serverSelectionTimeoutMS: 5000,
    }).then((db) => {
        console.info("MongoDB connected");
        return db;
    }).catch((error) => {
        connectionPromise = null;
        console.error("MongoDB connection failed:", error.message);
        throw new DatabaseUnavailableError();
    });

    return connectionPromise;
};

export default connectDB;
