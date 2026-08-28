import { getAiOverviewVisibility, parseAiOverviewResponse } from "../dataForSeoService.js";
import { createProviderError } from "./providerContract.js";

export const runDataForSeoAiQuery = async ({ prompt, country, language }) => {
    if (!process.env.DATAFORSEO_LOGIN || !process.env.DATAFORSEO_PASSWORD) {
        throw createProviderError("dataforseo_ai_overview");
    }

    const body = await getAiOverviewVisibility({
        prompt,
        locationName: country || undefined,
        languageCode: language || undefined,
    });

    const parsed = parseAiOverviewResponse({ body });

    return {
        provider: "dataforseo_ai_overview",
        model: parsed.model,
        providerRequestId: parsed.providerRequestId,
        text: parsed.text,
        citations: parsed.citations,
        usage: parsed.usage,
        raw: parsed.raw,
    };
};
