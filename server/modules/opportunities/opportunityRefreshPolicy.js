// Opportunities are recalculated only after jobs that persist new evidence.
// This keeps the automatic flow useful without fabricating recommendations.
const EVIDENCE_JOB_TYPES = new Set(["rank_check", "gsc_sync"]);

export const shouldRefreshOpportunitiesForJob = (jobType) => EVIDENCE_JOB_TYPES.has(jobType);
