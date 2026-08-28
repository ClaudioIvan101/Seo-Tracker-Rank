import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
    Flame,
    Sparkles,
    ArrowRight,
    Loader2,
    RefreshCw,
    AlertCircle,
    CheckCircle2,
    Clock,
    Layers,
    Bot,
    Search,
    ShieldAlert,
} from "lucide-react";
import { getApiErrorMessage, useAppContext } from "../context/AppContext";

type Evidence = {
    sourceType: string;
    metric: string;
    details: any;
    capturedAt: string;
};

type Opportunity = {
    _id: string;
    title: string;
    description: string;
    type: string;
    category: "technical" | "seo" | "ai_search" | "competitors";
    status: "open" | "in_progress" | "completed" | "dismissed";
    priority: "critical" | "high" | "medium" | "low";
    impact: "high" | "medium" | "low";
    confidence: number;
    effort: "low" | "medium" | "high";
    score: number;
    targetUrl?: string;
    targetQuery?: string;
    competitorName?: string;
    evidence: Evidence[];
    recommendedActions: string[];
    createdAt: string;
};

export default function Opportunities() {
    const { api } = useAppContext();
    const projectId = localStorage.getItem("activeProjectId");
    const [opportunities, setOpportunities] = useState<Opportunity[]>([]);
    const [categoryFilter, setCategoryFilter] = useState<string>("all");
    const [statusFilter, setStatusFilter] = useState<string>("all");
    const [loading, setLoading] = useState(true);
    const [evaluating, setEvaluating] = useState(false);
    const [error, setError] = useState("");

    const loadOpportunities = async () => {
        if (!projectId) {
            setLoading(false);
            return;
        }
        try {
            const params = new URLSearchParams({ projectId });
            if (categoryFilter !== "all") params.append("category", categoryFilter);
            if (statusFilter !== "all") params.append("status", statusFilter);

            const res = await api.get(`/api/opportunities?${params.toString()}`);
            setOpportunities(res.data.opportunities || []);
        } catch (err) {
            setError(getApiErrorMessage(err, "No pudimos cargar las oportunidades."));
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        void loadOpportunities();
    }, [projectId, categoryFilter, statusFilter]);

    const handleEvaluate = async () => {
        if (!projectId) return;
        setEvaluating(true);
        setError("");
        try {
            const res = await api.post("/api/opportunities/evaluate", { projectId });
            setOpportunities(res.data.opportunities || []);
        } catch (err) {
            setError(getApiErrorMessage(err, "No pudimos evaluar nuevas oportunidades."));
        } finally {
            setEvaluating(false);
        }
    };

    const getCategoryBadge = (category: string) => {
        switch (category) {
            case "technical":
                return (
                    <span className="inline-flex items-center gap-1 text-xs px-2.5 py-0.5 rounded-full bg-amber-500/10 text-amber-500 font-medium">
                        <ShieldAlert size={12} /> Técnico
                    </span>
                );
            case "seo":
                return (
                    <span className="inline-flex items-center gap-1 text-xs px-2.5 py-0.5 rounded-full bg-blue-500/10 text-blue-500 font-medium">
                        <Search size={12} /> SEO Google
                    </span>
                );
            case "ai_search":
                return (
                    <span className="inline-flex items-center gap-1 text-xs px-2.5 py-0.5 rounded-full bg-purple-500/10 text-purple-500 font-medium">
                        <Bot size={12} /> Búsqueda IA
                    </span>
                );
            case "competitors":
                return (
                    <span className="inline-flex items-center gap-1 text-xs px-2.5 py-0.5 rounded-full bg-rose-500/10 text-rose-500 font-medium">
                        <Layers size={12} /> Competidores
                    </span>
                );
            default:
                return null;
        }
    };

    const getStatusBadge = (status: string) => {
        switch (status) {
            case "in_progress":
                return (
                    <span className="inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded-full bg-blue-500/10 text-blue-400">
                        <Clock size={11} /> En Progreso
                    </span>
                );
            case "completed":
                return (
                    <span className="inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400">
                        <CheckCircle2 size={11} /> Completada
                    </span>
                );
            case "dismissed":
                return (
                    <span className="inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded-full bg-muted text-muted-foreground">
                        Descartada
                    </span>
                );
            default:
                return (
                    <span className="inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded-full bg-primary/10 text-primary">
                        Abierta
                    </span>
                );
        }
    };

    if (loading) {
        return (
            <div className="min-h-screen pt-24 flex justify-center items-center">
                <Loader2 className="animate-spin text-primary" size={32} />
            </div>
        );
    }

    if (!projectId) {
        return (
            <div className="min-h-screen pt-24 max-w-5xl mx-auto px-4 text-center">
                <p className="text-muted-foreground">Seleccioná o creá un proyecto antes de ver las oportunidades.</p>
            </div>
        );
    }

    const highImpactCount = opportunities.filter((o) => o.impact === "high").length;
    const avgScore = opportunities.length
        ? Math.round(opportunities.reduce((sum, o) => sum + o.score, 0) / opportunities.length)
        : 0;

    return (
        <div className="min-h-screen pt-16 md:pt-20 pb-16 bg-background">
            <div className="max-w-6xl mx-auto px-4 sm:px-6">
                {/* Header */}
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-8 pt-4">
                    <div>
                        <h1 className="font-display text-2xl sm:text-3xl font-semibold flex items-center gap-2">
                            Opportunity <span className="gradient-text">Engine</span>
                        </h1>
                        <p className="text-sm text-muted-foreground mt-1">
                            Acciones de alto impacto priorizadas a partir de auditorías, Search Console, Rankings y Visibilidad IA.
                        </p>
                    </div>
                    <button
                        onClick={handleEvaluate}
                        disabled={evaluating}
                        className="bg-primary hover:bg-primary/90 text-white px-4 py-2.5 rounded-[var(--radius-sm)] text-sm font-medium flex items-center gap-2 transition-all disabled:opacity-60 shadow-sm"
                    >
                        {evaluating ? <Loader2 size={16} className="animate-spin" /> : <RefreshCw size={16} />}
                        Re-evaluar oportunidades
                    </button>
                </div>

                {error && (
                    <div className="severity-critical p-4 rounded-[var(--radius-md)] flex items-center gap-3 mb-6">
                        <AlertCircle size={18} className="shrink-0" />
                        <span className="text-sm">{error}</span>
                    </div>
                )}

                {/* Métricas Resumen */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
                    <div className="glass p-4 rounded-[var(--radius-md)]">
                        <span className="text-xs text-muted-foreground uppercase font-medium tracking-wider">Oportunidades</span>
                        <div className="text-2xl font-bold font-display mt-1">{opportunities.length}</div>
                        <p className="text-xs text-muted-foreground mt-1">Detectadas para este proyecto</p>
                    </div>
                    <div className="glass p-4 rounded-[var(--radius-md)]">
                        <span className="text-xs text-muted-foreground uppercase font-medium tracking-wider">Alto Impacto</span>
                        <div className="text-2xl font-bold font-display mt-1 text-primary">{highImpactCount}</div>
                        <p className="text-xs text-muted-foreground mt-1">Prioridad recomendada</p>
                    </div>
                    <div className="glass p-4 rounded-[var(--radius-md)]">
                        <span className="text-xs text-muted-foreground uppercase font-medium tracking-wider">Score Promedio</span>
                        <div className="text-2xl font-bold font-display mt-1">{avgScore} <span className="text-sm text-muted-foreground font-normal">/ 100</span></div>
                        <p className="text-xs text-muted-foreground mt-1">Basado en impacto vs esfuerzo</p>
                    </div>
                </div>

                {/* Filtros */}
                <div className="flex flex-wrap gap-2 mb-6 pb-2 border-b border-border items-center justify-between">
                    <div className="flex flex-wrap gap-1.5">
                        {[
                            { id: "all", label: "Todas" },
                            { id: "technical", label: "Técnico" },
                            { id: "seo", label: "SEO Google" },
                            { id: "ai_search", label: "Búsqueda IA" },
                            { id: "competitors", label: "Competidores" },
                        ].map((cat) => (
                            <button
                                key={cat.id}
                                onClick={() => setCategoryFilter(cat.id)}
                                className={`px-3 py-1.5 rounded-full text-xs font-medium transition-all ${
                                    categoryFilter === cat.id
                                        ? "bg-primary text-white"
                                        : "bg-muted/50 text-muted-foreground hover:text-foreground"
                                }`}
                            >
                                {cat.label}
                            </button>
                        ))}
                    </div>

                    <div className="flex items-center gap-2">
                        <span className="text-xs text-muted-foreground">Estado:</span>
                        <select
                            value={statusFilter}
                            onChange={(e) => setStatusFilter(e.target.value)}
                            className="bg-card border border-border text-xs rounded-[var(--radius-sm)] px-2.5 py-1 text-foreground outline-none"
                        >
                            <option value="all">Todos los estados</option>
                            <option value="open">Abiertas</option>
                            <option value="in_progress">En Progreso</option>
                            <option value="completed">Completadas</option>
                            <option value="dismissed">Descartadas</option>
                        </select>
                    </div>
                </div>

                {/* Lista de Oportunidades */}
                <div className="space-y-4">
                    {opportunities.map((opp) => (
                        <article
                            key={opp._id}
                            className="bg-card border border-border rounded-[var(--radius-lg)] p-5 hover:border-primary/40 transition-all shadow-sm"
                        >
                            <div className="flex flex-col sm:flex-row justify-between items-start gap-4">
                                <div className="space-y-2 flex-1">
                                    <div className="flex flex-wrap items-center gap-2">
                                        {getCategoryBadge(opp.category)}
                                        {getStatusBadge(opp.status)}
                                        <span className="text-xs text-muted-foreground">
                                            Esfuerzo: <strong className="capitalize">{opp.effort}</strong>
                                        </span>
                                    </div>
                                    <h2 className="font-semibold text-base sm:text-lg text-foreground">
                                        {opp.title}
                                    </h2>
                                    <p className="text-sm text-muted-foreground leading-relaxed">
                                        {opp.description}
                                    </p>

                                    {/* Evidencia resumida */}
                                    {opp.evidence.length > 0 && (
                                        <div className="pt-2 flex flex-wrap gap-2">
                                            {opp.evidence.map((ev, i) => (
                                                <span
                                                    key={i}
                                                    className="inline-flex items-center gap-1 text-xs px-2.5 py-1 rounded bg-muted/60 text-muted-foreground font-mono"
                                                >
                                                    {ev.metric}
                                                </span>
                                            ))}
                                        </div>
                                    )}
                                </div>

                                {/* Score & Action */}
                                <div className="flex sm:flex-col items-center sm:items-end justify-between w-full sm:w-auto shrink-0 gap-3 border-t sm:border-t-0 pt-3 sm:pt-0 border-border">
                                    <div className="flex items-center gap-1.5">
                                        <Flame size={16} className="text-amber-500" />
                                        <span className="font-display font-bold text-lg text-foreground">
                                            {opp.score}
                                        </span>
                                        <span className="text-xs text-muted-foreground">/100</span>
                                    </div>
                                    <Link
                                        to={`/opportunities/${opp._id}`}
                                        className="inline-flex items-center gap-1.5 text-xs font-medium text-primary hover:underline"
                                    >
                                        Ver Solución <ArrowRight size={14} />
                                    </Link>
                                </div>
                            </div>
                        </article>
                    ))}

                    {!opportunities.length && (
                        <div className="text-center py-16 bg-card border border-border rounded-[var(--radius-lg)] p-8">
                            <Sparkles size={36} className="text-primary/60 mx-auto mb-3" />
                            <h3 className="font-semibold text-lg">No hay oportunidades pendientes</h3>
                            <p className="text-sm text-muted-foreground max-w-md mx-auto mt-1 mb-6">
                                Ejecutá auditorías de sitio, mediciones de keywords o consultas en IA para que el motor identifique oportunidades automáticamente.
                            </p>
                            <button
                                onClick={handleEvaluate}
                                disabled={evaluating}
                                className="bg-primary text-white text-xs px-4 py-2 rounded-full inline-flex items-center gap-2 hover:bg-primary/90"
                            >
                                <RefreshCw size={14} /> Evaluar Ahora
                            </button>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
