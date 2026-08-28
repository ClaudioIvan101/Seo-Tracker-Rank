const DATAFORSEO_ENDPOINT = "https://api.dataforseo.com/v3/serp/google/organic/live/advanced";

const getCredentials = () => {
    const login = process.env.DATAFORSEO_LOGIN;
    const password = process.env.DATAFORSEO_PASSWORD;
    if (!login || !password) {
        const error = new Error("DataForSEO is not configured");
        error.code = "DATAFORSEO_NOT_CONFIGURED";
        throw error;
    }
    return `Basic ${Buffer.from(`${login}:${password}`).toString("base64")}`;
};

const normalizeHost = (value = "") => value.replace(/^www\./i, "").toLowerCase();

export const parseRankingResponse = ({ body, targetDomain }) => {
    const task = body?.tasks?.[0];
    if (!task || task.status_code !== 20000) {
        throw new Error(task?.status_message || "DataForSEO did not return a usable ranking result");
    }
    const result = task.result?.[0] || {};
    const organicItems = (result.items || []).filter((item) => item.type === "organic" || item.type === "featured_snippet");
    const match = organicItems.find((item) => {
        try {
            return normalizeHost(new URL(item.url).hostname) === normalizeHost(targetDomain);
        } catch {
            return false;
        }
    });

    const topLeaders = organicItems.slice(0, 10).map((item, idx) => {
        let domain = "";
        try {
            domain = item.domain || (item.url ? normalizeHost(new URL(item.url).hostname) : "");
        } catch {
            domain = "";
        }
        return {
            position: item.rank_absolute || item.rank_group || idx + 1,
            title: item.title || "",
            url: item.url || "",
            domain,
            description: item.description || item.snippet || "",
        };
    });

    return {
        position: match?.rank_absolute || match?.rank_group || null,
        resultUrl: match?.url || "",
        resultTitle: match?.title || "",
        resultDomain: match ? normalizeHost(new URL(match.url).hostname) : "",
        resultType: match?.type || "organic",
        topLeaders,
        providerCost: Number.isFinite(task.cost) ? task.cost : null,
    };
};


export const parseAiOverviewResponse = ({ body }) => {
    const task = body?.tasks?.[0];
    if (!task || task.status_code !== 20000) {
        throw new Error(task?.status_message || "DataForSEO did not return a usable AI overview result");
    }
    const result = task.result?.[0] || {};
    const items = result.items || [];
    const aiItem = items.find((item) => item.type === "ai_overview" || item.type === "generative_ai");

    let text = "";
    const citations = [];

    if (aiItem) {
        text = aiItem.as_markdown || aiItem.text || aiItem.description || "";
        const references = aiItem.items || aiItem.references || aiItem.sources || [];
        for (const ref of references) {
            const url = ref.url || ref.link || (typeof ref === "string" ? ref : "");
            if (typeof url === "string" && url.startsWith("http")) {
                try {
                    citations.push({
                        url,
                        title: ref.title || "",
                        domain: ref.domain || normalizeHost(new URL(url).hostname),
                        source: "dataforseo_ai_overview",
                    });
                } catch {
                    // skip invalid URL
                }
            }
        }
    }

    if (!text) {
        const topItems = items.filter((item) => item.type === "organic" || item.type === "featured_snippet").slice(0, 5);
        text = topItems.map((item) => `${item.title || ""}: ${item.description || item.snippet || ""}`.trim()).filter(Boolean).join("\n\n");
    }

    if (!citations.length) {
        const topSources = items.filter((item) => item.url && typeof item.url === "string" && item.url.startsWith("http")).slice(0, 10);
        for (const item of topSources) {
            try {
                citations.push({
                    url: item.url,
                    title: item.title || "",
                    domain: item.domain || normalizeHost(new URL(item.url).hostname),
                    source: item.type || "organic",
                });
            } catch {
                // skip malformed url
            }
        }
    }

    return {
        providerRequestId: task.id || "",
        model: aiItem ? "google-ai-overview" : "google-serp-ai",
        text,
        citations,
        usage: {
            inputTokens: null,
            outputTokens: null,
            totalTokens: null,
            cost: Number.isFinite(task.cost) ? task.cost : null,
        },
        raw: body,
    };
};

export const getOrganicRanking = async ({ keyword, locationName, languageCode, device, depth = 20 }) => {
    const payload = [{ keyword, location_name: locationName, language_code: languageCode, device, depth }];
    console.log(`[DataForSEO] getOrganicRanking request: keyword="${keyword}", location="${locationName}", language="${languageCode}"`);
    const response = await fetch(DATAFORSEO_ENDPOINT, {
        method: "POST",
        headers: { Authorization: getCredentials(), "Content-Type": "application/json" },
        body: JSON.stringify(payload),
    });
    const body = await response.json().catch(() => null);
    if (!response.ok) {
        console.error(`[DataForSEO] Request failed HTTP ${response.status}:`, body);
        throw new Error(body?.status_message || `DataForSEO request failed (${response.status})`);
    }
    return body;
};

export const getAiOverviewVisibility = async ({ prompt, locationName, languageCode, depth = 20 }) => {
    const payload = [{
        keyword: prompt,
        depth,
        load_async_ai_overview: true,
    }];
    if (locationName) payload[0].location_name = locationName;
    if (languageCode) payload[0].language_code = languageCode;

    console.log(`[DataForSEO] getAiOverviewVisibility request: prompt="${prompt}", location="${locationName}", language="${languageCode}"`);
    const response = await fetch(DATAFORSEO_ENDPOINT, {
        method: "POST",
        headers: { Authorization: getCredentials(), "Content-Type": "application/json" },
        body: JSON.stringify(payload),
    });
    const body = await response.json().catch(() => null);
    if (!response.ok) {
        console.error(`[DataForSEO] AI Overview request failed HTTP ${response.status}:`, body);
        throw new Error(body?.status_message || `DataForSEO request failed (${response.status})`);
    }
    return body;
};


