import assert from "node:assert/strict";
import test from "node:test";
import { mapPageSpeedResult } from "../services/pageSpeedService.js";

test("maps PageSpeed fields without treating missing CrUX data as a score", () => {
    const result = mapPageSpeedResult({
        id: "https://example.com/",
        lighthouseResult: {
            finalUrl: "https://example.com/",
            fetchTime: "2026-08-28T12:00:00.000Z",
            configSettings: { emulatedFormFactor: "mobile" },
            categories: { performance: { score: 0.86 }, seo: { score: 1 }, accessibility: { score: 0.9 }, "best-practices": { score: 0.7 } },
            audits: { "largest-contentful-paint": { numericValue: 2300, displayValue: "2.3 s" }, "interaction-to-next-paint": { numericValue: 180, displayValue: "180 ms" }, "cumulative-layout-shift": { numericValue: 0.04, displayValue: "0.04" } },
        },
    });

    assert.equal(result.lighthouse.scores.performance, 86);
    assert.equal(result.lighthouse.metrics.inp.displayValue, "180 ms");
    assert.equal(result.fieldData, null);
    assert.equal(result.status, "available");
});
