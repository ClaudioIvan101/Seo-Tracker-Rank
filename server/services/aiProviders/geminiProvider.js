import { createProviderError, normalizeCitations } from "./providerContract.js";

const getGeminiText = (body) => body.output_text || body.candidates?.flatMap((candidate) => candidate.content?.parts || []).map((part) => part.text || "").join("\n") || "";

export const runGeminiVisibilityQuery = async ({ prompt }) => {
    if (!process.env.GEMINI_API_KEY) throw createProviderError("gemini");
    const model = process.env.GEMINI_GEO_MODEL || "gemini-2.5-flash";
    const response = await fetch("https://generativelanguage.googleapis.com/v1beta/interactions", {
        method: "POST",
        headers: { "x-goog-api-key": process.env.GEMINI_API_KEY, "Content-Type": "application/json" },
        body: JSON.stringify({ model, input: prompt, tools: [{ type: "google_search" }] }),
    });
    const body = await response.json().catch(() => null);
    if (!response.ok) throw new Error(body?.error?.message || `Gemini request failed (${response.status})`);
    const chunks = body?.grounding_metadata?.grounding_chunks || body?.groundingMetadata?.groundingChunks || [];
    return {
        provider: "gemini", model: body.model || model, providerRequestId: body.id || "", text: getGeminiText(body),
        citations: normalizeCitations(chunks.map((chunk) => chunk.web || chunk)),
        usage: { inputTokens: body.usage_metadata?.prompt_token_count ?? null, outputTokens: body.usage_metadata?.candidates_token_count ?? null, totalTokens: body.usage_metadata?.total_token_count ?? null, cost: null }, raw: body,
    };
};
