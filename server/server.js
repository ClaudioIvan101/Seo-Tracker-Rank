import express from "express";
import cors from "cors";
import "dotenv/config";
import connectDB from "./config/db.js";
import authRoutes from "./routes/authRoutes.js";
import rankRouter from "./routes/rankRoutes.js";
import analysisRouter from "./routes/analysisRoutes.js";
import { startRankTrackingCron } from "./cron/rankTrackingCron.js";

connectDB();
const app = express();

app.use(cors({
    origin: "*",
    methods: ["GET", "POST", "PUT", "DELETE", "PATCH", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization", "token", "X-Requested-With"]
}));
app.options("*", cors());
app.use(express.json());

app.get('/', (req, res) => res.send("server is running"))

//routes
app.use('/api/auth', authRoutes);
app.use('/api/rank', rankRouter);
app.use('/api/analysis', analysisRouter);

// Start cron jobs
startRankTrackingCron();

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => console.log(`SERVER RUNNING ON PORT ${PORT}`))

