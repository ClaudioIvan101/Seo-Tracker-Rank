import crypto from "node:crypto";
import mongoose from "mongoose";
import CrawlPage from "../../models/CrawlPage.js";
import Job from "../../models/Job.js";
import Project from "../../models/Project.js";
import SiteAuditRun from "../../models/SiteAuditRun.js";
import User from "../../models/User.js";
import { getJobLimits } from "../../config/planLimits.js";
import { createIdempotencyKey } from "../jobs/jobService.js";

export class SiteAuditRequestError extends Error {
    constructor(status, code, message, details = {}) {
        super(message);
        this.statusCode = status;
        this.code = code;
        this.details = details;
    }
}

export const getSiteAuditPageLimit = (plan) => getJobLimits("site_discovery").maxPages[plan] || getJobLimits("site_discovery").maxPages.free;

export const createSiteAuditRun = async ({ userId, projectId, now = new Date() }) => {
    if (!projectId || !mongoose.isValidObjectId(projectId)) {
        throw new SiteAuditRequestError(400, "INVALID_PROJECT", "Proyecto inválido.");
    }
    const [project, user] = await Promise.all([
        Project.findOne({ _id: projectId, userId }).select("url"),
        User.findById(userId).select("plan"),
    ]);
    if (!project || !user) throw new SiteAuditRequestError(404, "PROJECT_NOT_FOUND", "Proyecto no encontrado.");

    const limits = getJobLimits("site_discovery");
    const idempotencyKey = createIdempotencyKey({
        projectId,
        type: "site_discovery",
        url: project.url,
        now,
        windowMs: limits.idempotencyWindowMs,
    });
    const existing = await SiteAuditRun.findOne({ projectId, idempotencyKey });
    if (existing) {
        const existingJob = await Job.findOne({ siteAuditRunId: existing._id, type: "site_discovery" });
        return { run: existing, job: existingJob, reused: true };
    }

    const activeRun = await SiteAuditRun.findOne({ projectId, activeProjectSlot: "active" }).select("_id");
    if (activeRun) throw new SiteAuditRequestError(409, "SITE_AUDIT_RUNNING", "Ya hay una auditoría de sitio en curso.", { runId: activeRun._id });

    let run;
    try {
        run = await SiteAuditRun.create({ userId, projectId, rootUrl: project.url, idempotencyKey, status: "queued" });
        const job = await Job.create({
            type: "site_discovery",
            userId,
            projectId,
            siteAuditRunId: run._id,
            payload: { url: project.url },
            idempotencyKey: crypto.createHash("sha256").update(`site-discovery:${run._id}`).digest("hex"),
            maxAttempts: limits.maxAttempts,
            stage: "queued",
            progress: { current: 0, total: 1, message: "En cola" },
            nextRunAt: now,
            activeProjectSlot: "",
        });
        return { run, job, reused: false };
    } catch (error) {
        if (run) await run.deleteOne().catch(() => undefined);
        if (error?.code === 11000) {
            const running = await SiteAuditRun.findOne({ projectId, activeProjectSlot: "active" }).select("_id");
            throw new SiteAuditRequestError(409, "SITE_AUDIT_RUNNING", "Ya hay una auditoría de sitio en curso.", { runId: running?._id });
        }
        throw error;
    }
};

export const refreshSiteAuditRun = async (siteAuditRunId) => {
    if (!siteAuditRunId) return null;
    const [queued, auditing, completed, failed] = await Promise.all([
        CrawlPage.countDocuments({ siteAuditRunId, status: "queued" }),
        CrawlPage.countDocuments({ siteAuditRunId, status: "auditing" }),
        CrawlPage.countDocuments({ siteAuditRunId, status: "completed" }),
        CrawlPage.countDocuments({ siteAuditRunId, status: "failed" }),
    ]);
    const run = await SiteAuditRun.findById(siteAuditRunId);
    if (!run) return null;
    if (run.status === "cancelled") return run;
    run.pagesAudited = completed;
    run.pagesFailed = failed;
    if (run.pagesSelected > 0 && queued + auditing === 0) {
        run.status = "completed";
        run.completedAt = new Date();
        run.capturedAt = run.completedAt;
        run.activeProjectSlot = undefined;
    }
    await run.save();
    return run;
};

export const cancelSiteAuditRun = async ({ userId, runId }) => {
    if (!mongoose.isValidObjectId(runId)) throw new SiteAuditRequestError(404, "SITE_AUDIT_NOT_FOUND", "Auditoría de sitio no encontrada.");
    const run = await SiteAuditRun.findOne({ _id: runId, userId });
    if (!run) throw new SiteAuditRequestError(404, "SITE_AUDIT_NOT_FOUND", "Auditoría de sitio no encontrada.");
    if (!["queued", "discovering", "running"].includes(run.status)) {
        throw new SiteAuditRequestError(409, "SITE_AUDIT_NOT_CANCELLABLE", "Esta auditoría ya terminó y no se puede cancelar.");
    }

    const now = new Date();
    await Promise.all([
        Job.updateMany(
            { siteAuditRunId: run._id, status: { $in: ["queued", "running"] } },
            { $set: { status: "cancelled", stage: "cancelled", completedAt: now, safeError: "Auditoría cancelada por el usuario.", "progress.message": "Cancelada" }, $unset: { lockedAt: "", leaseExpiresAt: "", activeProjectSlot: "" } },
        ),
        CrawlPage.updateMany(
            { siteAuditRunId: run._id, status: { $in: ["queued", "auditing"] } },
            { $set: { status: "cancelled", exclusionReason: "Auditoría cancelada por el usuario.", capturedAt: now } },
        ),
    ]);
    run.status = "cancelled";
    run.safeError = "Auditoría cancelada por el usuario.";
    run.completedAt = now;
    run.activeProjectSlot = undefined;
    await run.save();
    return run;
};

export const markSiteAuditPageFailed = async (job) => {
    if (!job.siteAuditRunId) return;
    await CrawlPage.updateOne({ siteAuditRunId: job.siteAuditRunId, pageAuditJobId: job._id }, { $set: { status: "failed", capturedAt: new Date() } });
    await refreshSiteAuditRun(job.siteAuditRunId);
};

export const markSiteAuditRunFailed = async (job) => {
    if (!job.siteAuditRunId) return;
    await SiteAuditRun.updateOne(
        { _id: job.siteAuditRunId },
        {
            $set: {
                status: "failed",
                safeError: "No pudimos descubrir las páginas del sitio. Intentá nuevamente más tarde.",
                completedAt: new Date(),
            },
            $unset: { activeProjectSlot: "" },
        },
    );
};
