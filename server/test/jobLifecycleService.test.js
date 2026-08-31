import assert from "node:assert/strict";
import test from "node:test";
import { canRetryJob, retryDelayMs, transitionJob } from "../modules/jobs/jobLifecycleService.js";
import { activeStandalonePageAuditQuery, canonicalizeAuditUrl, createIdempotencyKey } from "../modules/jobs/jobService.js";

test("moves a job through queued, running and completed states", () => {
    const job = { status: "queued", startedAt: null, completedAt: null };
    const startedAt = new Date("2026-08-28T12:00:00.000Z");
    const completedAt = new Date("2026-08-28T12:01:00.000Z");

    transitionJob(job, "running", startedAt);
    transitionJob(job, "completed", completedAt);

    assert.equal(job.status, "completed");
    assert.equal(job.startedAt, startedAt);
    assert.equal(job.completedAt, completedAt);
});

test("rejects invalid terminal transitions and calculates bounded retries", () => {
    assert.throws(() => transitionJob({ status: "completed" }, "queued"), /Invalid job status transition/);
    assert.equal(retryDelayMs(1), 60_000);
    assert.equal(retryDelayMs(5), 15 * 60_000);
    assert.equal(canRetryJob({ status: "failed", attempts: 2, maxAttempts: 3 }), true);
    assert.equal(canRetryJob({ status: "failed", attempts: 3, maxAttempts: 3 }), false);
});

test("canonicalizes a page URL and uses a stable idempotency key per time window", () => {
    const url = canonicalizeAuditUrl("https://example.com/docs#section");
    const now = new Date("2026-08-28T12:00:00.000Z");
    const base = { projectId: "project-1", type: "page_audit", url, windowMs: 15 * 60_000 };

    assert.equal(url, "https://example.com/docs");
    assert.equal(createIdempotencyKey({ ...base, now }), createIdempotencyKey({ ...base, now: new Date("2026-08-28T12:14:59.000Z") }));
    assert.notEqual(createIdempotencyKey({ ...base, now }), createIdempotencyKey({ ...base, now: new Date("2026-08-28T12:15:00.000Z") }));
});

test("only a standalone page audit blocks another standalone page audit", () => {
    const query = activeStandalonePageAuditQuery("project-1");

    assert.equal(query.type, "page_audit");
    assert.equal(query.activeProjectSlot, "active");
    assert.deepEqual(query.status.$in, ["queued", "running"]);
});
