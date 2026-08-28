const PSI_ENDPOINT = "https://pagespeedonline.googleapis.com/pagespeedonline/v5/runPagespeed";

const metric = (audit) => audit ? { value: audit.numericValue ?? null, displayValue: audit.displayValue || "" } : null;

export const mapPageSpeedResult = (payload = {}) => {
    const lighthouse = payload.lighthouseResult || {};
    const categories = lighthouse.categories || {};
    const audits = lighthouse.audits || {};
    const field = payload.loadingExperience?.metrics || null;

    return {
        status: "available",
        source: "pagespeed_insights_v5",
        strategy: lighthouse.configSettings?.emulatedFormFactor || "mobile",
        lighthouse: {
            finalUrl: lighthouse.finalUrl || payload.id || "",
            fetchedAt: lighthouse.fetchTime || null,
            scores: Object.fromEntries(["performance", "seo", "accessibility", "best-practices"].map((key) => [key, categories[key]?.score == null ? null : Math.round(categories[key].score * 100)])),
            metrics: {
                lcp: metric(audits["largest-contentful-paint"]),
                inp: metric(audits["interaction-to-next-paint"]),
                cls: metric(audits["cumulative-layout-shift"]),
                ttfb: metric(audits["server-response-time"]),
            },
        },
        fieldData: field ? { source: "crux", metrics: field, originFallback: Boolean(payload.loadingExperience?.origin_fallback) } : null,
        capturedAt: new Date(),
    };
};

export const getPageSpeedData = async ({ url, fetchImpl = fetch }) => {
    const key = process.env.PAGESPEED_API_KEY?.trim();
    if (!key) return { status: "unavailable", source: "", strategy: "mobile", lighthouse: null, fieldData: null, capturedAt: null };

    const requestUrl = new URL(PSI_ENDPOINT);
    requestUrl.searchParams.set("url", url);
    requestUrl.searchParams.set("key", key);
    requestUrl.searchParams.set("strategy", "mobile");
    ["performance", "seo", "accessibility", "best-practices"].forEach((category) => requestUrl.searchParams.append("category", category));
    try {
        const response = await fetchImpl(requestUrl);
        if (!response.ok) throw new Error(`PageSpeed status ${response.status}`);
        return mapPageSpeedResult(await response.json());
    } catch (error) {
        console.error("PageSpeed request failed:", error.message);
        return { status: "failed", source: "pagespeed_insights_v5", strategy: "mobile", lighthouse: null, fieldData: null, capturedAt: new Date() };
    }
};
