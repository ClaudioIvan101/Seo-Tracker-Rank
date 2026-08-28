import { createProviderError, normalizeCitations } from "./providerContract.js";

export const runPerplexityVisibilityQuery = async ({ prompt }) => {
    if (!process.env.PERPLEXITY_API_KEY) throw createProviderError("perplexity");
    const model = process.env.PERPLEXITY_GEO_MODEL || "sonar";
    const response = await fetch("https://api.perplexity.ai/v1/sonar", {
        method: "POST",
        headers: { Authorization: `Bearer ${process.env.PERPLEXITY_API_KEY}`, "Content-Type": "application/json" },
        body: JSON.stringify({ model, messages: [{ role: "user", content: prompt }] }),
    });
    const body = await response.json().catch(() => null);
    if (!response.ok) throw new Error(body?.error?.message || `Perplexity request failed (${response.status})`);
    return {
        provider: "perplexity", model: body.model || model, providerRequestId: body.id || "", text: body.choices?.[0]?.message?.content || "",
        citations: normalizeCitations([...(body.citations || []), ...(body.search_results || [])]),
        usage: { inputTokens: body.usage?.prompt_tokens ?? null, outputTokens: body.usage?.completion_tokens ?? null, totalTokens: body.usage?.total_tokens ?? null, cost: body.usage?.cost?.total_cost ?? null }, raw: body,
    };
};
