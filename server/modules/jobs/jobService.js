import crypto from "node:crypto";

export const ACTIVE_JOB_STATUSES = ["queued", "running"];

// Site crawls, ranking checks and AI jobs may run alongside a one-page audit.
// Only another standalone page audit occupies this lane.
export const activeStandalonePageAuditQuery = (projectId) => ({
    projectId,
    type: "page_audit",
    status: { $in: ACTIVE_JOB_STATUSES },
    activeProjectSlot: "active",
});

export const canonicalizeAuditUrl = (value) => {
    const url = new URL(value.startsWith("http") ? value : `https://${value}`);
    if (!/^https?:$/.test(url.protocol)) throw new Error("URL protocol is not supported");
    url.hash = "";
    return url.toString();
};

export const getDomainFromUrl = (url) => new URL(url).hostname.replace(/^www\./i, "").toLowerCase();

export const createIdempotencyKey = ({ projectId, type, url, now = new Date(), windowMs }) => {
    const bucket = Math.floor(now.getTime() / windowMs);
    return crypto.createHash("sha256").update(`${projectId}:${type}:${url}:${bucket}`).digest("hex");
};

export const toJobResponse = (job) => ({
    id: job._id,
    type: job.type,
    status: job.status,
    stage: job.stage,
    progress: job.progress,
    attempts: job.attempts,
    maxAttempts: job.maxAttempts,
    createdAt: job.createdAt,
    startedAt: job.startedAt,
    completedAt: job.completedAt,
    nextRunAt: job.nextRunAt,
    error: job.safeError || null,
});
