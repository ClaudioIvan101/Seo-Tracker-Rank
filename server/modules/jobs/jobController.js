import crypto from "node:crypto";
import mongoose from "mongoose";
import Job from "../../models/Job.js";
import PageAudit from "../../models/PageAudit.js";
import { sendApiError, sendApiSuccess } from "../../utils/apiResponse.js";
import { canRetryJob } from "./jobLifecycleService.js";
import { createPageAuditJob, JobRequestError } from "./jobCreationService.js";
import { toJobResponse } from "./jobService.js";
import { dispatchNextJob, runOneJob } from "./jobRunner.js";

const getUserId = (req) => req.user?.id || req.user?._id || req.user;

const sendJobRequestError = (req, res, error) => sendApiError(req, res, {
    status: error.statusCode || 500,
    code: error.code || "JOB_CREATION_FAILED",
    message: error.statusCode ? error.message : "No pudimos iniciar la auditoría.",
    details: error.details,
});

export const createPageAudit = async (req, res) => {
    try {
        const { job, reused } = await createPageAuditJob({
            userId: getUserId(req),
            projectId: req.body?.projectId,
            url: req.body?.url,
        });
        if (job.status === "queued") dispatchNextJob();
        return sendApiSuccess(req, res, { job: toJobResponse(job), reused }, reused ? 200 : 202);
    } catch (error) {
        if (error instanceof JobRequestError) return sendJobRequestError(req, res, error);
        console.error("Page audit job creation failed:", error.message);
        return sendJobRequestError(req, res, error);
    }
};

export const getJob = async (req, res) => {
    if (!mongoose.isValidObjectId(req.params.id)) {
        return sendApiError(req, res, { status: 404, code: "JOB_NOT_FOUND", message: "Trabajo no encontrado." });
    }
    const job = await Job.findOne({ _id: req.params.id, userId: getUserId(req) });
    if (!job) return sendApiError(req, res, { status: 404, code: "JOB_NOT_FOUND", message: "Trabajo no encontrado." });
    return sendApiSuccess(req, res, { job: toJobResponse(job) });
};

export const retryJob = async (req, res) => {
    if (!mongoose.isValidObjectId(req.params.id)) {
        return sendApiError(req, res, { status: 404, code: "JOB_NOT_FOUND", message: "Trabajo no encontrado." });
    }

    const job = await Job.findOne({ _id: req.params.id, userId: getUserId(req) });
    if (!job) return sendApiError(req, res, { status: 404, code: "JOB_NOT_FOUND", message: "Trabajo no encontrado." });
    if (!canRetryJob(job)) {
        return sendApiError(req, res, { status: 409, code: "JOB_NOT_RETRYABLE", message: "Este trabajo no se puede reintentar." });
    }

    try {
        job.status = "queued";
        job.stage = "queued";
        job.nextRunAt = new Date();
        job.safeError = "";
        job.technicalError = "";
        job.completedAt = null;
        job.lockedAt = null;
        job.leaseExpiresAt = null;
        job.activeProjectSlot = "active";
        job.progress = { current: 0, total: 1, message: "En cola" };
        await job.save();
        dispatchNextJob();
        return sendApiSuccess(req, res, { job: toJobResponse(job) }, 202);
    } catch (error) {
        if (error?.code === 11000) {
            return sendApiError(req, res, { status: 409, code: "JOB_ALREADY_RUNNING", message: "Ya hay una auditoría en curso para este proyecto." });
        }
        console.error("Job retry failed:", error.message);
        return sendApiError(req, res, { status: 500, code: "JOB_RETRY_FAILED", message: "No pudimos reintentar el trabajo." });
    }
};

export const getAuditByJob = async (req, res) => {
    if (!mongoose.isValidObjectId(req.params.jobId)) {
        return sendApiError(req, res, { status: 404, code: "JOB_NOT_FOUND", message: "Trabajo no encontrado." });
    }
    const job = await Job.findOne({ _id: req.params.jobId, userId: getUserId(req) });
    if (!job) return sendApiError(req, res, { status: 404, code: "JOB_NOT_FOUND", message: "Trabajo no encontrado." });
    if (job.status !== "completed") {
        return sendApiError(req, res, { status: 409, code: "JOB_NOT_COMPLETED", message: "La auditoría todavía no está lista." });
    }
    const audit = await PageAudit.findOne({ jobId: job._id, userId: getUserId(req) });
    if (!audit) return sendApiError(req, res, { status: 404, code: "AUDIT_NOT_FOUND", message: "Auditoría no encontrada." });
    return sendApiSuccess(req, res, { audit });
};

const safeCompare = (provided, expected) => {
    if (!provided || !expected) return false;
    const left = Buffer.from(provided);
    const right = Buffer.from(expected);
    return left.length === right.length && crypto.timingSafeEqual(left, right);
};

export const runScheduledJobs = async (req, res) => {
    const token = req.headers.authorization?.replace(/^Bearer\s+/i, "");
    if (!process.env.CRON_SECRET) {
        return sendApiError(req, res, { status: 503, code: "CRON_NOT_CONFIGURED", message: "El procesador de trabajos no está configurado." });
    }
    if (!safeCompare(token, process.env.CRON_SECRET)) {
        return sendApiError(req, res, { status: 401, code: "CRON_UNAUTHORIZED", message: "No autorizado." });
    }

    try {
        const result = await runOneJob();
        return sendApiSuccess(req, res, { processed: result || null });
    } catch (error) {
        console.error("Scheduled job runner failed:", error.message);
        return sendApiError(req, res, { status: 500, code: "JOB_RUNNER_FAILED", message: "No pudimos procesar los trabajos." });
    }
};
