import test from "node:test";
import assert from "node:assert/strict";
import { parseRankingResponse } from "../services/dataForSeoService.js";

test("extracts an owned organic result without matching a similarly named domain", () => {
    const ranking = parseRankingResponse({
        targetDomain: "example.com",
        body: { tasks: [{ status_code: 20000, cost: 0.002, result: [{ items: [
            { type: "organic", rank_absolute: 2, url: "https://notexample.com/" },
            { type: "organic", rank_absolute: 7, url: "https://www.example.com/page", title: "Example" },
        ] }] }] },
    });
    assert.equal(ranking.position, 7);
    assert.equal(ranking.resultDomain, "example.com");
    assert.equal(ranking.resultTitle, "Example");
});

test("returns a null position when the target is outside the inspected result set", () => {
    const ranking = parseRankingResponse({ targetDomain: "example.com", body: { tasks: [{ status_code: 20000, result: [{ items: [] }] }] } });
    assert.equal(ranking.position, null);
    assert.equal(ranking.resultUrl, "");
});
