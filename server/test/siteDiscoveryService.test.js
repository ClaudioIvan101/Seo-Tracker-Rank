import assert from "node:assert/strict";
import test from "node:test";
import { discoverSitePages, extractSitemapUrls, isAllowedByRobots, normalizeSiteUrl, parseSitemap } from "../modules/site-audits/siteDiscoveryService.js";

test("normalizes URLs and reads sitemap locations from robots.txt", () => {
    const root = "https://example.com/";
    assert.equal(normalizeSiteUrl("/docs#intro", root), "https://example.com/docs");
    assert.deepEqual(extractSitemapUrls("Sitemap: /sitemap.xml\nSitemap: https://external.example/map.xml", root), ["https://example.com/sitemap.xml"]);
});

test("applies longest robots rules while allowing explicit exceptions", () => {
    const robots = "User-agent: *\nDisallow: /private\nAllow: /private/public";
    assert.equal(isAllowedByRobots("https://example.com/private/report", robots), false);
    assert.equal(isAllowedByRobots("https://example.com/private/public/page", robots), true);
});

test("discovers same-origin sitemap and homepage links while recording robots exclusions", async () => {
    const root = "https://example.com/";
    const responses = new Map([
        ["https://example.com/robots.txt", "User-agent: *\nDisallow: /private\nSitemap: https://example.com/sitemap.xml"],
        ["https://example.com/sitemap.xml", "<urlset><url><loc>https://example.com/about</loc></url><url><loc>https://example.com/private</loc></url></urlset>"],
        [root, '<a href="/blog">Blog</a><a href="https://other.example/nope">External</a>'],
    ]);
    const fetchImpl = async (url) => new Response(responses.get(url) || "", { status: responses.has(url) ? 200 : 404 });
    const result = await discoverSitePages({ rootUrl: root, fetchImpl, maxPages: 10 });

    assert.equal(parseSitemap("<sitemapindex><sitemap><loc>https://example.com/a.xml</loc></sitemap></sitemapindex>").isIndex, true);
    assert.deepEqual(result.selected.map((page) => page.url), [root, "https://example.com/about", "https://example.com/blog"]);
    assert.deepEqual(result.excluded.map((page) => page.url), ["https://example.com/private"]);
});
