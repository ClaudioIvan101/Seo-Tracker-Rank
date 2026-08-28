import { chromium } from "playwright-core";
import Browserbase from "@browserbasehq/sdk";
import { extractPageSnapshot } from "./pageSnapshotService.js";

let bb;
const getBrowserbase = () => {
    if (!bb) {
        bb = new Browserbase({
            apiKey: process.env.BROWSERBASE_API_KEY,
        });
    }
    return bb;
};

export async function scrapeUrl(url) {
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

        const startTime = Date.now();
        const response = await page.goto(url, { waitUntil: "domcontentloaded", timeout: 25000 });
        const loadTime = Date.now() - startTime;
        await page.waitForTimeout(2000);
        const scrapedData = await extractPageSnapshot({ page, requestedUrl: url, response, loadTime });

        return {
            success: true,
            data: scrapedData,
        };
    } catch (error) {
        console.error("Error scraping URL:", error.message);
        return {
            success: false,
            error: error.message,
        };
    } finally {
        if (browser) {
            await browser.close().catch((err) => console.log("Error closing browser:", err.message));
        }
    }
}

export default scrapeUrl;
