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
    const organicItems = (result.items || []).filter((item) => item.type === "organic");
    const match = organicItems.find((item) => {
        try {
            return normalizeHost(new URL(item.url).hostname) === normalizeHost(targetDomain);
        } catch {
            return false;
        }
    });
    return {
        position: match?.rank_absolute || match?.rank_group || null,
        resultUrl: match?.url || "",
        resultTitle: match?.title || "",
        resultDomain: match ? normalizeHost(new URL(match.url).hostname) : "",
        resultType: match?.type || "organic",
        providerCost: Number.isFinite(task.cost) ? task.cost : null,
    };
};

export const getOrganicRanking = async ({ keyword, locationName, languageCode, device, depth = 20 }) => {
    const response = await fetch(DATAFORSEO_ENDPOINT, {
        method: "POST",
        headers: { Authorization: getCredentials(), "Content-Type": "application/json" },
        body: JSON.stringify([{ keyword, location_name: locationName, language_code: languageCode, device, depth }]),
    });
    const body = await response.json().catch(() => null);
    if (!response.ok) throw new Error(body?.status_message || `DataForSEO request failed (${response.status})`);
    return body;
};
