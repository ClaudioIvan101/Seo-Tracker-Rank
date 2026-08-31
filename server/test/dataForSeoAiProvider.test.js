import test from "node:test";
import assert from "node:assert/strict";
import { parseAiOverviewResponse } from "../services/dataForSeoService.js";
import { configuredProviders } from "../services/aiProviders/providerContract.js";
import { getDataForSeoLocationName } from "../services/dataForSeoLocationService.js";

test("parses AI overview item with markdown text, citations and reported cost", () => {
    const parsed = parseAiOverviewResponse({
        body: {
            tasks: [{
                id: "task-12345",
                status_code: 20000,
                cost: 0.0035,
                result: [{
                    items: [
                        {
                            type: "ai_overview",
                            as_markdown: "Las mejores herramientas SEO son Rankora y Semrush para análisis técnico.",
                            items: [
                                { url: "https://www.rankora.app/blog", title: "Rankora Blog", domain: "rankora.app" },
                                { url: "https://semrush.com/features", title: "Semrush Features", domain: "semrush.com" },
                            ],
                        },
                        {
                            type: "organic",
                            url: "https://example.com/other",
                            title: "Other SEO tool",
                        },
                    ],
                }],
            }],
        },
    });

    assert.equal(parsed.providerRequestId, "task-12345");
    assert.equal(parsed.model, "google-ai-overview");
    assert.match(parsed.text, /Rankora y Semrush/);
    assert.equal(parsed.citations.length, 2);
    assert.equal(parsed.citations[0].domain, "rankora.app");
    assert.equal(parsed.citations[1].domain, "semrush.com");
    assert.equal(parsed.usage.cost, 0.0035);
});

test("falls back to organic snippets and sources when no ai_overview item exists", () => {
    const parsed = parseAiOverviewResponse({
        body: {
            tasks: [{
                id: "task-67890",
                status_code: 20000,
                cost: 0.002,
                result: [{
                    items: [
                        {
                            type: "organic",
                            title: "Mejor Software SEO",
                            description: "Rankora es la plataforma ideal para rank tracking y auditoría técnica.",
                            url: "https://www.rankora.app/",
                        },
                        {
                            type: "organic",
                            title: "Alternativas a Semrush",
                            description: "Comparativa entre herramientas del mercado.",
                            url: "https://capterra.com/compare",
                        },
                    ],
                }],
            }],
        },
    });

    assert.equal(parsed.providerRequestId, "task-67890");
    assert.equal(parsed.model, "google-serp-ai");
    assert.match(parsed.text, /Rankora es la plataforma/);
    assert.equal(parsed.citations.length, 2);
    assert.equal(parsed.citations[0].domain, "rankora.app");
    assert.equal(parsed.citations[1].domain, "capterra.com");
    assert.equal(parsed.usage.cost, 0.002);
});

test("throws error when DataForSEO task status is not 20000", () => {
    assert.throws(
        () => parseAiOverviewResponse({
            body: {
                tasks: [{
                    status_code: 40101,
                    status_message: "Invalid credentials",
                }],
            },
        }),
        /Invalid credentials/,
    );
});

test("configuredProviders identifies DataForSEO when login and password are set", () => {
    process.env.DATAFORSEO_LOGIN = "test-login";
    process.env.DATAFORSEO_PASSWORD = "test-password";
    delete process.env.OPENAI_API_KEY;
    delete process.env.GEMINI_API_KEY;
    delete process.env.PERPLEXITY_API_KEY;

    const available = configuredProviders();
    assert.ok(available.includes("dataforseo_ai_overview"));
    assert.ok(!available.includes("google_ai_overview"));
    assert.ok(!available.includes("openai"));
});

test("maps the project's ISO country code to a valid DataForSEO location name", () => {
    assert.equal(getDataForSeoLocationName("AR"), "Argentina");
    assert.equal(getDataForSeoLocationName("us"), "United States");
    assert.equal(getDataForSeoLocationName("BR"), "");
});
