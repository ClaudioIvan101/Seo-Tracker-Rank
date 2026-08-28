import { useState } from "react";
import { ExternalLink, Loader2 } from "lucide-react";
import { getApiErrorMessage, useAppContext } from "../../context/AppContext";

type Result = { id: string; provider: string; status: string; model: string; prompt: string; responsePreview: string; capturedAt: string | null; error: string | null; usage?: { cost?: number | null } | null; citations: { url: string; domain: string; title: string }[]; mentions: { entityType: string; entityName: string; excerpt: string; explicitListPosition: number | null }[] };

const formatProviderName = (provider: string) => {
    switch (provider) {
        case "dataforseo_ai_overview":
        case "google_ai_overview":
            return "Google AI Overview (DataForSEO)";
        case "openai":
            return "OpenAI Search";
        case "gemini":
            return "Google Gemini";
        case "perplexity":
            return "Perplexity Sonar";
        default:
            return provider.replace(/_/g, " ");
    }
};

export default function ProviderResultCard({ result }: { result: Result }) {
    const { api } = useAppContext();
    const [fullResponse, setFullResponse] = useState("");
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const openFullResponse = async () => {
        if (fullResponse || loading) return;
        setLoading(true);
        try { const response = await api.get(`/api/ai-visibility/results/${result.id}`); setFullResponse(response.data.result.response || "Sin texto disponible."); }
        catch (requestError) { setError(getApiErrorMessage(requestError, "No pudimos abrir la respuesta.")); }
        finally { setLoading(false); }
    };
    return <article className="border border-border rounded-[var(--radius-md)] p-4"><div className="flex justify-between gap-3"><div><p className="font-medium">{formatProviderName(result.provider)}</p><p className="text-xs text-muted-foreground">{result.model || result.status}{typeof result.usage?.cost === "number" ? ` · $${result.usage.cost.toFixed(4)}` : ""}</p></div><span className={`text-xs ${result.status === "completed" ? "text-primary" : result.status === "failed" ? "text-danger" : "text-muted-foreground"}`}>{result.status}</span></div><p className="text-sm text-muted-foreground mt-3">{result.prompt}</p>{result.error ? <p className="text-sm text-danger mt-3">{result.error}</p> : <><p className="text-sm whitespace-pre-wrap mt-3 line-clamp-4">{fullResponse || result.responsePreview || "Esperando respuesta…"}</p>{result.status === "completed" && !fullResponse && <button onClick={openFullResponse} className="text-sm text-primary mt-3 flex items-center gap-1">{loading && <Loader2 size={14} className="animate-spin" />}Ver respuesta completa</button>}{error && <p className="text-xs text-danger mt-2">{error}</p>}<div className="mt-4 flex flex-wrap gap-2">{result.mentions.map((mention, index) => <span key={`${mention.entityName}-${index}`} className="text-xs px-2 py-1 rounded-full bg-primary/10 text-primary">{mention.entityType === "brand" ? "Marca" : "Competidor"}: {mention.entityName}{mention.explicitListPosition ? ` · lista #${mention.explicitListPosition}` : ""}</span>)}</div>{result.citations.length > 0 && <div className="mt-4 space-y-1">{result.citations.slice(0, 5).map((citation) => <a key={citation.url} href={citation.url} target="_blank" rel="noreferrer" className="flex items-center gap-1 text-xs text-muted-foreground hover:text-primary truncate"><ExternalLink size={12} />{citation.title || citation.domain}</a>)}</div>}</>}</article>;
}

