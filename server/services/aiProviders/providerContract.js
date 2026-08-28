export const PROVIDERS = ["openai", "gemini", "perplexity"];

export const configuredProviders = () => PROVIDERS.filter((provider) => {
    if (provider === "openai") return Boolean(process.env.OPENAI_API_KEY);
    if (provider === "gemini") return Boolean(process.env.GEMINI_API_KEY);
    return Boolean(process.env.PERPLEXITY_API_KEY);
});

export const normalizeCitations = (citations = []) => citations.flatMap((citation) => {
    const url = citation?.url || citation?.uri || citation;
    if (typeof url !== "string") return [];
    try {
        return [{ url, domain: new URL(url).hostname.replace(/^www\./i, "").toLowerCase(), title: citation?.title || "", source: citation?.source || "provider" }];
    } catch {
        return [];
    }
});

export const createProviderError = (provider) => {
    const error = new Error(`${provider} is not configured`);
    error.code = "PROVIDER_NOT_CONFIGURED";
    return error;
};
