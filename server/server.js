import express from "express";
import cors from "cors";
import crypto from "node:crypto";
import "dotenv/config";
import connectDB, { isDatabaseReady } from "./config/db.js";
import { corsOptions } from "./config/cors.js";
import authRoutes from "./routes/authRoutes.js";
import rankRouter from "./routes/rankRoutes.js";
import analysisRouter from "./routes/analysisRoutes.js";
import paymentRouter from "./routes/paymentRoutes.js";
import billingRouter from "./routes/billingRoutes.js";
import projectRouter from "./routes/projectRoutes.js";
import jobRouter from "./modules/jobs/jobRoutes.js";
import auditRouter from "./modules/audits/auditRoutes.js";
import internalRouter from "./modules/internal/internalRoutes.js";
import siteAuditRouter from "./modules/site-audits/siteAuditRoutes.js";
import rankingRouter from "./modules/rankings/rankingRoutes.js";
import gscRouter from "./modules/google-search-console/gscRoutes.js";
import aiVisibilityRouter from "./modules/ai-visibility/aiVisibilityRoutes.js";
import opportunityRouter from "./modules/opportunities/opportunityRoutes.js";
import competitorRouter from "./modules/competitors/competitorRoutes.js";
import overviewRouter from "./modules/overview/overviewRoutes.js";
import integrationRouter from "./modules/integrations/integrationRoutes.js";
import { sendApiError } from "./utils/apiResponse.js";


const app = express();

// Warm the connection once, while every request below still waits for the
// same promise. This avoids Mongoose buffering operations for ten seconds.
void connectDB().catch(() => undefined);

app.use((req, res, next) => {
    req.requestId = req.headers["x-request-id"] || crypto.randomUUID();
    res.setHeader("X-Request-Id", req.requestId);
    next();
});
app.use(cors(corsOptions));
app.use(express.json());

app.get("/health", async (req, res) => {
    try {
        await connectDB();
        return res.status(200).json({
            success: true,
            status: "ready",
            database: isDatabaseReady() ? "connected" : "connecting",
            requestId: req.requestId,
        });
    } catch {
        return sendApiError(req, res, {
            status: 503,
            code: "DATABASE_UNAVAILABLE",
            message: "La API está activa, pero la base de datos no está disponible.",
        });
    }
});

// Every application route depends on MongoDB. Fail fast and consistently
// instead of allowing buffered Mongoose operations to time out later.
app.use(async (req, res, next) => {
    try {
        await connectDB();
        next();
    } catch (error) {
        next(error);
    }
});

app.get("/", (req, res) => res.status(200).json({ success: true, message: "API running", requestId: req.requestId }));

// routes
app.use('/api/auth', authRoutes);
app.use('/api/rank', rankRouter);
app.use('/api/analysis', analysisRouter);
app.use('/api/payments', paymentRouter);
app.use('/api/billing', billingRouter);
app.use('/api/projects', projectRouter);
app.use('/api/jobs', jobRouter);
app.use('/api/audits', auditRouter);
app.use('/api/internal', internalRouter);
app.use('/api/site-audits', siteAuditRouter);
app.use('/api/rankings', rankingRouter);
app.use('/api/google-search-console', gscRouter);
app.use('/api/ai-visibility', aiVisibilityRouter);
app.use('/api/opportunities', opportunityRouter);
app.use('/api/competitors', competitorRouter);
app.use('/api/overview', overviewRouter);
app.use('/api/integrations', integrationRouter);

app.use((req, res) => sendApiError(req, res, {

    status: 404,
    code: "NOT_FOUND",
    message: "El endpoint solicitado no existe.",
}));

app.use((error, req, res, next) => {
    if (res.headersSent) return next(error);

    const status = error.statusCode || 500;
    const code = error.code || "INTERNAL_ERROR";
    const message = status >= 500
        ? "Ocurrió un error inesperado. Intentá nuevamente."
        : "No se pudo procesar la solicitud.";
    if (status >= 500) console.error("Unhandled API error:", error.message);
    return sendApiError(req, res, { status, code, message });
});

const PORT = process.env.PORT || 5000;

if (!process.env.VERCEL) {
    app.listen(PORT, () => console.log(`SERVER RUNNING ON PORT ${PORT}`));
}

export default app;

