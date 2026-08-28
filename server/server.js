import express from "express";
import cors from "cors";
import "dotenv/config";
import connectDB from "./config/db.js";
import authRoutes from "./routes/authRoutes.js";
import rankRouter from "./routes/rankRoutes.js";
import analysisRouter from "./routes/analysisRoutes.js";
import paymentRouter from "./routes/paymentRoutes.js";
import billingRouter from "./routes/billingRoutes.js";
import projectRouter from "./routes/projectRoutes.js";
import { startRankTrackingCron } from "./cron/rankTrackingCron.js";

const app = express();

// Initialize DB connection
connectDB();

app.use(cors({
    origin: "*",
    methods: ["GET", "POST", "PUT", "DELETE", "PATCH", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization", "token", "X-Requested-With"]
}));
// `app.use(cors())` already handles CORS preflight requests. Express 5 no
// longer accepts the bare `*` route pattern, which caused the serverless
// function to fail during startup.
app.use(express.json());

// Ensure DB is connected for every serverless invocation
app.use(async (req, res, next) => {
    await connectDB();
    next();
});

app.get('/', (req, res) => res.send("server is running"));

// routes
app.use('/api/auth', authRoutes);
app.use('/api/rank', rankRouter);
app.use('/api/analysis', analysisRouter);
app.use('/api/payments', paymentRouter);
app.use('/api/billing', billingRouter);
app.use('/api/projects', projectRouter);

// Start cron jobs only if not running in a serverless environment
if (!process.env.VERCEL) {
    startRankTrackingCron();
}

const PORT = process.env.PORT || 5000;

if (!process.env.VERCEL) {
    app.listen(PORT, () => console.log(`SERVER RUNNING ON PORT ${PORT}`));
}

export default app;

