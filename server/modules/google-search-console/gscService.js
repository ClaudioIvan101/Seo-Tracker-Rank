import crypto from "node:crypto";
import mongoose from "mongoose";
import { getJobLimits } from "../../config/planLimits.js";
import GoogleConnection from "../../models/GoogleConnection.js";
import GoogleOAuthState from "../../models/GoogleOAuthState.js";
import GscSyncRun from "../../models/GscSyncRun.js";
import Job from "../../models/Job.js";
import Project from "../../models/Project.js";
import SearchConsoleProperty from "../../models/SearchConsoleProperty.js";
import { createIdempotencyKey } from "../jobs/jobService.js";

export class GscRequestError extends Error {
    constructor(statusCode, code, message, details = {}) {
        super(message);
        this.statusCode = statusCode;
        this.code = code;
        this.details = details;
    }
}

export const getOwnedProject = async ({ userId, projectId }) => {
    if (!mongoose.isValidObjectId(projectId)) throw new GscRequestError(400, "INVALID_PROJECT", "Proyecto inválido.");
    const project = await Project.findOne({ _id: projectId, userId });
    if (!project) throw new GscRequestError(404, "PROJECT_NOT_FOUND", "Proyecto no encontrado.");
    return project;
};

export const createOAuthState = async ({ userId, projectId }) => {
    const state = crypto.randomBytes(32).toString("base64url");
    await GoogleOAuthState.create({ userId, projectId, stateHash: crypto.createHash("sha256").update(state).digest("hex"), expiresAt: new Date(Date.now() + 10 * 60_000) });
    return state;
};

export const consumeOAuthState = async (state) => {
    const stateHash = crypto.createHash("sha256").update(String(state || "")).digest("hex");
    const record = await GoogleOAuthState.findOneAndUpdate({ stateHash, usedAt: null, expiresAt: { $gt: new Date() } }, { $set: { usedAt: new Date() } }, { returnDocument: 'after' });

    if (!record) throw new GscRequestError(400, "OAUTH_STATE_INVALID", "La conexión de Google expiró o ya fue utilizada.");
    return record;
};

const formatDate = (date) => date.toISOString().slice(0, 10);
export const getGscDateWindow = (now = new Date()) => {
    const end = new Date(now);
    end.setUTCDate(end.getUTCDate() - 3);
    const start = new Date(end);
    start.setUTCDate(start.getUTCDate() - 27);
    return { startDate: formatDate(start), endDate: formatDate(end) };
};

export const createGscSyncJob = async ({ userId, projectId, now = new Date() }) => {
    const project = await getOwnedProject({ userId, projectId });
    const property = await SearchConsoleProperty.findOne({ projectId: project._id, userId });
    if (!property) throw new GscRequestError(409, "GSC_PROPERTY_NOT_CONNECTED", "Conectá y elegí una propiedad de Search Console primero.");
    const limits = getJobLimits("gsc_sync");
    const idempotencyKey = createIdempotencyKey({ projectId: project._id, type: "gsc_sync", url: property.siteUrl, now, windowMs: limits.idempotencyWindowMs });
    const existing = await Job.findOne({ projectId: project._id, type: "gsc_sync", idempotencyKey });
    if (existing) {
        const existingRun = await GscSyncRun.findOne({ jobId: existing._id });
        return { job: existing, run: existingRun, reused: true };
    }
    const { startDate, endDate } = getGscDateWindow(now);
    const run = await GscSyncRun.create({ userId, projectId: project._id, propertyId: property._id, startDate, endDate });
    try {
        const job = await Job.create({
            type: "gsc_sync", userId, projectId: project._id,
            payload: { url: project.url, gscSyncRunId: run._id },
            idempotencyKey, maxAttempts: limits.maxAttempts,
            progress: { current: 0, total: 5, message: "En cola" }, nextRunAt: now, activeProjectSlot: "",
        });
        run.jobId = job._id;
        await run.save();
        return { job, run, reused: false };
    } catch (error) {
        await run.deleteOne().catch(() => undefined);
        throw error;
    }
};

export const markGscRunFailed = async (job) => {
    if (!job.payload?.gscSyncRunId) return;
    await GscSyncRun.updateOne({ _id: job.payload.gscSyncRunId }, { $set: { status: "failed", safeError: "No pudimos sincronizar Search Console. Intentá nuevamente más tarde." } });
};
