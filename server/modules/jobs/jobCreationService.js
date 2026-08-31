import mongoose from "mongoose";
import Job from "../../models/Job.js";
import Project from "../../models/Project.js";
import { getJobLimits } from "../../config/planLimits.js";
import { activeStandalonePageAuditQuery, canonicalizeAuditUrl, createIdempotencyKey, getDomainFromUrl } from "./jobService.js";

export class JobRequestError extends Error {
    constructor(status, code, message, details = {}) {
        super(message);
        this.statusCode = status;
        this.code = code;
        this.details = details;
    }
}

export const createPageAuditJob = async ({ userId, projectId, url, now = new Date() }) => {
    if (!projectId || !mongoose.isValidObjectId(projectId)) {
        throw new JobRequestError(400, "INVALID_PROJECT", "Proyecto inválido.");
    }
    if (typeof url !== "string" || !url.trim()) {
        throw new JobRequestError(400, "VALIDATION_ERROR", "La URL es obligatoria.");
    }

    let canonicalUrl;
    try {
        canonicalUrl = canonicalizeAuditUrl(url.trim());
    } catch {
        throw new JobRequestError(400, "INVALID_URL", "Ingresá una URL válida.");
    }

    const project = await Project.findOne({ _id: projectId, userId }).select("domain");
    if (!project) throw new JobRequestError(404, "PROJECT_NOT_FOUND", "Proyecto no encontrado.");
    if (getDomainFromUrl(canonicalUrl) !== project.domain) {
        throw new JobRequestError(400, "URL_OUTSIDE_PROJECT", "La URL debe pertenecer al dominio del proyecto.");
    }

    const type = "page_audit";
    const limits = getJobLimits(type);
    const idempotencyKey = createIdempotencyKey({ projectId, type, url: canonicalUrl, now, windowMs: limits.idempotencyWindowMs });
    const existing = await Job.findOne({ projectId, type, idempotencyKey });
    if (existing) return { job: existing, reused: true };

    const activeJob = await Job.findOne(activeStandalonePageAuditQuery(projectId)).select("_id");
    if (activeJob) {
        throw new JobRequestError(409, "JOB_ALREADY_RUNNING", "Ya hay una auditoría rápida de URL en curso para este proyecto.", { jobId: activeJob._id });
    }

    try {
        const job = await Job.create({
            type,
            userId,
            projectId,
            payload: { url: canonicalUrl },
            idempotencyKey,
            maxAttempts: limits.maxAttempts,
            stage: "queued",
            progress: { current: 0, total: 1, message: "En cola" },
            nextRunAt: now,
            activeProjectSlot: "active",
        });
        return { job, reused: false };
    } catch (error) {
        if (error?.code !== 11000) throw error;

        const duplicate = await Job.findOne({ projectId, type, idempotencyKey });
        if (duplicate) return { job: duplicate, reused: true };
        const running = await Job.findOne(activeStandalonePageAuditQuery(projectId)).select("_id");
        throw new JobRequestError(409, "JOB_ALREADY_RUNNING", "Ya hay una auditoría rápida de URL en curso para este proyecto.", { jobId: running?._id });
    }
};
