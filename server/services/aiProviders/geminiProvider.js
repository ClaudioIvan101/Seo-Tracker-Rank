import { GoogleGenAI } from "@google/genai";
import { createProviderError, normalizeCitations } from "./providerContract.js";

export const runGeminiVisibilityQuery = async ({ prompt }) => {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey || apiKey.startsWith("AQ.")) {
        console.error("[GeminiProvider] No valid GEMINI_API_KEY found.");
        throw createProviderError("gemini");
    }

    const model = process.env.GEMINI_GEO_MODEL || "gemini-2.5-flash";
    console.log(`[GeminiProvider] Querying Gemini model="${model}" with prompt: "${prompt}"`);

    try {
        const ai = new GoogleGenAI({ apiKey });
        const response = await ai.models.generateContent({
            model,
            contents: prompt,
            config: {
                tools: [{ googleSearch: {} }],
            },
        });

        const candidate = response.candidates?.[0];
        const text = (typeof response.text === "function" ? response.text() : response.text) ||
            candidate?.content?.parts?.map((p) => p.text || "").join("\n") || "";

        const groundingMetadata = candidate?.groundingMetadata || {};
        const groundingChunks = groundingMetadata.groundingChunks || [];

        const rawCitations = groundingChunks.map((chunk) => {
            if (chunk.web) {
                return {
                    url: chunk.web.uri,
                    title: chunk.web.title,
                };
            }
            return chunk;
        });

        const citations = normalizeCitations(rawCitations);
        console.log(`[GeminiProvider] Success. Response length: ${text.length}, citations count: ${citations.length}`);

        return {
            provider: "gemini",
            model,
            providerRequestId: "",
            text,
            citations,
            usage: {
                inputTokens: response.usageMetadata?.promptTokenCount ?? null,
                outputTokens: response.usageMetadata?.candidatesTokenCount ?? null,
                totalTokens: response.usageMetadata?.totalTokenCount ?? null,
                cost: null,
            },
            raw: response,
        };
    } catch (error) {
        console.error(`[GeminiProvider] Request failed:`, error.message);
        throw new Error(error.message || "Gemini request failed");
    }
};
