import { chromium } from "playwright-core";
import Browserbase from "@browserbasehq/sdk";


let bb;
const getBrowserbase = () => {
    if (!bb) {
        bb = new Browserbase({
            apiKey: process.env.BROWSERBASE_API_KEY,
        });
    }
    return bb;
};

// search Google for keyword and extract ranking results for a target domain/
export async function rankTracker(keyword, targetDomain) {
    let browser;
    try {
        const client = getBrowserbase();
        // 1. Initialize Browserbase Session and Connect Playwright
        const session = await client.sessions.create({
            browserSettings: { blockAds: true }
        });
        browser = await chromium.connectOverCDP(session.connectUrl);
        const page = browser.contexts()[0].pages()[0];
        page.setDefaultNavigationTimeout(30000);

        // 2. Initial Google Visit 
        await page.goto("https://google.com", { waitUntil: 'domcontentloaded', timeout: 25000 });
        try {
            const btn = await page.$('button[id="L2AGLb"], form [action*="consent"] button[type="button"]');
            if (btn) {
                await btn.click();
                await page.waitForTimeout(1000);
            }
        } catch (error) {
            console.log("Consent button check:", error.message);
        }

        let found = null;
        const allResults = [];
        const cleanTarget = targetDomain.replace(/^www\./, '').toLowerCase();

        // 3. Search Loop: Iterate through up to 5 pages of Google results
        for (let gPage = 0; gPage < 5; gPage++) {
            const searchUrl = `https://www.google.com/search?q=${encodeURIComponent(keyword)}&start=${gPage * 10}&num=10&hl=en&gl=us`;
            await page.goto(searchUrl, { waitUntil: "domcontentloaded", timeout: 25000 });

            // 4. Page Extraction: Retry up to 3 times if results are missing
            let pageResults = [];
            for (let retry = 0; retry < 3; retry++) {
                try {
                    await page.waitForSelector('h3, #search, #rso', { timeout: 6000 });
                    await page.waitForTimeout(1000);

                    pageResults = await page.evaluate(() =>
                        Array.from(document.querySelectorAll("h3")).map((h3) => {
                            let a = h3.closest('a');
                            if (!a) {
                                let p = h3.parentElement;
                                for (let i = 0; i < 5 && p; i++, p = p.parentElement) {
                                    if (p.tagName === "A") {
                                        a = p;
                                        break;
                                    }
                                    const sub = p.querySelector("a[href]");
                                    if (sub && sub.contains(h3)) {
                                        a = sub;
                                        break;
                                    }
                                }
                            }
                            if (!a || !a.href || !a.href.startsWith("http") || a.href.includes('google.')) return null;
                            let s = "";
                            let c = a.parentElement;
                            for (let j = 0; j < 6 && c; j++, c = c.parentElement) {
                                const txt = c.innerText || "";
                                if (txt.length > h3.innerText.length + 50) {
                                    s = (txt.split("\n")
                                        .find((l) => l.length > 30 && !l.includes(h3
                                            .innerText.substring(0, 20))) || "").trim().substring(0, 300);
                                    if (s) break;
                                }
                            }
                            try {
                                return {
                                    url: a.href,
                                    domain: new URL(a.href).hostname.replace(/^www\./, ''),
                                    title: h3.innerText.trim(),
                                    snippet: s
                                };
                            } catch (e) {
                                return null;
                            }
                        }).filter(Boolean)
                    );

                    if (pageResults.length > 0) break;
                    await page.waitForTimeout(1500);
                } catch (error) {
                    if (retry === 2) break;
                    await page.waitForTimeout(1500);
                }
            }

            if (!pageResults.length) break;

            // 5. Result Synthesis: Update global results and check for target match
            for (const r of pageResults) {
                r.position = allResults.length + 1;
                allResults.push(r);
                if (!found && (r.domain.toLowerCase().includes(cleanTarget) || cleanTarget.includes(r.domain.toLowerCase()))) {
                    found = { ...r, page: gPage + 1 };
                }
            }

            if (found) break;

            // Wait between 1.5s and 3s before next page
            await page.waitForTimeout(1500 + Math.random() * 1500);
        }

        // 6. Finalization: Extract competitors
        const competitors = allResults.filter((r) => 
            !r.domain.toLowerCase().includes(cleanTarget) && !cleanTarget.includes(r.domain.toLowerCase())
        ).slice(0, 10);

        return {
            success: true,
            data: {
                keyword,
                targetDomain,
                position: found?.position || null,
                page: found?.page || null,
                title: found?.title || null,
                snippet: found?.snippet || null,
                competitors,
                totalResultsScanned: allResults.length,
            }
        };
    } catch (error) {
        console.error("Rank Check error: ", error.message);
        return { success: false, error: "Rank Check Failed: " + error.message };
    } finally {
        if (browser) {
            await browser.close().catch((err) => console.log("Error closing browser:", err.message));
        }
    }
}

export default rankTracker;


