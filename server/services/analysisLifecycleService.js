const transitions = {
    queued: new Set(["running", "failed"]),
    running: new Set(["completed", "failed"]),
    completed: new Set(),
    failed: new Set(),
};

export const transitionAnalysis = (analysis, nextStatus, now = new Date()) => {
    const allowed = transitions[analysis.status];
    if (!allowed || !allowed.has(nextStatus)) {
        throw new Error(`Invalid analysis status transition: ${analysis.status} -> ${nextStatus}`);
    }

    analysis.status = nextStatus;
    if (nextStatus === "running") analysis.startedAt = now;
    if (nextStatus === "completed" || nextStatus === "failed") analysis.completedAt = now;

    return analysis;
};
