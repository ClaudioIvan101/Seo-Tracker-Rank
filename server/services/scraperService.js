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
        const statusCode = response ? response.status() : 0;

        await page.waitForTimeout(2000);

        // 2. Extract SEO-relevant data from the rendered page
        const scrapedData = await page.evaluate(() => {
            const getMeta = (name) => {
                const tag = document.querySelector(`meta[name="${name}"]`) || document.querySelector(`meta[property="${name}"]`);
                return tag ? tag.getAttribute("content") || "" : "";
            };

            const title = document.title || "";
            const description = getMeta("description");
            const canonicalUrl = document.querySelector("link[rel=canonical]")?.href || "";
            const robots = getMeta("robots");
            const ogTitle = getMeta("og:title");
            const ogDescription = getMeta("og:description");
            const ogType = getMeta("og:type");
            const ogImage = getMeta("og:image");
            const twitterCard = getMeta("twitter:card");
            const viewport = getMeta("viewport");
            const charsetMeta = document.querySelector("meta[charset]");
            const charset = charsetMeta ? charsetMeta.getAttribute("charset") || "" : document.characterSet || "";

            const h1Elements = Array.from(document.querySelectorAll("h1"));
            const h1Texts = h1Elements.map(tag => tag.textContent.trim()).filter(Boolean);

            const headings = {
                h1: h1Elements.length,
                h2: document.querySelectorAll("h2").length,
                h3: document.querySelectorAll("h3").length,
                h4: document.querySelectorAll("h4").length,
                h5: document.querySelectorAll("h5").length,
                h6: document.querySelectorAll("h6").length,
                h1Texts,
            };

            const allLinks = Array.from(document.querySelectorAll("a[href]"));
            const currentHost = window.location.hostname;
            let internalLinks = 0;
            let externalLinks = 0;

            allLinks.forEach(link => {
                try {
                    const href = link.href;
                    if (!href || href.startsWith("mailto:") || href.startsWith("tel:") || href.startsWith("javascript:")) {
                        externalLinks++;
                        return;
                    }
                    const parsedUrl = new URL(href);
                    if (parsedUrl.hostname === currentHost) {
                        internalLinks++;
                    } else {
                        externalLinks++;
                    }
                } catch {
                    externalLinks++;
                }
            });

            const allImages = Array.from(document.querySelectorAll("img"));
            const missingAlt = allImages.filter(img => !img.alt || img.alt.trim() === "").length;

            const bodyText = document.body?.innerText || "";
            const wordCount = bodyText.split(/\s+/).filter(word => word.length > 0).length;
            const pageSize = document.documentElement.outerHTML.length;

            return {
                metaData: {
                    title,
                    description,
                    canonicalUrl,
                    robots,
                    ogTitle,
                    ogDescription,
                    ogType,
                    ogImage,
                    twitterCard,
                    viewport,
                    charset,
                },
                headings,
                links: {
                    internal: internalLinks,
                    external: externalLinks,
                    total: allLinks.length,
                },
                images: {
                    total: allImages.length,
                    missingAlt,
                    withAlt: allImages.length - missingAlt,
                },
                wordCount,
                pageSize,
                bodyText: bodyText.substring(0, 500),
            };
        });

        return {
            success: true,
            data: {
                ...scrapedData,
                loadTime,
                statusCode,
                url,
            },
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
