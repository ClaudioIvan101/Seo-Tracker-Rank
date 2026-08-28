import test from "node:test";
import assert from "node:assert/strict";
import { decryptGoogleToken, encryptGoogleToken, propertyCoversProject } from "../services/googleSearchConsoleService.js";
import { toGscMetricDocuments } from "../services/gscMetricService.js";

test("encrypts Google refresh tokens and limits URL-prefix properties correctly", () => {
    process.env.GOOGLE_TOKEN_ENCRYPTION_KEY = "test-only-encryption-key";
    assert.equal(decryptGoogleToken(encryptGoogleToken("refresh-secret")), "refresh-secret");
    assert.equal(propertyCoversProject("sc-domain:example.com", "https://www.example.com/path"), true);
    assert.equal(propertyCoversProject("https://example.com/blog/", "https://example.com/shop/"), false);
});

test("maps Search Console rows to explicit dimension fields", () => {
    const [entry] = toGscMetricDocuments({
        kind: "query_page",
        base: { userId: "user", projectId: "project", syncRunId: "run" },
        rows: [{ keys: ["seo audit", "https://example.com/audit"], clicks: 4, impressions: 80, ctr: 0.05, position: 9.5 }],
    });
    assert.deepEqual(entry, { userId: "user", projectId: "project", syncRunId: "run", kind: "query_page", query: "seo audit", page: "https://example.com/audit", clicks: 4, impressions: 80, ctr: 0.05, position: 9.5 });
});
