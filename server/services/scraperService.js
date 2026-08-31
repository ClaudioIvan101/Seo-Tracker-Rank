import { extractHtmlSnapshot } from "./pageSnapshotService.js";

const REQUEST_TIMEOUT_MS = 25_000;

export async function scrapeUrl(url) {
    try {
        const startTime = Date.now();
        const response = await fetch(url, {
            redirect: "follow",
            headers: { "User-Agent": "SEOTrack-Audit/1.0 (+https://seo-track-client.vercel.app)" },
            signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
        });
        const contentType = response.headers.get("content-type") || "";
        if (!/^(text\/html|application\/xhtml\+xml)\b/i.test(contentType)) {
            throw new Error("La URL no respondió HTML público que podamos auditar.");
        }
        const html = await response.text();
        const loadTime = Date.now() - startTime;
        const scrapedData = extractHtmlSnapshot({
            html,
            requestedUrl: url,
            finalUrl: response.url,
            httpStatus: response.status,
            contentType,
            loadTime,
            xRobotsTag: response.headers.get("x-robots-tag") || "",
        });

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
    }
}

export default scrapeUrl;
