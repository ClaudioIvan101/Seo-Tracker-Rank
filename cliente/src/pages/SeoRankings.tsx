import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { AlertCircle, Loader2, Plus, RefreshCw, Trash2 } from "lucide-react";
import SeoTabs from "../components/seo/SeoTabs";
import { getApiErrorMessage, useAppContext } from "../context/AppContext";

type Ranking = { id: string; phrase: string; lastCheckedAt: string | null; latest: null | { position: number | null; resultUrl: string; capturedAt: string; searchSettings: { locationName: string; languageCode: string; device: string } } };

export default function SeoRankings() {
    const { api } = useAppContext();
    const [rankings, setRankings] = useState<Ranking[]>([]);
    const [phrase, setPhrase] = useState("");
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState("");
    const projectId = localStorage.getItem("activeProjectId");

    const load = async () => {
        if (!projectId) { setLoading(false); return; }
        try { const response = await api.get(`/api/rankings?projectId=${encodeURIComponent(projectId)}`); setRankings(response.data.rankings || []); }
        catch (loadError) { setError(getApiErrorMessage(loadError, "No pudimos cargar los rankings.")); }
        finally { setLoading(false); }
    };
    useEffect(() => { void load(); }, []);

    const add = async (event: FormEvent) => {
        event.preventDefault();
        if (!projectId || !phrase.trim()) return;
        setSubmitting(true); setError("");
        try { await api.post("/api/rankings/keywords", { projectId, phrase }); setPhrase(""); await load(); }
        catch (requestError) { setError(getApiErrorMessage(requestError, "No pudimos agregar la keyword.")); }
        finally { setSubmitting(false); }
    };
    const refresh = async (id: string) => { try { await api.post(`/api/rankings/keywords/${id}/refresh`); await load(); } catch (requestError) { setError(getApiErrorMessage(requestError)); } };
    const remove = async (id: string) => { try { await api.delete(`/api/rankings/keywords/${id}`); await load(); } catch (requestError) { setError(getApiErrorMessage(requestError)); } };

    return <div className="min-h-screen pt-16 md:pt-24 bg-background"><div className="max-w-6xl mx-auto px-4 sm:px-6 py-8"><SeoTabs /><div className="flex flex-col sm:flex-row justify-between gap-4 mb-7"><div><h1 className="font-display text-2xl font-semibold">Rankings orgánicos</h1><p className="text-sm text-muted-foreground mt-1">Posiciones verificadas con DataForSEO. “Sin ranking” significa que no apareció en el top 20 consultado.</p></div></div>{error && <div className="severity-critical p-3 rounded-[var(--radius-md)] flex gap-2 mb-5"><AlertCircle size={18} />{error}</div>}<form onSubmit={add} className="glass p-4 flex gap-3 mb-6"><input value={phrase} onChange={(event) => setPhrase(event.target.value)} placeholder="Ej. auditoría SEO" className="flex-1 bg-transparent outline-none text-sm" maxLength={180} /><button disabled={submitting || !projectId} className="bg-primary text-white px-4 py-2 rounded-[var(--radius-sm)] text-sm flex items-center gap-2 disabled:opacity-60">{submitting ? <Loader2 size={16} className="animate-spin" /> : <Plus size={16} />}Agregar</button></form>{!projectId ? <p className="text-muted-foreground">Primero elegí o creá un proyecto.</p> : loading ? <Loader2 className="animate-spin text-primary mx-auto mt-16" /> : <div className="bg-card border border-border rounded-[var(--radius-lg)] divide-y divide-border">{rankings.map((ranking) => <div key={ranking.id} className="p-4 flex items-center gap-4"><div className="min-w-0 flex-1"><p className="font-medium">{ranking.phrase}</p><p className="text-xs text-muted-foreground mt-1 truncate">{ranking.latest?.resultUrl || "Sin resultado en el top 20"}</p></div><div className="text-right"><p className="font-display text-xl font-semibold">{ranking.latest?.position ? `#${ranking.latest.position}` : "—"}</p><p className="text-xs text-muted-foreground">{ranking.latest ? new Date(ranking.latest.capturedAt).toLocaleDateString() : "sin medir"}</p></div><button onClick={() => refresh(ranking.id)} className="p-2 text-muted-foreground hover:text-primary" title="Actualizar"><RefreshCw size={17} /></button><button onClick={() => remove(ranking.id)} className="p-2 text-muted-foreground hover:text-danger" title="Quitar"><Trash2 size={17} /></button></div>)}{!rankings.length && <p className="p-7 text-sm text-muted-foreground">Agregá hasta las keywords que permita tu plan para medirlas manualmente.</p>}</div>}</div></div>;
}
