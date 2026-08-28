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
        let currentProjectId: string | null = projectId || localStorage.getItem("activeProjectId");
        if (!currentProjectId) {
            console.log("[SeoRankings] No activeProjectId in localStorage, attempting to fetch user's projects...");
            try {
                const res = await api.get("/api/projects");
                if (res.data?.projects?.length) {
                    const firstId = String(res.data.projects[0]._id);
                    currentProjectId = firstId;
                    localStorage.setItem("activeProjectId", firstId);
                    console.log("[SeoRankings] Set default activeProjectId to:", firstId);
                }
            } catch (projectError) {
                console.error("[SeoRankings] Failed to fetch fallback projects:", projectError);
            }
        }

        if (!currentProjectId) {
            console.warn("[SeoRankings] No active project found to load rankings");
            setLoading(false);
            return;
        }

        try {
            console.log("[SeoRankings] Fetching rankings for projectId:", currentProjectId);
            const response = await api.get(`/api/rankings?projectId=${encodeURIComponent(currentProjectId)}`);
            console.log("[SeoRankings] Rankings fetched successfully:", response.data);
            setRankings(response.data.rankings || []);
        } catch (loadError: any) {
            console.error("[SeoRankings] Error loading rankings:", loadError, loadError?.response?.data);
            setError(getApiErrorMessage(loadError, "No pudimos cargar los rankings."));
        } finally {
            setLoading(false);
        }
    };
    useEffect(() => { void load(); }, []);

    const add = async (event: FormEvent) => {
        event.preventDefault();
        console.log("[SeoRankings] Form submit 'Agregar', phrase:", phrase);

        if (!phrase.trim()) {
            console.warn("[SeoRankings] Phrase is empty");
            return;
        }

        let currentProjectId: string | null = projectId || localStorage.getItem("activeProjectId");
        if (!currentProjectId) {
            console.log("[SeoRankings] activeProjectId not found in localStorage, fetching from /api/projects...");
            try {
                const res = await api.get("/api/projects");
                if (res.data?.projects?.length) {
                    const firstId = String(res.data.projects[0]._id);
                    currentProjectId = firstId;
                    localStorage.setItem("activeProjectId", firstId);
                    console.log("[SeoRankings] Fallback projectId resolved to:", firstId);
                }
            } catch (projectError) {
                console.error("[SeoRankings] Error finding fallback project:", projectError);
            }
        }


        if (!currentProjectId) {
            const msg = "Primero debes crear o seleccionar un proyecto.";
            console.error("[SeoRankings] Cannot add keyword without active project:", msg);
            setError(msg);
            return;
        }

        setSubmitting(true);
        setError("");
        console.log("[SeoRankings] Sending POST /api/rankings/keywords with:", { projectId: currentProjectId, phrase });

        try {
            const res = await api.post("/api/rankings/keywords", { projectId: currentProjectId, phrase });
            console.log("[SeoRankings] Keyword added successfully, server response:", res.data);
            setPhrase("");
            await load();

            // Polling durante los primeros segundos para actualizar en vivo cuando termine DataForSEO
            let attempts = 0;
            const interval = setInterval(async () => {
                attempts += 1;
                console.log(`[SeoRankings] Polling update check #${attempts}...`);
                await load();
                if (attempts >= 4) clearInterval(interval);
            }, 3000);
        } catch (requestError: any) {
            console.error("[SeoRankings] Error adding keyword:", requestError, requestError?.response?.data);
            setError(getApiErrorMessage(requestError, "No pudimos agregar la keyword."));
        } finally {
            setSubmitting(false);
        }
    };

    const refresh = async (id: string) => {
        console.log("[SeoRankings] Refreshing ranking for keywordId:", id);
        try {
            const res = await api.post(`/api/rankings/keywords/${id}/refresh`);
            console.log("[SeoRankings] Refresh response:", res.data);
            await load();
            setTimeout(() => void load(), 3000);
        } catch (requestError: any) {
            console.error("[SeoRankings] Error refreshing ranking:", requestError, requestError?.response?.data);
            setError(getApiErrorMessage(requestError));
        }
    };

    const remove = async (id: string) => {
        console.log("[SeoRankings] Removing keywordId:", id);
        try {
            const res = await api.delete(`/api/rankings/keywords/${id}`);
            console.log("[SeoRankings] Remove response:", res.data);
            await load();
        } catch (requestError: any) {
            console.error("[SeoRankings] Error removing keyword:", requestError, requestError?.response?.data);
            setError(getApiErrorMessage(requestError));
        }
    };


    return <div className="min-h-screen pt-16 md:pt-24 bg-background"><div className="max-w-6xl mx-auto px-4 sm:px-6 py-8"><SeoTabs /><div className="flex flex-col sm:flex-row justify-between gap-4 mb-7"><div><h1 className="font-display text-2xl font-semibold">Rankings orgánicos</h1><p className="text-sm text-muted-foreground mt-1">Posiciones verificadas con DataForSEO. “Sin ranking” significa que no apareció en el top 20 consultado.</p></div></div>{error && <div className="severity-critical p-3 rounded-[var(--radius-md)] flex gap-2 mb-5"><AlertCircle size={18} />{error}</div>}<form onSubmit={add} className="glass p-4 flex gap-3 mb-6"><input value={phrase} onChange={(event) => setPhrase(event.target.value)} placeholder="Ej. auditoría SEO" className="flex-1 bg-transparent outline-none text-sm" maxLength={180} /><button disabled={submitting || !projectId} className="bg-primary text-white px-4 py-2 rounded-[var(--radius-sm)] text-sm flex items-center gap-2 disabled:opacity-60">{submitting ? <Loader2 size={16} className="animate-spin" /> : <Plus size={16} />}Agregar</button></form>{!projectId ? <p className="text-muted-foreground">Primero elegí o creá un proyecto.</p> : loading ? <Loader2 className="animate-spin text-primary mx-auto mt-16" /> : <div className="bg-card border border-border rounded-[var(--radius-lg)] divide-y divide-border">{rankings.map((ranking) => <div key={ranking.id} className="p-4 flex items-center gap-4"><div className="min-w-0 flex-1"><p className="font-medium">{ranking.phrase}</p><p className="text-xs text-muted-foreground mt-1 truncate">{ranking.latest?.resultUrl || "Sin resultado en el top 20"}</p></div><div className="text-right"><p className="font-display text-xl font-semibold">{ranking.latest?.position ? `#${ranking.latest.position}` : "—"}</p><p className="text-xs text-muted-foreground">{ranking.latest ? new Date(ranking.latest.capturedAt).toLocaleDateString() : "sin medir"}</p></div><button onClick={() => refresh(ranking.id)} className="p-2 text-muted-foreground hover:text-primary" title="Actualizar"><RefreshCw size={17} /></button><button onClick={() => remove(ranking.id)} className="p-2 text-muted-foreground hover:text-danger" title="Quitar"><Trash2 size={17} /></button></div>)}{!rankings.length && <p className="p-7 text-sm text-muted-foreground">Agregá hasta las keywords que permita tu plan para medirlas manualmente.</p>}</div>}</div></div>;
}
