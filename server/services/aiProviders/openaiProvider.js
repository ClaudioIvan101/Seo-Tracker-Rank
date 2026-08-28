import { createProviderError, normalizeCitations } from "./providerContract.js";

const outputText = (body) => (body?.output || []).flatMap((item) => item?.content || []).filter((content) => content?.type === "output_text").map((content) => content.text || "").join("\n");
const outputCitations = (body) => (body?.output || []).flatMap((item) => item?.content || []).flatMap((content) => content?.annotations || []).filter((annotation) => annotation?.url || annotation?.url_citation?.url).map((annotation) => annotation.url_citation || annotation);

export const runOpenAiVisibilityQuery = async ({ prompt, country }) => {
    if (!process.env.OPENAI_API_KEY) throw createProviderError("openai");
    const response = await fetch("https://api.openai.com/v1/responses", {
        method: "POST",
        headers: { Authorization: `Bearer ${process.env.OPENAI_API_KEY}`, "Content-Type": "application/json" },
        body: JSON.stringify({
            model: process.env.OPENAI_GEO_MODEL || "gpt-5-mini",
            input: prompt,
            tools: [{ type: "web_search", user_location: { type: "approximate", country } }],
            include: ["web_search_call.action.sources"],
            store: false,
        }),
    });
    const body = await response.json().catch(() => null);
    if (!response.ok) throw new Error(body?.error?.message || `OpenAI request failed (${response.status})`);
    const sources = (body?.output || []).flatMap((item) => item?.action?.sources || []);
    return {
        provider: "openai", model: body.model || process.env.OPENAI_GEO_MODEL || "gpt-5-mini", providerRequestId: body.id || "",
        text: body.output_text || outputText(body), citations: normalizeCitations([...outputCitations(body), ...sources]),
        usage: { inputTokens: body.usage?.input_tokens ?? null, outputTokens: body.usage?.output_tokens ?? null, totalTokens: body.usage?.total_tokens ?? null, cost: null }, raw: body,
    };
};
