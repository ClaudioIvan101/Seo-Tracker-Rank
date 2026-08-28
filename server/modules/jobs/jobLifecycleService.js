const transitions = {
    queued: new Set(["running", "failed"]),
    running: new Set(["queued", "completed", "failed"]),
    failed: new Set(["queued"]),
    completed: new Set(),
};

export const transitionJob = (job, nextStatus, now = new Date()) => {
    if (!transitions[job.status]?.has(nextStatus)) {
        throw new Error(`Invalid job status transition: ${job.status} -> ${nextStatus}`);
    }

    job.status = nextStatus;
    if (nextStatus === "running" && !job.startedAt) job.startedAt = now;
    if (nextStatus === "completed" || nextStatus === "failed") job.completedAt = now;
    return job;
};

export const retryDelayMs = (attempts) => Math.min(15 * 60_000, 60_000 * (2 ** Math.max(0, attempts - 1)));

export const canRetryJob = (job) => job.status === "failed" && job.attempts < job.maxAttempts;
