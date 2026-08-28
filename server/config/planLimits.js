export const JOB_LIMITS = {
    page_audit: {
        maxAttempts: 3,
        leaseMs: 55_000,
        idempotencyWindowMs: 15 * 60_000,
    },
    site_discovery: {
        maxAttempts: 3,
        leaseMs: 55_000,
        idempotencyWindowMs: 24 * 60 * 60_000,
        maxPages: { free: 25, pro: 100 },
    },
    rank_check: {
        maxAttempts: 3,
        leaseMs: 55_000,
        idempotencyWindowMs: 30 * 60_000,
        maxKeywords: { free: 10, pro: 30 },
    },
    gsc_sync: {
        maxAttempts: 3,
        leaseMs: 55_000,
        idempotencyWindowMs: 30 * 60_000,
    },
    ai_visibility_run: {
        maxAttempts: 3,
        leaseMs: 55_000,
        idempotencyWindowMs: 15 * 60_000,
        maxPrompts: { free: 5, pro: 15 },
        maxProviderExecutionsPerMonth: { free: 6, pro: 60 },
    },
    ai_provider_query: {
        maxAttempts: 2,
        leaseMs: 55_000,
    },
};

export const getJobLimits = (type) => JOB_LIMITS[type];
