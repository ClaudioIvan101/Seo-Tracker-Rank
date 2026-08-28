import assert from "node:assert/strict";
import test from "node:test";
import { evaluateAuditRules } from "../services/auditRulesService.js";

const completeSnapshot = {
    url: "https://example.com/",
    finalUrl: "https://example.com/",
    httpStatus: 200,
    contentType: "text/html; charset=utf-8",
    loadTime: 1200,
    pageSize: 120 * 1024,
    metaData: {
        title: "Página de ejemplo para una auditoría técnica",
        description: "Una descripción suficientemente extensa para cumplir el umbral documentado de esta auditoría SEO.",
        canonicalUrl: "https://example.com",
        robots: "index,follow",
        viewport: "width=device-width, initial-scale=1",
    },
    headings: { h1: 1 },
    images: { total: 2, missingAlt: 0 },
};

test("returns a perfect deterministic score for a conforming snapshot", () => {
    const result = evaluateAuditRules(completeSnapshot);

    assert.equal(result.overallScore, 100);
    assert.deepEqual(result.categories, { seo: 100, performance: 100, accessibility: 100, bestPractices: 100 });
    assert.deepEqual(result.issues, []);
    assert.deepEqual(result.issueSummary, { critical: 0, warning: 0, info: 0 });
});

test("reports deterministic failures with codes, evidence and expected severity", () => {
    const result = evaluateAuditRules({
        url: "https://example.com/",
        finalUrl: "http://example.com/about/",
        httpStatus: 404,
        contentType: "application/json",
        loadTime: 7001,
        pageSize: 2 * 1024 * 1024,
        metaData: {
            title: "",
            description: "Corta",
            canonicalUrl: "https://example.com/otra-pagina",
            robots: "noindex,follow",
            viewport: "",
        },
        headings: { h1: 2 },
        images: { total: 3, missingAlt: 1 },
    });

    assert.equal(result.overallScore, 25);
    assert.deepEqual(result.categories, { seo: 36, performance: 0, accessibility: 0, bestPractices: 0 });
    assert.equal(result.issueSummary.critical, 1);
    assert.equal(result.issueSummary.warning, 9);
    assert.equal(result.issueSummary.info, 2);
    assert.deepEqual(result.issues.map((issue) => issue.code), [
        "title_present",
        "description_length",
        "canonical_matches_final_url",
        "robots_indexable",
        "single_h1",
        "images_have_alt",
        "viewport_present",
        "observed_load_time",
        "rendered_document_size",
        "http_success",
        "https_final_url",
        "html_content_type",
    ]);
    assert.equal(result.issues.find((issue) => issue.code === "http_success")?.severity, "critical");
    assert.equal(result.issues.find((issue) => issue.code === "single_h1")?.evidence, "2 H1");
});

test("treats trailing slash canonical URLs as the same page", () => {
    const result = evaluateAuditRules({
        ...completeSnapshot,
        finalUrl: "https://example.com/products/",
        metaData: { ...completeSnapshot.metaData, canonicalUrl: "https://example.com/products" },
    });

    assert.equal(result.categories.seo, 100);
    assert.equal(result.issues.some((issue) => issue.code === "canonical_matches_final_url"), false);
});
