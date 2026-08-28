import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import {
    AlertCircle,
    Loader2,
    Plus,
    RefreshCw,
    Trash2,
    ChevronDown,
    ChevronUp,
    ExternalLink,
    Trophy,
    Search,
    Globe,
} from "lucide-react";

import SeoTabs from "../components/seo/SeoTabs";
import { getApiErrorMessage, useAppContext } from "../context/AppContext";

type Leader = {
    position: number;
    title: string;
    url: string;
    domain: string;
    description?: string;
};

type Ranking = {
    id: string;
    phrase: string;
    lastCheckedAt: string | null;
    latest: null | {
        position: number | null;
        resultUrl: string;
        resultTitle?: string;
        resultDomain?: string;
        topLeaders?: Leader[];
        capturedAt: string;
        searchSettings: { locationName: string; languageCode: string; device: string };
    };
};

export default function SeoRankings() {
    const { api } = useAppContext();
    const [rankings, setRankings] = useState<Ranking[]>([]);
    const [phrase, setPhrase] = useState("");
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [refreshingId, setRefreshingId] = useState<string | null>(null);
    const [expandedKeywordId, setExpandedKeywordId] = useState<string | null>(null);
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

    useEffect(() => {
        void load();
    }, []);

    const add = async (event: FormEvent) => {
        event.preventDefault();
        console.log("[SeoRankings] Form submit 'Agregar', phrase:", phrase);

        if (!phrase.trim()) {
            console.warn("[SeoRankings] Phrase is empty");
            return;
        }

        let currentProjectId: string | null = projectId || localStorage.getItem("activeProjectId");
        if (!currentProjectId) {
            try {
                const res = await api.get("/api/projects");
                if (res.data?.projects?.length) {
                    const firstId = String(res.data.projects[0]._id);
                    currentProjectId = firstId;
                    localStorage.setItem("activeProjectId", firstId);
                }
            } catch (projectError) {
                console.error("[SeoRankings] Error finding fallback project:", projectError);
            }
        }

        if (!currentProjectId) {
            const msg = "Primero debes crear o seleccionar un proyecto.";
            setError(msg);
            return;
        }

        setSubmitting(true);
        setError("");

        try {
            const res = await api.post("/api/rankings/keywords", { projectId: currentProjectId, phrase });
            console.log("[SeoRankings] Keyword added successfully:", res.data);
            setPhrase("");
            await load();

            // Auto expand la nueva keyword agregada y hacer polling
            if (res.data?.keyword?.id) {
                setExpandedKeywordId(res.data.keyword.id);
            }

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
        setRefreshingId(id);
        console.log("[SeoRankings] Refreshing ranking for keywordId:", id);
        try {
            const res = await api.post(`/api/rankings/keywords/${id}/refresh`);
            console.log("[SeoRankings] Refresh response:", res.data);
            await load();
            setTimeout(() => void load(), 3000);
        } catch (requestError: any) {
            console.error("[SeoRankings] Error refreshing ranking:", requestError, requestError?.response?.data);
            setError(getApiErrorMessage(requestError));
        } finally {
            setTimeout(() => setRefreshingId(null), 1500);
        }
    };

    const remove = async (id: string) => {
        console.log("[SeoRankings] Removing keywordId:", id);
        try {
            await api.delete(`/api/rankings/keywords/${id}`);
            await load();
        } catch (requestError: any) {
            console.error("[SeoRankings] Error removing keyword:", requestError, requestError?.response?.data);
            setError(getApiErrorMessage(requestError));
        }
    };

    const toggleExpand = (id: string) => {
        setExpandedKeywordId((prev) => (prev === id ? null : id));
    };

    return (
        <div className="min-h-screen pt-16 md:pt-24 pb-20 bg-background">
            <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8">
                <SeoTabs />

                <div className="flex flex-col sm:flex-row justify-between gap-4 mb-7">
                    <div>
                        <h1 className="font-display text-2xl sm:text-3xl font-semibold flex items-center gap-2">
                            Rankings Orgánicos <span className="gradient-text">& Líderes de Google</span>
                        </h1>
                        <p className="text-sm text-muted-foreground mt-1">
                            Consulta la posición de tu web y descubre quiénes dominan el Top 10 de Google para cada palabra clave.
                        </p>
                    </div>
                </div>

                {error && (
                    <div className="severity-critical p-4 rounded-[var(--radius-md)] flex items-start gap-3 mb-6">
                        <AlertCircle size={18} className="shrink-0 mt-0.5" />
                        <div className="text-sm space-y-1">
                            <p>{error}</p>
                            {error.includes("verify your account") && (
                                <a
                                    href="https://app.dataforseo.com/"
                                    target="_blank"
                                    rel="noreferrer"
                                    className="text-primary underline font-medium inline-flex items-center gap-1"
                                >
                                    Verificar cuenta en DataForSEO <ExternalLink size={12} />
                                </a>
                            )}
                        </div>
                    </div>
                )}

                {/* Formulario Agregar Keyword */}
                <form onSubmit={add} className="glass p-4 flex gap-3 mb-6 rounded-[var(--radius-lg)]">
                    <div className="flex-1 flex items-center gap-2 px-2">
                        <Search size={18} className="text-muted-foreground" />
                        <input
                            value={phrase}
                            onChange={(event) => setPhrase(event.target.value)}
                            placeholder="Ej. paginas para mejorar mi seo, auditoría seo..."
                            className="flex-1 bg-transparent outline-none text-sm text-foreground placeholder:text-muted-foreground"
                            maxLength={180}
                        />
                    </div>
                    <button
                        disabled={submitting || !projectId}
                        className="bg-primary hover:bg-primary/90 text-white px-5 py-2.5 rounded-[var(--radius-sm)] text-sm font-medium flex items-center gap-2 transition-all disabled:opacity-60 shadow-sm"
                    >
                        {submitting ? <Loader2 size={16} className="animate-spin" /> : <Plus size={16} />}
                        Agregar Keyword
                    </button>
                </form>

                {!projectId ? (
                    <p className="text-muted-foreground text-center py-12">Primero elegí o creá un proyecto.</p>
                ) : loading ? (
                    <div className="py-20 flex justify-center">
                        <Loader2 className="animate-spin text-primary" size={32} />
                    </div>
                ) : (
                    <div className="space-y-4">
                        {rankings.map((ranking) => {
                            const isExpanded = expandedKeywordId === ranking.id;
                            const isRefreshing = refreshingId === ranking.id;
                            const leaders = ranking.latest?.topLeaders || [];
                            const hasPosition = ranking.latest?.position !== null && ranking.latest?.position !== undefined;

                            return (
                                <div
                                    key={ranking.id}
                                    className="bg-card border border-border rounded-[var(--radius-lg)] overflow-hidden transition-all shadow-sm"
                                >
                                    {/* Keyword Header Card */}
                                    <div className="p-5 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                                        <div className="min-w-0 flex-1 space-y-1">
                                            <div className="flex items-center gap-2">
                                                <h3 className="font-semibold text-base sm:text-lg text-foreground">
                                                    {ranking.phrase}
                                                </h3>
                                                {ranking.latest?.searchSettings?.locationName && (
                                                    <span className="text-[10px] px-2 py-0.5 rounded bg-muted/60 text-muted-foreground font-medium flex items-center gap-1">
                                                        <Globe size={10} /> {ranking.latest.searchSettings.locationName}
                                                    </span>
                                                )}
                                            </div>
                                            <p className="text-xs text-muted-foreground truncate">
                                                {ranking.latest?.resultUrl ? (
                                                    <span className="text-emerald-400 font-medium">
                                                        Tu URL posicionada: {ranking.latest.resultUrl}
                                                    </span>
                                                ) : ranking.latest ? (
                                                    "Tu web no figura en el Top 20 de Google para esta búsqueda"
                                                ) : (
                                                    "Aún sin medir — Pulsa el botón de actualizar"
                                                )}
                                            </p>
                                        </div>

                                        {/* Ranking & Actions */}
                                        <div className="flex items-center gap-4 w-full sm:w-auto justify-between sm:justify-end border-t sm:border-t-0 pt-3 sm:pt-0 border-border">
                                            <div className="text-left sm:text-right">
                                                <div className="flex items-center gap-1">
                                                    {hasPosition ? (
                                                        <span className="font-display text-2xl font-bold text-primary">
                                                            #{ranking.latest?.position}
                                                        </span>
                                                    ) : (
                                                        <span className="font-display text-lg font-semibold text-muted-foreground">
                                                            {ranking.latest ? "> 20" : "—"}
                                                        </span>
                                                    )}
                                                </div>
                                                <span className="text-[10px] text-muted-foreground">
                                                    {ranking.latest ? new Date(ranking.latest.capturedAt).toLocaleDateString() : "sin medir"}
                                                </span>
                                            </div>

                                            <div className="flex items-center gap-1.5">
                                                <button
                                                    onClick={() => toggleExpand(ranking.id)}
                                                    className={`px-3 py-1.5 rounded-full text-xs font-medium inline-flex items-center gap-1.5 transition-colors ${
                                                        isExpanded
                                                            ? "bg-primary text-white"
                                                            : "bg-muted text-muted-foreground hover:text-foreground"
                                                    }`}
                                                >
                                                    <Trophy size={13} />
                                                    {isExpanded ? "Ocultar Líderes" : "Ver Líderes"}
                                                    {isExpanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                                                </button>

                                                <button
                                                    onClick={() => refresh(ranking.id)}
                                                    disabled={isRefreshing}
                                                    className="p-2 rounded-full text-muted-foreground hover:text-primary hover:bg-muted transition-colors disabled:opacity-50"
                                                    title="Actualizar posición"
                                                >
                                                    <RefreshCw size={16} className={isRefreshing ? "animate-spin text-primary" : ""} />
                                                </button>

                                                <button
                                                    onClick={() => remove(ranking.id)}
                                                    className="p-2 rounded-full text-muted-foreground hover:text-danger hover:bg-danger/10 transition-colors"
                                                    title="Eliminar keyword"
                                                >
                                                    <Trash2 size={16} />
                                                </button>
                                            </div>
                                        </div>
                                    </div>

                                    {/* Expandable Leaders Section */}
                                    {isExpanded && (
                                        <div className="border-t border-border bg-muted/20 p-5 space-y-3 animate-fadeIn">
                                            <div className="flex justify-between items-center pb-2 border-b border-border/60">
                                                <div className="flex items-center gap-2 text-xs font-semibold text-foreground">
                                                    <Trophy size={15} className="text-amber-500" />
                                                    <span>Top 10 de Google para "{ranking.phrase}"</span>
                                                </div>
                                                <span className="text-[11px] text-muted-foreground">
                                                    {leaders.length ? `${leaders.length} competidores detectados` : "Sin datos de SERP aún"}
                                                </span>
                                            </div>

                                            {leaders.length > 0 ? (
                                                <div className="space-y-2">
                                                    {leaders.map((leader, index) => {
                                                        const isYou = ranking.latest?.position === leader.position;
                                                        return (
                                                            <div
                                                                key={index}
                                                                className={`p-3 rounded-[var(--radius-sm)] border text-xs flex items-start justify-between gap-3 transition-colors ${
                                                                    isYou
                                                                        ? "bg-primary/10 border-primary/40"
                                                                        : "bg-card border-border/80 hover:border-border"
                                                                }`}
                                                            >
                                                                <div className="flex items-start gap-3 min-w-0 flex-1">
                                                                    <span
                                                                        className={`w-6 h-6 rounded-full flex items-center justify-center font-bold text-xs shrink-0 ${
                                                                            leader.position === 1
                                                                                ? "bg-amber-500/20 text-amber-500"
                                                                                : leader.position === 2
                                                                                ? "bg-slate-300/30 text-slate-300"
                                                                                : leader.position === 3
                                                                                ? "bg-amber-700/20 text-amber-600"
                                                                                : "bg-muted text-muted-foreground"
                                                                        }`}
                                                                    >
                                                                        #{leader.position}
                                                                    </span>

                                                                    <div className="min-w-0 flex-1 space-y-0.5">
                                                                        <div className="flex items-center gap-2">
                                                                            <span className="font-semibold text-foreground truncate">
                                                                                {leader.title || leader.url}
                                                                            </span>
                                                                            {isYou && (
                                                                                <span className="px-2 py-0.5 rounded-full bg-primary text-white text-[10px] font-bold uppercase">
                                                                                    Tu Sitio
                                                                                </span>
                                                                            )}
                                                                        </div>
                                                                        <p className="text-[11px] text-muted-foreground truncate">
                                                                            {leader.domain} · {leader.url}
                                                                        </p>
                                                                        {leader.description && (
                                                                            <p className="text-[11px] text-muted-foreground/80 line-clamp-2 pt-1">
                                                                                {leader.description}
                                                                            </p>
                                                                        )}
                                                                    </div>
                                                                </div>

                                                                <a
                                                                    href={leader.url}
                                                                    target="_blank"
                                                                    rel="noreferrer"
                                                                    className="text-muted-foreground hover:text-primary p-1 shrink-0"
                                                                    title="Ver página"
                                                                >
                                                                    <ExternalLink size={14} />
                                                                </a>
                                                            </div>
                                                        );
                                                    })}
                                                </div>
                                            ) : (
                                                <div className="text-center py-6 space-y-2">
                                                    <p className="text-xs text-muted-foreground">
                                                        Aún no se han capturado los resultados del Top 10 para esta keyword.
                                                    </p>
                                                    <button
                                                        onClick={() => refresh(ranking.id)}
                                                        disabled={isRefreshing}
                                                        className="bg-primary text-white text-xs px-3.5 py-1.5 rounded-full inline-flex items-center gap-1.5 hover:bg-primary/90"
                                                    >
                                                        <RefreshCw size={12} className={isRefreshing ? "animate-spin" : ""} />
                                                        Consultar Top 10 Ahora
                                                    </button>
                                                </div>
                                            )}
                                        </div>
                                    )}
                                </div>
                            );
                        })}

                        {!rankings.length && (
                            <div className="bg-card border border-border rounded-[var(--radius-lg)] p-12 text-center space-y-3">
                                <Search size={36} className="text-muted-foreground/60 mx-auto" />
                                <h3 className="font-semibold text-base">No tienes keywords monitoreadas</h3>
                                <p className="text-xs sm:text-sm text-muted-foreground max-w-md mx-auto">
                                    Ingresa una palabra clave en el cuadro superior para descubrir qué páginas lideran el Top 10 en Google y en qué posición se encuentra tu dominio.
                                </p>
                            </div>
                        )}
                    </div>
                )}
            </div>
        </div>
    );
}
