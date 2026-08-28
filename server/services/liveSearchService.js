import { chromium } from "playwright-core";
import Browserbase from "@browserbasehq/sdk";

let bb;
const getBrowserbase = () => {
    if (!bb && process.env.BROWSERBASE_API_KEY) {
        bb = new Browserbase({
            apiKey: process.env.BROWSERBASE_API_KEY,
        });
    }
    return bb;
};

const normalizeHost = (value = "") => value.replace(/^www\./i, "").toLowerCase();

export async function fetchLiveSearchRankings({ keyword, targetDomain, location = "ar" }) {
    console.log(`[LiveSearchService] Executing live SERP query for keyword: "${keyword}", targetDomain: "${targetDomain}"`);
    let browser;
    try {
        const client = getBrowserbase();
        if (!client) throw new Error("Browserbase is not configured");

        const session = await client.sessions.create({ browserSettings: { blockAds: true } });
        browser = await chromium.connectOverCDP(session.connectUrl);
        const page = browser.contexts()[0].pages()[0];
        page.setDefaultNavigationTimeout(25000);

        const searchUrl = `https://duckduckgo.com/?q=${encodeURIComponent(keyword)}&kl=ar-es`;
        await page.goto(searchUrl, { waitUntil: "domcontentloaded", timeout: 20000 });
        await page.waitForTimeout(2000);

        const results = await page.evaluate(() => {
            const items = [];
            const searchResults = document.querySelectorAll("article[data-testid='result'], li[data-layout='organic']");
            
            for (const el of searchResults) {
                const titleEl = el.querySelector("h2 a, a[data-testid='result-title-a']");
                const linkEl = el.querySelector("a[data-testid='result-extras-url-link'], a[href^='http']");
                const snippetEl = el.querySelector("div[data-result='snippet'], div[data-testid='result-snippet']");

                const href = titleEl?.href || linkEl?.href;
                const title = titleEl?.innerText?.trim();

                if (title && href && !href.includes("duckduckgo.com")) {
                    try {
                        const urlObj = new URL(href);
                        const domain = urlObj.hostname.replace(/^www\./i, "").toLowerCase();
                        if (!items.some(i => i.url === href)) {
                            items.push({
                                title,
                                url: href,
                                domain,
                                description: snippetEl ? snippetEl.innerText.trim() : "",
                            });
                        }
                    } catch {}
                }
            }
            return items.slice(0, 10).map((item, idx) => ({ position: idx + 1, ...item }));
        });

        const targetNorm = normalizeHost(targetDomain);
        const match = results.find(r => r.domain === targetNorm || (r.url && normalizeHost(new URL(r.url).hostname) === targetNorm));

        console.log(`[LiveSearchService] Completed: found ${results.length} leaders, match=${match ? match.position : "outside top 10"}`);

        return {
            position: match ? match.position : null,
            resultUrl: match ? match.url : "",
            resultTitle: match ? match.title : "",
            resultDomain: match ? match.domain : "",
            resultType: "organic",
            topLeaders: results,
            source: "google_direct",
            providerCost: 0,
        };
    } catch (err) {
        console.error("[LiveSearchService] Live search error:", err.message);
        throw err;
    } finally {
        if (browser) await browser.close().catch(() => {});
    }
}
