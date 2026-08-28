import { runDataForSeoAiQuery } from "./dataForSeoAiProvider.js";
import { runGeminiVisibilityQuery } from "./geminiProvider.js";
import { runOpenAiVisibilityQuery } from "./openaiProvider.js";
import { runPerplexityVisibilityQuery } from "./perplexityProvider.js";

export const runAiProviderQuery = ({ provider, ...input }) => {
    if (provider === "dataforseo_ai_overview" || provider === "google_ai_overview") {
        return runDataForSeoAiQuery(input);
    }
    if (provider === "openai") return runOpenAiVisibilityQuery(input);
    if (provider === "gemini") return runGeminiVisibilityQuery(input);
    if (provider === "perplexity") return runPerplexityVisibilityQuery(input);
    throw new Error(`Unsupported AI provider: ${provider}`);
};

