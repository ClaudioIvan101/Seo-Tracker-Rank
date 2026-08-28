import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { Clock, Trash2, ExternalLink, Search, AlertCircle, Loader2, Filter, ArrowUpDown } from "lucide-react";
import ScoreGauge from "../components/ScoreGauge";

import { useAppContext } from "../context/AppContext";

interface AnalysisItem {
    _id: string;
    url: string;
    overallScore: number | null;
    scoringStatus?: "pending" | "completed" | null;
    status: string;
    createdAt: string;
    categories: {
        seo: number;
        performance: number;
        accessibility: number;
        bestPractices: number;
    };
}

export default function History() {
    const { api } = useAppContext();
    const [analyses, setAnalyses] = useState<AnalysisItem[]>([]);
    const [loading, setLoading] = useState(true);
    const [page, setPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const [deleting, setDeleting] = useState<string | null>(null);
    const [searchQuery, setSearchQuery] = useState("");
    const [statusFilter, setStatusFilter] = useState("all");
    const [sortBy, setSortBy] = useState("newest");
    const [error, setError] = useState<string | null>(null);
    const fetchAnalyses = async () => {
        try {
            const projectId = localStorage.getItem("activeProjectId");
            if (!projectId) throw new Error("Seleccioná un proyecto antes de ver el historial");

            const res = await api.get(`/api/analysis?page=${page}&limit=12&projectId=${encodeURIComponent(projectId)}`);
            if (res.data.success) {
                setAnalyses(res.data.analyses || []);
                setTotalPages(res.data.pagination?.pages || res.data.pagination?.totalPages || 1);
            } else {
                setError(res.data.message || "Failed to load analysis history");
            }
        } catch (error: any) {
            console.error("Error fetching analysis history:", error);
            setError(error?.response?.data?.message || error.message || "Failed to load analysis history");
        } finally {
            setLoading(false);
        }
    };

    const handleDelete = async (id: string) => {
        if (!confirm("¿Deseas eliminar este análisis?")) return;
        setDeleting(id);
        try {
            await api.delete(`/api/analysis/${id}`);
            setAnalyses((prev) => prev.filter((a) => a._id !== id));
        } catch (error: any) {
            console.error("Error deleting analysis:", error);
            setError(error?.response?.data?.message || error.message || "Error al eliminar el análisis");
        } finally {
            setDeleting(null);
        }
    };

    const getScoreClass = (s: number) => {
        if (s >= 80) return "score-good";
        if (s >= 50) return "score-medium";
        return "score-poor";
    };

    const hasScore = (analysis: AnalysisItem) => analysis.status === "completed" && analysis.scoringStatus !== "pending" && typeof analysis.overallScore === "number";

    let processedData = [...analyses];

    if (searchQuery) {
        processedData = processedData.filter((a) => a.url.toLowerCase().includes(searchQuery.toLowerCase()));
    }

    if (statusFilter !== "all") {
        processedData = processedData.filter((a) => a.status === statusFilter);
    }

    processedData.sort((a, b) => {
        if (sortBy === "newest") {
            return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
        } else if (sortBy === "oldest") {
            return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
        } else if (sortBy === "score_high") {
            return (b.overallScore ?? -1) - (a.overallScore ?? -1);
        } else if (sortBy === "score_low") {
            return (a.overallScore ?? -1) - (b.overallScore ?? -1);
        }
        return 0;
    });

    useEffect(() => {
        (async () => await fetchAnalyses())();
    }, [page]);

    return (
        <div className="min-h-screen pt-16 md:pt-24 bg-background">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
                {/* Header */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
                    <div>
                        <h1 className="font-display text-2xl sm:text-3xl font-semibold text-foreground" style={{ letterSpacing: '-0.015em' }}>
                            Historial de <span className="gradient-text">Análisis</span>
                        </h1>
                        <p className="text-muted-foreground text-[15px] mt-1">Consulta y gestiona todas tus auditorías SEO anteriores.</p>
                    </div>
                    <Link to="/analyze" className="bg-primary px-5 py-2.5 text-[15px] font-medium text-white hover:bg-primary-dark transition-colors self-start" style={{ borderRadius: 'var(--radius-sm)' }}>
                        Nuevo Análisis
                    </Link>
                </div>

                {error && (
                    <div className="mb-6 px-4 py-3 severity-critical text-[15px] flex items-center gap-2" style={{ borderRadius: 'var(--radius-md)' }}>
                        <AlertCircle size={18} className="shrink-0" />
                        {error}
                    </div>
                )}

                {/* Filters Row */}
                <div className="mb-6 flex flex-col md:flex-row gap-3" style={{ animationDelay: "100ms" }}>
                    <div className="glass px-4 py-2.5 flex items-center gap-2 flex-1" style={{ borderRadius: 'var(--radius-md)' }}>
                        <Search size={18} className="text-muted-foreground" />
                        <input type="text" value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} placeholder="Buscar por URL..." className="bg-transparent text-[15px] text-foreground placeholder-muted-foreground outline-none flex-1" id="history-search-input" />
                    </div>

                    <div className="flex gap-3">
                        <div className="glass px-4 py-2.5 flex items-center gap-2" style={{ borderRadius: 'var(--radius-md)' }}>
                            <Filter size={16} className="text-muted-foreground" />
                            <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="bg-transparent text-[15px] text-foreground outline-none appearance-none pr-4 cursor-pointer">
                                <option value="all" className="bg-background">
                                    Todos los Estados
                                </option>
                                <option value="completed" className="bg-background">
                                    Completado
                                </option>
                                <option value="queued" className="bg-background">
                                    En cola
                                </option>
                                <option value="running" className="bg-background">
                                    En proceso
                                </option>
                                <option value="failed" className="bg-background">
                                    Fallido
                                </option>
                            </select>
                        </div>
                        <div className="glass px-4 py-2.5 flex items-center gap-2" style={{ borderRadius: 'var(--radius-md)' }}>
                            <ArrowUpDown size={16} className="text-muted-foreground" />
                            <select value={sortBy} onChange={(e) => setSortBy(e.target.value)} className="bg-transparent text-[15px] text-foreground outline-none appearance-none pr-4 cursor-pointer">
                                <option value="newest" className="bg-background">
                                    Más recientes
                                </option>
                                <option value="oldest" className="bg-background">
                                    Más antiguos
                                </option>
                                <option value="score_high" className="bg-background">
                                    Mayor puntuación
                                </option>
                                <option value="score_low" className="bg-background">
                                    Menor puntuación
                                </option>
                            </select>
                        </div>
                    </div>
                </div>

                {/* List */}
                {loading ? (
                    <div className="flex items-center justify-center py-30">
                        <div className="size-7 border-2 border-primary border-t-transparent rounded-full animate-spin" />
                    </div>
                ) : processedData.length === 0 ? (
                    <div className="glass p-12 text-center">
                        <Search size={48} className="mx-auto text-muted-foreground mb-4 opacity-50" />
                        <h3 className="text-lg font-semibold text-foreground mb-2">{searchQuery ? "No se encontraron análisis" : "Aún no hay análisis"}</h3>
                        <p className="text-[15px] text-muted-foreground">{searchQuery ? "Intenta con otro término de búsqueda." : "Realiza tu primera auditoría SEO para verla aquí."}</p>
                    </div>
                ) : (
                    <div className="space-y-3" style={{ animationDelay: "200ms" }}>
                        {processedData.map((a) => (
                            <div key={a._id} className="bg-card border border-border p-4 sm:p-5 flex flex-col sm:flex-row items-start sm:items-center gap-4 hover:bg-muted/50 transition-all group" style={{ borderRadius: 'var(--radius-md)' }}>
                                {/* Score */}
                                <div className="shrink-0">
                                    {hasScore(a) ? (
                                        <ScoreGauge score={a.overallScore ?? 0} size={52} strokeWidth={4} />
                                    ) : a.status === "completed" ? (
                                        <div className="w-[52px] h-[52px] rounded-full bg-card border border-border flex items-center justify-center text-lg font-semibold text-muted-foreground" title="Puntaje pendiente">—</div>
                                    ) : a.status === "queued" || a.status === "running" ? (
                                        <div className="w-[52px] h-[52px] rounded-full bg-card border border-border flex items-center justify-center">
                                            <Loader2 size={20} className="text-primary animate-spin" />
                                        </div>
                                    ) : (
                                        <div className="w-[52px] h-[52px] rounded-full bg-card border border-border flex items-center justify-center">
                                            <AlertCircle size={20} className="text-danger" />
                                        </div>
                                    )}
                                </div>

                                {/* URL + Meta */}
                                <div className="flex-1 min-w-0">
                                    <Link to={`/report/${a._id}`} className="text-[15px] font-medium text-foreground hover:text-primary transition-colors truncate block">
                                        {(() => {
                                            try {
                                                return new URL(a.url.startsWith("http") ? a.url : `https://${a.url}`).hostname;
                                            } catch {
                                                return a.url;
                                            }
                                        })()}
                                    </Link>
                                    <p className="text-[13px] text-muted-foreground truncate mt-0.5">{a.url}</p>
                                    <div className="flex items-center gap-3 mt-1.5">
                                        <span className="text-[12px] text-muted-foreground flex items-center gap-1">
                                            <Clock size={12} />
                                            {new Date(a.createdAt).toLocaleDateString()}
                                        </span>
                                        <span className={`text-[12px] px-2 py-0.5 rounded-full ${a.status === "completed" ? "bg-success/10 text-success" : a.status === "queued" || a.status === "running" ? "bg-primary/10 text-primary" : "bg-danger/10 text-danger"}`}>
                                            {a.status === "completed" ? "Completado" : a.status === "queued" ? "En cola" : a.status === "running" ? "En proceso" : "Fallido"}
                                        </span>
                                    </div>
                                </div>

                                {/* Category scores */}
                                {hasScore(a) && (
                                    <div className="hidden lg:grid grid-cols-4 gap-4">
                                        {[
                                            { label: "SEO", value: a.categories?.seo || 0 },
                                            { label: "Rend", value: a.categories?.performance || 0 },
                                            { label: "Acces", value: a.categories?.accessibility || 0 },
                                            { label: "BP", value: a.categories?.bestPractices || 0 },
                                        ].map((c) => (
                                            <div key={c.label} className="text-center w-12">
                                                <p className={`text-[15px] font-bold ${getScoreClass(c.value)}`}>{c.value}</p>
                                                <p className="text-[10px] text-muted-foreground">{c.label}</p>
                                            </div>
                                        ))}
                                    </div>
                                )}

                                {/* Actions */}
                                <div className="flex items-center gap-2 shrink-0">
                                    <Link to={`/report/${a._id}`} className="p-2 rounded-[var(--radius-sm)] hover:bg-muted text-muted-foreground hover:text-primary transition-all" title="Ver Reporte">
                                        <ExternalLink size={16} />
                                    </Link>
                                    <button onClick={() => handleDelete(a._id)} disabled={deleting === a._id} className="p-2 rounded-[var(--radius-sm)] hover:bg-danger/10 text-muted-foreground hover:text-danger transition-all disabled:opacity-50" title="Eliminar">
                                        {deleting === a._id ? <Loader2 size={16} className="animate-spin" /> : <Trash2 size={16} />}
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>
                )}

                {/* Pagination */}
                {totalPages > 1 && (
                    <div className="flex items-center justify-center gap-2 mt-8">
                        <button onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page === 1} className="px-4 py-2 glass text-[15px] text-foreground disabled:opacity-30 hover:bg-muted/50 transition-all" style={{ borderRadius: 'var(--radius-sm)' }}>
                            Anterior
                        </button>
                        <span className="px-4 py-2 text-[15px] text-muted-foreground">
                            Página {page} de {totalPages}
                        </span>
                        <button onClick={() => setPage((p) => Math.min(totalPages, p + 1))} disabled={page === totalPages} className="px-4 py-2 glass text-[15px] text-foreground disabled:opacity-30 hover:bg-muted/50 transition-all" style={{ borderRadius: 'var(--radius-sm)' }}>
                            Siguiente
                        </button>
                    </div>
                )}
            </div>
        </div>
    );
}
