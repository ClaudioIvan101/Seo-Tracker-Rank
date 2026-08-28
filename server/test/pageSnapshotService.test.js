import assert from "node:assert/strict";
import test from "node:test";
import { normalizePageSnapshot } from "../services/pageSnapshotService.js";

test("normalizes a complete single-page technical snapshot", () => {
    const snapshot = normalizePageSnapshot({
        requestedUrl: "https://example.com",
        finalUrl: "https://www.example.com/home",
        httpStatus: 200,
        contentType: "text/html; charset=utf-8",
        loadTime: 1234.4,
        rawSnapshot: {
            metaData: { title: "  Example  ", robots: "index,follow" },
            headings: { h1: 1, h2: 2, h1Texts: [" Main heading ", ""] },
            links: { internal: 4, external: 2, total: 6 },
            images: { total: 3, missingAlt: 1 },
            wordCount: 245,
            pageSize: 10240,
        },
    });

    assert.equal(snapshot.url, "https://example.com");
    assert.equal(snapshot.finalUrl, "https://www.example.com/home");
    assert.equal(snapshot.httpStatus, 200);
    assert.equal(snapshot.loadTime, 1234);
    assert.equal(snapshot.metaData.title, "Example");
    assert.deepEqual(snapshot.headings.h1Texts, ["Main heading"]);
    assert.deepEqual(snapshot.links, { internal: 4, external: 2, total: 6 });
    assert.deepEqual(snapshot.images, { total: 3, missingAlt: 1, withAlt: 2 });
});

test("provides safe zero values when optional page data is missing", () => {
    const snapshot = normalizePageSnapshot({
        requestedUrl: "https://example.com/not-found",
        finalUrl: "",
        httpStatus: "404",
        rawSnapshot: {
            headings: { h1: -1 },
            links: { internal: 2, external: 1, total: 1 },
            images: { total: 1, missingAlt: 4 },
        },
    });

    assert.equal(snapshot.finalUrl, "https://example.com/not-found");
    assert.equal(snapshot.httpStatus, 404);
    assert.equal(snapshot.headings.h1, 0);
    assert.deepEqual(snapshot.links, { internal: 2, external: 1, total: 3 });
    assert.deepEqual(snapshot.images, { total: 1, missingAlt: 1, withAlt: 0 });
    assert.equal(snapshot.metaData.description, "");
});
