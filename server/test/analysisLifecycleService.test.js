import assert from "node:assert/strict";
import test from "node:test";
import { transitionAnalysis } from "../services/analysisLifecycleService.js";

test("moves an analysis through the valid lifecycle and records timestamps", () => {
    const analysis = { status: "queued", startedAt: null, completedAt: null };
    const startedAt = new Date("2026-08-27T12:00:00.000Z");
    const completedAt = new Date("2026-08-27T12:01:00.000Z");

    transitionAnalysis(analysis, "running", startedAt);
    transitionAnalysis(analysis, "completed", completedAt);

    assert.equal(analysis.status, "completed");
    assert.equal(analysis.startedAt, startedAt);
    assert.equal(analysis.completedAt, completedAt);
});

test("rejects invalid analysis lifecycle transitions", () => {
    assert.throws(
        () => transitionAnalysis({ status: "queued" }, "completed"),
        /Invalid analysis status transition/,
    );
});
