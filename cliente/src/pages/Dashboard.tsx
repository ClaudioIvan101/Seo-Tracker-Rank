import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
    Search,
    ArrowRight,
    ShieldCheck,
    Sparkles,
    Flame,
    Trophy,
    Loader2,
    AlertCircle,
} from "lucide-react";
import OnboardingChecklist from "../components/dashboard/OnboardingChecklist";
import { getApiErrorMessage, useAppContext } from "../context/AppContext";

type IntegrationStatus = {
    rankings: { configured: boolean; provider: string };
    googleSearchConsole: { configured: boolean };
    aiVisibility: { responseStorageConfigured: boolean; providers: Record<string, boolean> };
    siteAudit: { pageSpeedConfigured: boolean };
};

export default function Dashboard() {
    const { api } = useAppContext();

    const navigate = useNavigate();
    const [overview, setOverview] = useState<any>(null);
    const [loading, setLoading] = useState(true);
    const [url, setUrl] = useState("");
    const [loadError, setLoadError] = useState("");
    const [projects, setProjects] = useState<any[]>([]);
    const [activeProjectId, setActiveProjectId] = useState<string>("");
    const [integrations, setIntegrations] = useState<IntegrationStatus | null>(null);

    const loadOverview = async (projId: string) => {
        try {
            console.log("[Dashboard] Fetching overview for project:", projId);
            const res = await api.get(`/api/overview?projectId=${encodeURIComponent(projId)}`);
            console.log("[Dashboard] Overview data received:", res.data);
            setOverview(res.data);
        } catch (error) {
            console.error("[Dashboard] Error loading overview:", error);
            setLoadError(getApiErrorMessage(error, "No pudimos cargar la visión general del proyecto."));
        } finally {
            setLoading(false);
        }
    };

    const loadIntegrationStatus = async () => {
        try {
            const res = await api.get("/api/integrations/status");
            setIntegrations(res.data.integrations || null);
        } catch (error) {
            console.warn("[Dashboard] Integration status unavailable:", error);
        }
    };

    const initialize = async () => {
        try {
            const { data } = await api.get("/api/projects");
            if (!data.success || !data.projects?.length) {
                navigate("/onboarding", { replace: true });
                return;
            }
            setProjects(data.projects);

            const storedId = localStorage.getItem("activeProjectId");
            const current = data.projects.find((item: { _id: string }) => item._id === storedId) || data.projects[0];
            const pId = String(current._id);
            setActiveProjectId(pId);
            localStorage.setItem("activeProjectId", pId);

            await Promise.all([loadOverview(pId), loadIntegrationStatus()]);
        } catch (error) {
            console.error("[Dashboard] Project load error:", error);
            setLoadError(getApiErrorMessage(error, "No pudimos cargar tus proyectos."));
            setLoading(false);
        }
    };

    useEffect(() => {
        void initialize();
    }, []);

    const switchProject = async (newId: string) => {
        setActiveProjectId(newId);
        localStorage.setItem("activeProjectId", newId);
        setLoading(true);
        await Promise.all([loadOverview(newId), loadIntegrationStatus()]);
    };

    const handleQuickAnalyze = (e: React.FormEvent) => {
        e.preventDefault();
        if (url.trim()) {
            navigate(`/analyze?url=${encodeURIComponent(url)}`);
        }
    };

    if (loading) {
        return (
            <div className="min-h-screen pt-24 flex justify-center items-center">
                <Loader2 className="animate-spin text-primary" size={36} />
            </div>
        );
    }

    const health = overview?.healthScore ?? overview?.technical?.healthScore;
    const rankings = overview?.rankings;
    const geo = overview?.geo;
    const opps = overview?.opportunities;
    const onboarding = overview?.onboarding;
    const project = overview?.project;
    const integrationItems = integrations ? [
        { label: "Rankings", ready: integrations.rankings.configured, detail: integrations.rankings.configured ? "DataForSEO conectado" : "Configurá DataForSEO", to: "/seo/rankings" },
        { label: "Search Console", ready: integrations.googleSearchConsole.configured, detail: integrations.googleSearchConsole.configured ? "OAuth listo para conectar" : "Falta OAuth de Google", to: "/seo/google" },
        { label: "Visibilidad IA", ready: integrations.aiVisibility.responseStorageConfigured && Object.values(integrations.aiVisibility.providers).some(Boolean), detail: integrations.aiVisibility.responseStorageConfigured && Object.values(integrations.aiVisibility.providers).some(Boolean) ? "Proveedor disponible" : "Falta un proveedor o cifrado", to: "/ai-visibility" },
        { label: "Rendimiento", ready: integrations.siteAudit.pageSpeedConfigured, detail: integrations.siteAudit.pageSpeedConfigured ? "PageSpeed disponible" : "Opcional: PageSpeed no configurado", to: "/seo" },
    ] : [];

    return (
        <div className="min-h-screen pt-16 md:pt-24 pb-20 bg-background">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
                {/* Header & Project Selector */}
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
                    <div>
                        <div className="flex items-center gap-2 mb-1">
                            <h1 className="font-display text-2xl sm:text-3xl font-semibold text-foreground">
                                Centro de Mando · <span className="gradient-text">{project?.name || project?.domain}</span>
                            </h1>
                        </div>
                        <p className="text-sm text-muted-foreground">
                            Salud técnica, rankings orgánicos, visibilidad en IA y oportunidades priorizadas por evidencia.
                        </p>
                    </div>

                    {projects.length > 1 && (
                        <div className="flex items-center gap-2">
                            <span className="text-xs text-muted-foreground font-medium">Cambiar proyecto:</span>
                            <select
                                value={activeProjectId}
                                onChange={(e) => void switchProject(e.target.value)}
                                className="bg-card border border-border text-foreground text-xs rounded-[var(--radius-sm)] px-3 py-2 outline-none"
                            >
                                {projects.map((p) => (
                                    <option key={p._id} value={p._id}>
                                        {p.domain}
                                    </option>
                                ))}
                            </select>
                        </div>
                    )}
                </div>

                {loadError && (
                    <div className="severity-critical p-4 rounded-[var(--radius-md)] flex items-center gap-2 mb-6">
                        <AlertCircle size={18} />
                        <span>{loadError}</span>
                    </div>
                )}

                {/* Onboarding Checklist */}
                {onboarding && (
                    <OnboardingChecklist onboarding={onboarding} projectName={project?.domain || ""} />
                )}

                {integrationItems.length > 0 && (
                    <section className="bg-card border border-border rounded-[var(--radius-lg)] p-4 sm:p-5 mb-8">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 mb-3">
                            <div>
                                <h2 className="font-semibold text-sm">Conexiones de datos</h2>
                                <p className="text-xs text-muted-foreground">Solo muestra disponibilidad; nunca expone credenciales.</p>
                            </div>
                        </div>
                        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
                            {integrationItems.map((item) => (
                                <Link key={item.label} to={item.to} className="border border-border rounded-[var(--radius-sm)] p-3 hover:border-primary/40 transition-colors">
                                    <div className="flex justify-between gap-2 text-xs font-medium">
                                        <span>{item.label}</span>
                                        <span className={item.ready ? "text-emerald-500" : "text-amber-500"}>{item.ready ? "Listo" : "Pendiente"}</span>
                                    </div>
                                    <p className="text-xs text-muted-foreground mt-1">{item.detail}</p>
                                </Link>
                            ))}
                        </div>
                    </section>
                )}

                {/* 4 KPIs Ejecutivos */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
                    {/* KPI 1: Salud Técnica */}
                    <div className="bg-card border border-border p-5 rounded-[var(--radius-lg)] shadow-sm space-y-2 hover:border-primary/40 transition-colors">
                        <div className="flex items-center justify-between">
                            <span className="text-xs text-muted-foreground font-medium">Salud Técnica SEO</span>
                            <div className="w-8 h-8 rounded-full bg-emerald-500/10 text-emerald-400 flex items-center justify-center">
                                <ShieldCheck size={18} />
                            </div>
                        </div>
                        <div className="flex items-baseline gap-2">
                            <span className="text-3xl font-bold font-display text-foreground">
                                {health !== null && health !== undefined ? `${health}%` : "—"}
                            </span>
                            <span className="text-xs text-muted-foreground">
                                {overview?.technical?.issuesCount ? `${overview.technical.issuesCount} incidencias` : "Sin incidencias"}
                            </span>
                        </div>
                        <Link
                            to="/seo"
                            className="text-xs text-primary font-medium hover:underline inline-flex items-center gap-1 pt-1"
                        >
                            Ver auditoría SEO <ArrowRight size={12} />
                        </Link>
                    </div>

                    {/* KPI 2: Rankings Top 10 */}
                    <div className="bg-card border border-border p-5 rounded-[var(--radius-lg)] shadow-sm space-y-2 hover:border-primary/40 transition-colors">
                        <div className="flex items-center justify-between">
                            <span className="text-xs text-muted-foreground font-medium">Keywords en Top 10</span>
                            <div className="w-8 h-8 rounded-full bg-amber-500/10 text-amber-500 flex items-center justify-center">
                                <Trophy size={18} />
                            </div>
                        </div>
                        <div className="flex items-baseline gap-2">
                            <span className="text-3xl font-bold font-display text-foreground">
                                {rankings?.keywordsTop10Count ?? 0}
                            </span>
                            <span className="text-xs text-muted-foreground">
                                de {rankings?.trackedKeywordsCount ?? 0} monitoreadas
                            </span>
                        </div>
                        <Link
                            to="/seo/rankings"
                            className="text-xs text-primary font-medium hover:underline inline-flex items-center gap-1 pt-1"
                        >
                            Ver rankings y líderes <ArrowRight size={12} />
                        </Link>
                    </div>

                    {/* KPI 3: Visibilidad GEO */}
                    <div className="bg-card border border-border p-5 rounded-[var(--radius-lg)] shadow-sm space-y-2 hover:border-primary/40 transition-colors">
                        <div className="flex items-center justify-between">
                            <span className="text-xs text-muted-foreground font-medium">Visibilidad GEO (IA)</span>
                            <div className="w-8 h-8 rounded-full bg-indigo-500/10 text-indigo-400 flex items-center justify-center">
                                <Sparkles size={18} />
                            </div>
                        </div>
                        <div className="flex items-baseline gap-2">
                            <span className="text-3xl font-bold font-display text-foreground">
                                {geo?.shareOfMentions !== undefined ? `${geo.shareOfMentions}%` : "—"}
                            </span>
                            <span className="text-xs text-muted-foreground">
                                {geo?.brandMentionsCount ? `${geo.brandMentionsCount} menciones de marca` : "Share of Mentions"}
                            </span>
                        </div>
                        <Link
                            to="/ai-visibility"
                            className="text-xs text-primary font-medium hover:underline inline-flex items-center gap-1 pt-1"
                        >
                            Ver visibilidad GEO <ArrowRight size={12} />
                        </Link>
                    </div>

                    {/* KPI 4: Oportunidades Críticas */}
                    <div className="bg-card border border-border p-5 rounded-[var(--radius-lg)] shadow-sm space-y-2 hover:border-primary/40 transition-colors">
                        <div className="flex items-center justify-between">
                            <span className="text-xs text-muted-foreground font-medium">Oportunidades Activas</span>
                            <div className="w-8 h-8 rounded-full bg-rose-500/10 text-rose-400 flex items-center justify-center">
                                <Flame size={18} />
                            </div>
                        </div>
                        <div className="flex items-baseline gap-2">
                            <span className="text-3xl font-bold font-display text-foreground">
                                {opps?.totalOpen ?? 0}
                            </span>
                            <span className="text-xs text-rose-400 font-medium">
                                {opps?.criticalCount ? `${opps.criticalCount} críticas` : "Detectadas"}
                            </span>
                        </div>
                        <Link
                            to="/opportunities"
                            className="text-xs text-primary font-medium hover:underline inline-flex items-center gap-1 pt-1"
                        >
                            Ver todas las oportunidades <ArrowRight size={12} />
                        </Link>
                    </div>
                </div>

                {/* Grid Central: Top Oportunidades & Búsquedas Recientes */}
                <div className="grid lg:grid-cols-[1.4fr_.9fr] gap-6 mb-10">
                    {/* Top Oportunidades Prioritarias */}
                    <section className="bg-card border border-border rounded-[var(--radius-lg)] p-5 sm:p-6 shadow-sm space-y-4">
                        <div className="flex items-center justify-between">
                            <div>
                                <h2 className="font-semibold text-base sm:text-lg text-foreground flex items-center gap-2">
                                    <Flame size={18} className="text-primary" /> Oportunidades de Alto Impacto
                                </h2>
                                <p className="text-xs text-muted-foreground">
                                    Priorizadas según impacto, confianza, esfuerzo y evidencia disponible.
                                </p>
                            </div>
                            <Link to="/opportunities" className="text-xs text-primary font-medium hover:underline">
                                Ver todas ({opps?.totalOpen || 0})
                            </Link>
                        </div>

                        <div className="space-y-3">
                            {opps?.topOpportunities?.length ? (
                                opps.topOpportunities.map((opp: any) => (
                                    <div
                                        key={opp.id}
                                        className="p-4 rounded-[var(--radius-md)] border border-border hover:border-primary/40 bg-muted/20 transition-all flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3"
                                    >
                                        <div className="min-w-0 flex-1 space-y-1">
                                            <div className="flex items-center gap-2">
                                                <span
                                                    className={`text-[10px] px-2 py-0.5 rounded-full font-bold uppercase ${
                                                        opp.priority === "critical"
                                                            ? "bg-rose-500/10 text-rose-400"
                                                            : opp.priority === "high"
                                                            ? "bg-amber-500/10 text-amber-500"
                                                            : "bg-primary/10 text-primary"
                                                    }`}
                                                >
                                                    {opp.priority}
                                                </span>
                                                <span className="text-xs font-bold text-primary">
                                                    Score {opp.score}
                                                </span>
                                            </div>
                                            <h3 className="font-semibold text-xs sm:text-sm text-foreground">
                                                {opp.title}
                                            </h3>
                                            <p className="text-xs text-muted-foreground line-clamp-1">
                                                {opp.description}
                                            </p>
                                        </div>

                                        <Link
                                            to={`/opportunities/${opp.id}`}
                                            className="px-3.5 py-2 rounded-[var(--radius-sm)] bg-primary text-white text-xs font-medium inline-flex items-center gap-1.5 hover:bg-primary/90 shrink-0 shadow-sm"
                                        >
                                            <Sparkles size={13} />
                                            {opp.hasSolution ? "Ver detalle" : "Ver oportunidad"}
                                        </Link>
                                    </div>
                                ))
                            ) : (
                                <div className="text-center py-8 space-y-2">
                                    <Flame size={32} className="text-muted-foreground/40 mx-auto" />
                                    <p className="text-xs text-muted-foreground">
                                        No hay oportunidades pendientes para este proyecto.
                                    </p>
                                    <Link
                                        to="/opportunities"
                                        className="text-xs text-primary font-medium hover:underline inline-block"
                                    >
                                        Evaluar oportunidades ahora
                                    </Link>
                                </div>
                            )}
                        </div>
                    </section>

                    {/* Rankings & Competidores Recientes */}
                    <section className="bg-card border border-border rounded-[var(--radius-lg)] p-5 sm:p-6 shadow-sm space-y-4">
                        <div className="flex items-center justify-between">
                            <div>
                                <h2 className="font-semibold text-base sm:text-lg text-foreground flex items-center gap-2">
                                    <Trophy size={18} className="text-amber-500" /> Monitoreo de Rankings
                                </h2>
                                <p className="text-xs text-muted-foreground">
                                    Últimas consultas orgánicas de Google.
                                </p>
                            </div>
                            <Link to="/seo/rankings" className="text-xs text-primary font-medium hover:underline">
                                Gestionar
                            </Link>
                        </div>

                        <div className="divide-y divide-border/60">
                            {rankings?.recentRankings?.length ? (
                                rankings.recentRankings.map((r: any, idx: number) => (
                                    <div key={idx} className="py-3 flex items-center justify-between gap-3 text-xs">
                                        <div className="min-w-0 flex-1">
                                            <p className="font-medium text-foreground truncate">{r.phrase}</p>
                                            <p className="text-[11px] text-muted-foreground">
                                                {r.topLeaders?.length ? `${r.topLeaders.length} líderes detectados` : "Posición actualizada"}
                                            </p>
                                        </div>
                                        <div className="text-right shrink-0">
                                            <span
                                                className={`font-display text-sm font-bold ${
                                                    r.position && r.position <= 10
                                                        ? "text-primary"
                                                        : "text-muted-foreground"
                                                }`}
                                            >
                                                {r.position ? `#${r.position}` : "> 20"}
                                            </span>
                                        </div>
                                    </div>
                                ))
                            ) : (
                                <div className="text-center py-8 space-y-2">
                                    <Search size={32} className="text-muted-foreground/40 mx-auto" />
                                    <p className="text-xs text-muted-foreground">
                                        Aún no has agregado palabras clave a monitorear.
                                    </p>
                                    <Link
                                        to="/seo/rankings"
                                        className="text-xs text-primary font-medium hover:underline inline-block"
                                    >
                                        Agregar primera keyword
                                    </Link>
                                </div>
                            )}
                        </div>
                    </section>
                </div>

                {/* Quick Analyze Bar for single URL */}
                <div className="bg-card border border-border p-6 rounded-[var(--radius-lg)] shadow-sm">
                    <h3 className="font-semibold text-sm text-foreground mb-1">
                        Auditoría Rápida de URL Individual
                    </h3>
                    <p className="text-xs text-muted-foreground mb-4">
                        Inspecciona métricas de rendimiento, etiquetas meta y directivas de una URL de este proyecto.
                    </p>
                    <form onSubmit={handleQuickAnalyze} className="flex flex-col sm:flex-row gap-3">
                        <div className="flex-1 flex items-center gap-2 px-3 py-2.5 bg-muted/30 border border-border rounded-[var(--radius-sm)]">
                            <Search size={16} className="text-muted-foreground" />
                            <input
                                type="text"
                                value={url}
                                onChange={(e) => setUrl(e.target.value)}
                                placeholder="https://tudominio.com/pagina-a-auditar"
                                className="w-full bg-transparent text-xs sm:text-sm text-foreground outline-none placeholder:text-muted-foreground"
                            />
                        </div>
                        <button
                            type="submit"
                            className="bg-primary hover:bg-primary/90 text-white px-5 py-2.5 rounded-[var(--radius-sm)] text-xs font-medium flex items-center justify-center gap-2 transition-colors shadow-sm"
                        >
                            <span>Auditar URL</span>
                            <ArrowRight size={14} />
                        </button>
                    </form>
                </div>
            </div>
        </div>
    );
}
