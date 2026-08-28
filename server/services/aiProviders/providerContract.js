export const PROVIDERS = ["dataforseo_ai_overview", "google_ai_overview", "openai", "gemini", "perplexity"];

export const configuredProviders = () => PROVIDERS.filter((provider) => {
    if (provider === "dataforseo_ai_overview" || provider === "google_ai_overview") {
        return Boolean(process.env.DATAFORSEO_LOGIN && process.env.DATAFORSEO_PASSWORD);
    }
    if (provider === "openai") return Boolean(process.env.OPENAI_API_KEY);
    if (provider === "gemini") return Boolean(process.env.GEMINI_API_KEY && !process.env.GEMINI_API_KEY.trim().startsWith("AQ."));
    return Boolean(process.env.PERPLEXITY_API_KEY);
});


export const normalizeCitations = (citations = []) => citations.flatMap((citation) => {
    const url = typeof citation === "string"
        ? citation
        : (citation?.url || citation?.uri || (typeof citation?.link === "string" ? citation.link : "") || "");
    if (typeof url !== "string" || !url.startsWith("http")) return [];
    try {
        const domain = (typeof citation === "object" && citation?.domain ? citation.domain : new URL(url).hostname).replace(/^www\./i, "").toLowerCase();
        const title = (typeof citation === "object" && citation?.title) ? citation.title : "";
        const source = (typeof citation === "object" && citation?.source) ? citation.source : "provider";
        return [{ url, domain, title, source }];
    } catch {
        return [];
    }
});


export const createProviderError = (provider) => {
    const error = new Error(`${provider} is not configured`);
    error.code = "PROVIDER_NOT_CONFIGURED";
    return error;
};

