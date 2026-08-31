import { getAiOverviewVisibility, parseAiOverviewResponse } from "../dataForSeoService.js";
import { getDataForSeoLocationName } from "../dataForSeoLocationService.js";
import { createProviderError } from "./providerContract.js";

export const runDataForSeoAiQuery = async ({ prompt, country, language }) => {
    if (!process.env.DATAFORSEO_LOGIN || !process.env.DATAFORSEO_PASSWORD) {
        throw createProviderError("dataforseo_ai_overview");
    }

    const locationName = getDataForSeoLocationName(country);
    if (!locationName) {
        const error = new Error("No hay una ubicación de DataForSEO compatible para el país del proyecto.");
        error.code = "DATAFORSEO_LOCATION_UNSUPPORTED";
        throw error;
    }

    const body = await getAiOverviewVisibility({
        prompt,
        locationName,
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
