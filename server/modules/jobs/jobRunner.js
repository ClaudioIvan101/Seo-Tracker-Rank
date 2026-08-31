import Job from "../../models/Job.js";
import { getJobLimits } from "../../config/planLimits.js";
import { runPageAuditJob } from "../audits/pageAuditJobHandler.js";
import { runSiteDiscoveryJob } from "../site-audits/siteAuditJobHandler.js";
import { markSiteAuditPageFailed, markSiteAuditRunFailed } from "../site-audits/siteAuditService.js";
import { runRankingJob } from "../rankings/rankingJobHandler.js";
import { runGscSyncJob } from "../google-search-console/gscJobHandler.js";
import { markGscRunFailed } from "../google-search-console/gscService.js";
import { runAiProviderJob, runAiVisibilityRunJob } from "../ai-visibility/aiVisibilityJobHandler.js";
import { markAiProviderResultFailed, markAiVisibilityRunFailed } from "../ai-visibility/aiVisibilityService.js";
import { evaluateOpportunitiesForProject } from "../opportunities/opportunityEvaluationService.js";
import { shouldRefreshOpportunitiesForJob } from "../opportunities/opportunityRefreshPolicy.js";
import { retryDelayMs } from "./jobLifecycleService.js";

const handlers = { page_audit: runPageAuditJob, site_discovery: runSiteDiscoveryJob, rank_check: runRankingJob, gsc_sync: runGscSyncJob, ai_visibility_run: runAiVisibilityRunJob, ai_provider_query: runAiProviderJob };
const SAFE_FAILURE_MESSAGE = "No pudimos completar la auditoría. Intentá reintentarlo más tarde.";
const JOB_LEASE_MS = 90_000;

const clearLease = { lockedAt: "", leaseExpiresAt: "" };
const releaseActiveSlot = { ...clearLease, activeProjectSlot: "" };

const refreshEvidenceOpportunities = async (job) => {
    if (!shouldRefreshOpportunitiesForJob(job.type)) return;

    try {
        await evaluateOpportunitiesForProject({ userId: job.userId, projectId: job.projectId });
    } catch (error) {
        // The ranking or GSC data is already persisted. Keep the completed job
        // successful and allow the manual action to retry the derived view.
        console.error("Opportunity refresh after evidence job failed", {
            jobId: job._id.toString(),
            type: job.type,
            message: error.message,
        });
    }
};

export const updateJobProgress = async (job, { stage, current, total, message }) => {
    job.stage = stage;
    job.progress = { current, total, message };
    await job.save();
};

export const recoverExpiredJobs = async (now = new Date()) => {
    await Job.updateMany(
        { status: "running", leaseExpiresAt: { $lte: now }, $expr: { $lt: ["$attempts", "$maxAttempts"] } },
        {
            $set: { status: "queued", stage: "queued", nextRunAt: now, "progress.message": "Reanudando trabajo" },
            $unset: clearLease,
        },
    );
    await Job.updateMany(
        { status: "running", leaseExpiresAt: { $lte: now }, $expr: { $gte: ["$attempts", "$maxAttempts"] } },
        {
            $set: { status: "failed", stage: "failed", completedAt: now, safeError: SAFE_FAILURE_MESSAGE },
            $unset: releaseActiveSlot,
        },
    );
};

export const claimNextJob = async (now = new Date()) => Job.findOneAndUpdate(
    {
        status: "queued",
        nextRunAt: { $lte: now },
        $expr: { $lt: ["$attempts", "$maxAttempts"] },
    },
    {
        $set: {
            status: "running",
            stage: "starting",
            lockedAt: now,
            leaseExpiresAt: new Date(now.getTime() + JOB_LEASE_MS),
            startedAt: now,
            "progress.message": "Iniciando auditoría",
        },
        $inc: { attempts: 1 },
    },
    { sort: { nextRunAt: 1, createdAt: 1 }, returnDocument: 'after' },
);


const finishJob = async (job, now = new Date()) => Job.updateOne(
    { _id: job._id, status: "running" },
    {
        $set: { status: "completed", stage: "completed", completedAt: now, "progress.current": job.progress?.total || 1, "progress.total": job.progress?.total || 1, "progress.message": "Trabajo listo" },
        $unset: releaseActiveSlot,
    },
);

const handleFailure = async (job, error, now = new Date()) => {
    const willRetry = job.attempts < job.maxAttempts;
    const technicalError = String(error?.message || "Unknown job failure").slice(0, 500);
    const update = willRetry
        ? {
            $set: {
                status: "queued",
                stage: "queued",
                nextRunAt: new Date(now.getTime() + retryDelayMs(job.attempts)),
                safeError: "",
                technicalError,
                "progress.message": "Reintentaremos la auditoría automáticamente",
            },
            $unset: clearLease,
        }
        : {
            $set: { status: "failed", stage: "failed", completedAt: now, safeError: SAFE_FAILURE_MESSAGE, technicalError, "progress.message": "No se pudo completar la auditoría" },
            $unset: releaseActiveSlot,
        };
    await Job.updateOne({ _id: job._id, status: "running" }, update);
    if (!willRetry && job.type === "page_audit") await markSiteAuditPageFailed(job);
    if (!willRetry && job.type === "site_discovery") await markSiteAuditRunFailed(job);
    if (!willRetry && job.type === "gsc_sync") await markGscRunFailed(job);
    if (!willRetry && job.type === "ai_provider_query") await markAiProviderResultFailed(job);
    if (!willRetry && job.type === "ai_visibility_run") await markAiVisibilityRunFailed(job);
    return willRetry;
};

export const runOneJob = async () => {
    const now = new Date();
    await recoverExpiredJobs(now);
    const job = await claimNextJob(now);
    if (!job) return null;

    try {
        await handlers[job.type]({ job, updateProgress: updateJobProgress });
        await finishJob(job);
        await refreshEvidenceOpportunities(job);
        if (job.siteAuditRunId || job.type === "ai_visibility_run" || job.payload?.aiVisibilityRunId) dispatchNextJob();
        return { jobId: job._id, status: "completed" };
    } catch (error) {
        console.error("Job execution failed", { jobId: job._id.toString(), type: job.type, message: error.message });
        const willRetry = await handleFailure(job, error);
        if (willRetry && (job.siteAuditRunId || job.type === "ai_visibility_run" || job.payload?.aiVisibilityRunId)) dispatchNextJob();
        return { jobId: job._id, status: "failed" };
    }
};

export const dispatchNextJob = () => {
    // Cron remains the durable path. This is intentionally best-effort so a
    // warm function can start work immediately without making the API result
    // depend on a background promise.
    void runOneJob().catch((error) => console.error("Immediate job dispatch failed:", error.message));
};
