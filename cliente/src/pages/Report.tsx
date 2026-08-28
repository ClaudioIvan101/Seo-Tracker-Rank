import { useState, useEffect } from "react";
import { useParams, Link } from "react-router-dom";
import ScoreGauge from "../components/ScoreGauge";
import IssueCard from "../components/IssueCard";
import { ArrowLeft, Globe, Clock, FileText, Image, Link2, Heading, Tag, AlertCircle, ExternalLink, Type, Search } from "lucide-react";

import { getApiErrorMessage, useAppContext } from "../context/AppContext";

interface AnalysisData {
    _id: string;
    url: string;
    overallScore: number | null;
    scoringStatus?: "pending" | "completed" | null;
    status: string;
    createdAt: string;
    finalUrl?: string;
    httpStatus?: number;
    contentType?: string;
    loadTime: number;
    pageSize: number;
    wordCount: number;
    categories: {
        seo: number;
        performance: number;
        accessibility: number;
        bestPractices: number;
    };
    metaData: {
        title?: string;
        description?: string;
        canonical?: string;
        canonicalUrl?: string;
        robots?: string;
        ogTitle?: string;
        ogDescription?: string;
        ogType?: string;
        ogImage?: string;
        twitterCard?: string;
        viewport?: string;
        charset?: string;
    };
    headings: {
        h1: number;
        h2: number;
        h3: number;
        h4: number;
        h5: number;
        h6: number;
        h1Texts: string[];
    };
    links: {
        internal: number;
        external: number;
        total: number;
    };
    images: {
        total: number;
        missingAlt: number;
        withAlt: number;
    };
    keywords: { word: string; count: number; density: number }[];
    issues: { code?: string; severity: string; category: string; message: string; evidence?: string; recommendation: string }[];
    issueSummary?: { critical: number; warning: number; info: number };
}

export default function Report() {
    const { api } = useAppContext();
    const { id } = useParams();
    const [analysis, setAnalysis] = useState<AnalysisData | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [activeTab, setActiveTab] = useState("overview");

    const fetchAnalysis = async () => {
        try {
            const res = await api.get(`/api/analysis/${id}`);
            if (res.data.success) {
                const data = res.data.analysis;
                if (!data) {
                    setError("Analysis not found");
                    setLoading(false);
                    return;
                }
                if (data.status === "queued" || data.status === "running") {
                    // Poll for completion if still in progress
                    setTimeout(fetchAnalysis, 2000);
                    return;
                }
                setAnalysis(data);
                setLoading(false);
            } else {
                setError(res.data.message || "Failed to load analysis");
                setLoading(false);
            }
        } catch (error) {
            console.error("Error fetching analysis:", error);
            setError(getApiErrorMessage(error, "No pudimos cargar el reporte."));
            setLoading(false);
        }
    };

    const getScoreClass = (s: number) => {
        if (s >= 80) return "score-good";
        if (s >= 50) return "score-medium";
        return "score-poor";
    };

    const getScoreBgClass = (s: number) => {
        if (s >= 80) return "score-bg-good";
        if (s >= 50) return "score-bg-medium";
        return "score-bg-poor";
    };

    useEffect(() => {
        (async () => await fetchAnalysis())();
    }, [id]);

    if (loading) {
        return (
            <div className="min-h-screen bg-background flex items-center justify-center">
                <div className="text-center">
                    <div className="size-7 border-2 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4" />
                    <p className="text-muted-foreground text-sm">Cargando reporte...</p>
                </div>
            </div>
        );
    }

    if (error || !analysis) {
        return (
            <div className="min-h-screen bg-background flex items-center justify-center">
                <div className="text-center bg-card border border-border p-10" style={{ borderRadius: 'var(--radius-lg)', boxShadow: 'var(--shadow)' }}>
                    <AlertCircle size={48} className="mx-auto text-danger mb-4" />
                    <h2 className="text-xl font-bold text-foreground mb-2 font-display">Reporte No Encontrado</h2>
                    <p className="text-muted-foreground text-[15px] mb-6">{error || "Este análisis no existe o fue eliminado."}</p>
                    <Link to="/dashboard" className="bg-primary px-5 py-2.5 text-[15px] font-medium text-white inline-block hover:bg-primary-dark transition-colors" style={{ borderRadius: 'var(--radius-sm)' }}>
                        Volver al Panel
                    </Link>
                </div>
            </div>
        );
    }

    if (analysis.status === "failed") {
        return (
            <div className="min-h-screen bg-background flex items-center justify-center">
                <div className="text-center bg-card border border-border p-10" style={{ borderRadius: 'var(--radius-lg)', boxShadow: 'var(--shadow)' }}>
                    <AlertCircle size={48} className="mx-auto text-danger mb-4" />
                    <h2 className="text-xl font-bold text-foreground mb-2 font-display">Análisis Fallido</h2>
                    <p className="text-muted-foreground text-[15px] mb-6">Ocurrió un problema al procesar el análisis. Por favor, inténtalo de nuevo más tarde.</p>
                    <Link to="/analyze" className="bg-primary px-5 py-2.5 text-[15px] font-medium text-white inline-block hover:bg-primary-dark transition-colors" style={{ borderRadius: 'var(--radius-sm)' }}>
                        Reintentar
                    </Link>
                </div>
            </div>
        );
    }

    const criticalCount = analysis.issueSummary?.critical ?? 0;
    const warningCount = analysis.issueSummary?.warning ?? 0;
    const infoCount = analysis.issueSummary?.info ?? 0;
    const hasScore = analysis.scoringStatus !== "pending" && typeof analysis.overallScore === "number";
    const tabs = [
        { id: "overview", label: "Resumen General" },
        { id: "meta", label: "Etiquetas Meta" },
        { id: "content", label: "Contenido" },
        ...(hasScore ? [{ id: "issues", label: "Problemas" }] : []),
    ];

    const getHostname = (urlStr: string) => {
        try {
            return new URL(urlStr.startsWith("http") ? urlStr : `https://${urlStr}`).hostname;
        } catch {
            return urlStr;
        }
    };

    return (
        <div className="min-h-screen pt-16 md:pt-24 bg-background">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
                {/* Back + Header */}
                <div className="mb-8">
                    <Link to="/dashboard" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground mb-4 transition-colors">
                        <ArrowLeft size={16} />
                        Volver al Panel
                    </Link>
                    <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                        <div className="flex-1 min-w-0">
                            <h1 className="text-2xl font-semibold text-foreground truncate font-display" style={{ letterSpacing: '-0.015em' }}>{getHostname(analysis.url)}</h1>
                            <div className="flex items-center gap-3 mt-1">
                                <a href={analysis.url} target="_blank" rel="noopener noreferrer" className="text-sm text-muted-foreground hover:text-primary truncate flex items-center gap-1 transition-colors">
                                    {analysis.url}
                                    <ExternalLink size={12} />
                                </a>
                                {analysis.finalUrl && analysis.finalUrl !== analysis.url && (
                                    <span className="text-xs text-muted-foreground truncate">Destino: {analysis.finalUrl}</span>
                                )}
                                <span className="text-xs text-muted-foreground">
                                    {new Date(analysis.createdAt).toLocaleDateString()} a las {new Date(analysis.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                </span>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Score Hero */}
                <div className="bg-card border border-border p-6 sm:p-8 mb-6" style={{ animationDelay: "100ms", borderRadius: 'var(--radius-lg)', boxShadow: 'var(--shadow-sm)' }}>
                    <div className="flex flex-col md:flex-row items-center gap-8">
                        {/* Overall Score */}
                        {hasScore ? (
                            <ScoreGauge score={analysis.overallScore ?? 0} size={160} strokeWidth={12} label="Puntuación General" />
                        ) : (
                            <div className="w-40 h-40 rounded-full border border-border bg-muted/30 flex flex-col items-center justify-center text-center px-4">
                                <p className="text-3xl font-bold font-display text-muted-foreground">—</p>
                                <p className="text-xs text-muted-foreground mt-1">Puntaje pendiente</p>
                            </div>
                        )}

                        {/* Category Scores */}
                        <div className="flex-1 w-full">
                            {hasScore ? (
                                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                                {[
                                    { label: "SEO", value: analysis.categories?.seo || 0, icon: <Search size={18} /> },
                                    { label: "Rendimiento", value: analysis.categories?.performance || 0, icon: <Clock size={18} /> },
                                    { label: "Accesibilidad", value: analysis.categories?.accessibility || 0, icon: <Globe size={18} /> },
                                    { label: "Buenas Prácticas", value: analysis.categories?.bestPractices || 0, icon: <Tag size={18} /> },
                                ].map((cat) => (
                                    <div key={cat.label} className={`p-4 border text-center ${getScoreBgClass(cat.value)}`} style={{ borderRadius: 'var(--radius-md)' }}>
                                        <div className="flex items-center justify-center gap-1.5 mb-2 text-muted-foreground/80">
                                            {cat.icon}
                                            <span className="text-xs font-medium">{cat.label}</span>
                                        </div>
                                        <p className={`text-2xl font-bold font-display ${getScoreClass(cat.value)}`}>{cat.value}</p>
                                    </div>
                                ))}
                                </div>
                            ) : (
                                <div className="border border-border bg-muted/30 p-4 text-sm text-muted-foreground" style={{ borderRadius: "var(--radius-md)" }}>
                                    Se capturaron los datos técnicos de esta página. Las reglas, incidencias y puntuación determinista se agregarán en el Bloque 2.
                                </div>
                            )}

                            {/* Quick Stats */}
                            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-4">
                                <div className="bg-muted/30 border border-border p-3 text-center" style={{ borderRadius: 'var(--radius-sm)' }}>
                                    <p className="text-lg font-bold text-primary font-display">{analysis.loadTime}ms</p>
                                    <p className="text-[10px] text-muted-foreground">Tiempo de Carga</p>
                                </div>
                                <div className="bg-muted/30 border border-border p-3 text-center" style={{ borderRadius: 'var(--radius-sm)' }}>
                                    <p className="text-lg font-bold font-display" style={{ color: '#00C7BE' }}>{Math.round(analysis.pageSize / 1024)}KB</p>
                                    <p className="text-[10px] text-muted-foreground">Tamaño de Página</p>
                                </div>
                                <div className="bg-muted/30 border border-border p-3 text-center" style={{ borderRadius: 'var(--radius-sm)' }}>
                                    <p className="text-lg font-bold text-primary font-display">{analysis.wordCount.toLocaleString()}</p>
                                    <p className="text-[10px] text-muted-foreground">Palabras</p>
                                </div>
                                <div className="bg-muted/30 border border-border p-3 text-center" style={{ borderRadius: 'var(--radius-sm)' }}>
                                    <p className="text-lg font-bold text-primary font-display">{analysis.httpStatus || "—"}</p>
                                    <p className="text-[10px] text-muted-foreground">Estado HTTP</p>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Tabs */}
                <div className="flex gap-1 mb-6 overflow-x-auto pb-1" style={{ animationDelay: "200ms" }}>
                    {tabs.map((tab) => (
                        <button
                            key={tab.id}
                            onClick={() => setActiveTab(tab.id)}
                            className={`px-5 py-2.5 rounded-full text-[15px] font-medium transition-all whitespace-nowrap ${activeTab === tab.id ? "bg-primary text-white" : "bg-card border border-border text-muted-foreground hover:text-foreground hover:bg-muted/50"}`}
                        >
                            {tab.label}
                            {tab.id === "issues" && analysis.issues.length > 0 && <span className="ml-1.5 px-1.5 py-0.5 rounded-full text-[10px] bg-danger/20 text-danger">{analysis.issues.length}</span>}
                        </button>
                    ))}
                </div>

                {/* Tab Content */}
                <div key={activeTab}>
                    {activeTab === "overview" && (
                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                            {/* Issues Summary */}
                            {hasScore ? (
                                <div className="bg-card border border-border p-6" style={{ borderRadius: 'var(--radius-lg)' }}>
                                    <h3 className="text-lg font-semibold text-foreground mb-4 flex items-center gap-2">
                                        <AlertCircle size={20} className="text-danger" />
                                        Resumen de Problemas
                                    </h3>
                                    <div className="grid grid-cols-3 gap-3">
                                        <div className="severity-critical p-4 text-center" style={{ borderRadius: 'var(--radius-sm)' }}>
                                            <p className="text-2xl font-bold font-display">{criticalCount}</p>
                                            <p className="text-[12px] mt-1">Críticos</p>
                                        </div>
                                        <div className="severity-warning p-4 text-center" style={{ borderRadius: 'var(--radius-sm)' }}>
                                            <p className="text-2xl font-bold font-display">{warningCount}</p>
                                            <p className="text-[12px] mt-1">Advertencias</p>
                                        </div>
                                        <div className="severity-info p-4 text-center" style={{ borderRadius: 'var(--radius-sm)' }}>
                                            <p className="text-2xl font-bold font-display">{infoCount}</p>
                                            <p className="text-[12px] mt-1">Informativos</p>
                                        </div>
                                    </div>

                                    {analysis.issues.length > 0 && (
                                        <div className="mt-4 space-y-2">
                                            {analysis.issues.slice(0, 3).map((issue, i) => (
                                                <IssueCard key={i} issue={issue} />
                                            ))}
                                            {analysis.issues.length > 3 && (
                                                <button onClick={() => setActiveTab("issues")} className="w-full text-center text-sm text-primary hover:underline py-2">
                                                    Ver los {analysis.issues.length} problemas →
                                                </button>
                                            )}
                                        </div>
                                    )}
                                </div>
                            ) : (
                                <div className="bg-card border border-border p-6" style={{ borderRadius: 'var(--radius-lg)' }}>
                                    <h3 className="text-lg font-semibold text-foreground mb-2">Datos listos para evaluar</h3>
                                    <p className="text-sm text-muted-foreground">Este bloque informa qué hay en la página; todavía no clasifica hallazgos como problemas.</p>
                                </div>
                            )}

                            {/* Links & Images */}
                            <div className="space-y-6">
                                <div className="bg-card border border-border p-6" style={{ borderRadius: 'var(--radius-lg)' }}>
                                    <h3 className="text-lg font-semibold text-foreground mb-4 flex items-center gap-2">
                                        <Link2 size={20} className="text-primary" />
                                        Análisis de Enlaces
                                    </h3>
                                    <div className="grid grid-cols-3 gap-3">
                                        <div className="glass p-4 text-center" style={{ borderRadius: 'var(--radius-sm)' }}>
                                            <p className="text-2xl font-bold text-primary font-display">{analysis.links.internal}</p>
                                            <p className="text-[12px] text-muted-foreground">Internos</p>
                                        </div>
                                        <div className="glass p-4 text-center" style={{ borderRadius: 'var(--radius-sm)' }}>
                                            <p className="text-2xl font-bold font-display" style={{ color: '#00C7BE' }}>{analysis.links.external}</p>
                                            <p className="text-xs text-muted-foreground">Externos</p>
                                        </div>
                                        <div className="glass p-4 text-center" style={{ borderRadius: 'var(--radius-sm)' }}>
                                            <p className="text-2xl font-bold text-primary font-display">{analysis.links.total}</p>
                                            <p className="text-[12px] text-muted-foreground">Total</p>
                                        </div>
                                    </div>
                                </div>

                                <div className="bg-card border border-border p-6" style={{ borderRadius: 'var(--radius-lg)' }}>
                                    <h3 className="text-lg font-semibold text-foreground mb-4 flex items-center gap-2">
                                        <Image size={20} className="text-primary" />
                                        Auditoría de Imágenes
                                    </h3>
                                    <div className="grid grid-cols-3 gap-3">
                                        <div className="glass rounded-xl p-4 text-center">
                                            <p className="text-2xl font-bold">{analysis.images.total}</p>
                                            <p className="text-xs text-muted-foreground">Total</p>
                                        </div>
                                        <div className="glass rounded-xl p-4 text-center">
                                            <p className="text-2xl font-bold text-success">{analysis.images.withAlt}</p>
                                            <p className="text-xs text-muted-foreground">Con Alt</p>
                                        </div>
                                        <div className="glass rounded-xl p-4 text-center">
                                            <p className={`text-2xl font-bold ${analysis.images.missingAlt > 0 ? "text-danger" : "text-success"}`}>{analysis.images.missingAlt}</p>
                                            <p className="text-xs text-muted-foreground">Sin Alt</p>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* Headings */}
                            <div className="bg-card border border-border p-6" style={{ borderRadius: 'var(--radius-lg)' }}>
                                <h3 className="text-lg font-semibold text-foreground mb-4 flex items-center gap-2">
                                    <Heading size={20} className="text-primary" />
                                    Estructura de Encabezados
                                </h3>
                                <div className="space-y-2">
                                    {["h1", "h2", "h3", "h4", "h5", "h6"].map((tag) => {
                                        const count = analysis.headings[tag as keyof typeof analysis.headings] as number;
                                        const maxBar = Math.max(analysis.headings.h1, analysis.headings.h2, analysis.headings.h3, analysis.headings.h4, analysis.headings.h5, analysis.headings.h6, 1);
                                        return (
                                            <div key={tag} className="flex items-center gap-3">
                                                <span className="text-xs font-mono text-muted-foreground w-6 uppercase">{tag}</span>
                                                <div className="flex-1 h-6 rounded-lg bg-white/5 overflow-hidden">
                                                    <div className="h-full rounded-lg gradient-bg transition-all" style={{ width: `${(count / maxBar) * 100}%`, minWidth: count > 0 ? "20px" : "0" }} />
                                                </div>
                                                <span className={`text-sm font-bold w-6 text-right ${tag === "h1" && count !== 1 ? "text-danger" : ""}`}>{count}</span>
                                            </div>
                                        );
                                    })}
                                </div>
                                {(analysis.headings?.h1Texts || []).length > 0 && (
                                    <div className="mt-4 p-3 rounded-xl bg-muted/30 border border-border">
                                        <p className="text-xs text-muted-foreground mb-1">Texto del H1:</p>
                                        {(analysis.headings?.h1Texts || []).map((text, i) => (
                                            <p key={i} className="text-sm text-foreground truncate">
                                                {text}
                                            </p>
                                        ))}
                                    </div>
                                )}
                            </div>

                            {/* Keywords */}
                            <div className="bg-card border border-border p-6" style={{ borderRadius: 'var(--radius-lg)' }}>
                                <h3 className="text-lg font-semibold text-foreground mb-4 flex items-center gap-2">
                                    <Type size={20} className="text-warning" />
                                    Palabras Clave Principales
                                </h3>
                                {analysis.keywords.length > 0 ? (
                                    <div className="space-y-2">
                                        {analysis.keywords.map((kw, i) => (
                                            <div key={kw.word} className="flex items-center gap-3">
                                                <span className="text-xs text-muted-foreground w-4">{i + 1}</span>
                                                <span className="flex-1 text-sm font-medium">{kw.word}</span>
                                                <span className="text-xs text-muted-foreground">{kw.count}×</span>
                                                <div className="w-16 h-1.5 rounded-full bg-white/5 overflow-hidden">
                                                    <div className="h-full rounded-full bg-accent" style={{ width: `${Math.min(kw.density * 10, 100)}%` }} />
                                                </div>
                                                <span className="text-xs text-muted-foreground w-12 text-right">{kw.density}%</span>
                                            </div>
                                        ))}
                                    </div>
                                ) : (
                                    <p className="text-sm text-muted-foreground">No hay datos de palabras clave disponibles.</p>
                                )}
                            </div>
                        </div>
                    )}

                    {activeTab === "meta" && (
                        <div className="bg-card border border-border p-6" style={{ borderRadius: 'var(--radius-lg)', boxShadow: 'var(--shadow-sm)' }}>
                            <h3 className="text-lg font-semibold text-foreground mb-6 flex items-center gap-2">
                                <FileText size={20} className="text-primary" />
                                Análisis de Etiquetas Meta
                            </h3>
                            <div className="space-y-4">
                                {[
                                    { label: "Título (Title)", value: analysis.metaData?.title || "", ideal: "50-60 caracteres", len: (analysis.metaData?.title || "").length },
                                    { label: "Descripción", value: analysis.metaData?.description || "", ideal: "150-160 caracteres", len: (analysis.metaData?.description || "").length },
                                    { label: "URL Canónica", value: analysis.metaData?.canonicalUrl || analysis.metaData?.canonical || "" },
                                    { label: "Robots", value: analysis.metaData?.robots || "" },
                                    { label: "Viewport", value: analysis.metaData?.viewport || "" },
                                    { label: "Juego de Caracteres (Charset)", value: analysis.metaData?.charset || "" },
                                    { label: "Título OG", value: analysis.metaData?.ogTitle || "" },
                                    { label: "Descripción OG", value: analysis.metaData?.ogDescription || "" },
                                    { label: "Imagen OG", value: analysis.metaData?.ogImage || "" },
                                    { label: "Tarjeta de Twitter", value: analysis.metaData?.twitterCard || "" },
                                ].map((meta) => (
                                    <div key={meta.label} className="bg-muted/50 border border-border p-4" style={{ borderRadius: 'var(--radius-md)' }}>
                                        <div className="flex items-center justify-between mb-1">
                                            <span className="text-sm font-medium text-foreground">{meta.label}</span>
                                            <div className="flex items-center gap-2">
                                                {meta.len !== undefined && <span className="text-xs text-muted-foreground">{meta.len} caracteres</span>}
                                                {meta.value ? <span className="w-2 h-2 rounded-full bg-success" /> : <span className="w-2 h-2 rounded-full bg-danger" />}
                                            </div>
                                        </div>
                                        {meta.value ? <p className="text-sm text-muted-foreground break-all">{meta.value}</p> : <p className="text-sm text-danger/60 italic">Faltante</p>}
                                        {meta.ideal && <p className="text-[10px] text-muted-foreground mt-1">Ideal: {meta.ideal}</p>}
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}

                    {activeTab === "content" && (
                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                            <div className="bg-card border border-border p-6" style={{ borderRadius: 'var(--radius-lg)' }}>
                                <h3 className="text-lg font-semibold text-foreground mb-4">Estadísticas de Contenido</h3>
                                <div className="space-y-4">
                                    <div className="flex justify-between items-center p-3 bg-muted/50 border border-border rounded-xl">
                                        <span className="text-sm text-muted-foreground">Recuento de Palabras</span>
                                        <span className="font-bold text-foreground">{analysis.wordCount.toLocaleString()}</span>
                                    </div>
                                    <div className="flex justify-between items-center p-3 bg-muted/50 border border-border rounded-xl">
                                        <span className="text-sm text-muted-foreground">Tamaño de Página</span>
                                        <span className="font-bold text-foreground">{Math.round(analysis.pageSize / 1024)} KB</span>
                                    </div>
                                    <div className="flex justify-between items-center p-3 bg-muted/50 border border-border rounded-xl">
                                        <span className="text-sm text-muted-foreground">Carga observada</span>
                                        <span className={`font-bold ${analysis.loadTime < 3000 ? "score-good" : analysis.loadTime < 5000 ? "score-medium" : "score-poor"}`}>{(analysis.loadTime / 1000).toFixed(2)}s</span>
                                    </div>
                                    <div className="flex justify-between items-center p-3 bg-muted/50 border border-border rounded-xl">
                                        <span className="text-sm text-muted-foreground">Total de Enlaces</span>
                                        <span className="font-bold text-foreground">{analysis.links.total}</span>
                                    </div>
                                    <div className="flex justify-between items-center p-3 bg-muted/50 border border-border rounded-xl">
                                        <span className="text-sm text-muted-foreground">Total de Imágenes</span>
                                        <span className="font-bold text-foreground">{analysis.images.total}</span>
                                    </div>
                                    <div className="flex justify-between items-center p-3 bg-muted/50 border border-border rounded-xl">
                                        <span className="text-sm text-muted-foreground">Total de Encabezados</span>
                                        <span className="font-bold text-foreground">{analysis.headings.h1 + analysis.headings.h2 + analysis.headings.h3 + analysis.headings.h4 + analysis.headings.h5 + analysis.headings.h6}</span>
                                    </div>
                                </div>
                            </div>

                            <p className="mt-4 text-xs text-muted-foreground">La carga observada y el tamaño renderizado no reemplazan métricas Core Web Vitals.</p>

                            <div className="bg-card border border-border p-6" style={{ borderRadius: 'var(--radius-lg)' }}>
                                <h3 className="text-lg font-semibold text-foreground mb-4">Jerarquía de Encabezados</h3>
                                <div className="space-y-2">
                                    {["h1", "h2", "h3", "h4", "h5", "h6"].map((tag, i) => {
                                        const count = analysis.headings[tag as keyof typeof analysis.headings] as number;
                                        return (
                                            <div key={tag} className="flex items-center gap-3 p-2.5 bg-muted/30 border border-border rounded-lg" style={{ paddingLeft: `${i * 12 + 12}px` }}>
                                                <span className="text-xs font-mono font-bold text-primary uppercase">&lt;{tag}&gt;</span>
                                                <span className="text-sm text-muted-foreground flex-1">
                                                    {count} {count === 1 ? "etiqueta" : "etiquetas"}
                                                </span>
                                                {tag === "h1" && <span className={`text-xs px-2 py-0.5 rounded-full ${count === 1 ? "score-bg-good text-success" : "score-bg-poor text-danger"}`}>{count === 1 ? "✓ Correcto" : count === 0 ? "✗ Faltante" : "✗ Múltiples"}</span>}
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>
                        </div>
                    )}

                    {activeTab === "issues" && (
                        <div>
                            {analysis.issues.length > 0 ? (
                                <>
                                    {/* Issue filters */}
                                    <div className="flex items-center gap-3 mb-4 flex-wrap">
                                        <span className="text-sm text-muted-foreground">Filtrar:</span>
                                        <span className="severity-critical px-2.5 py-1 rounded-full text-xs font-semibold">{criticalCount} Críticos</span>
                                        <span className="severity-warning px-2.5 py-1 rounded-full text-xs font-semibold">{warningCount} Advertencias</span>
                                        <span className="severity-info px-2.5 py-1 rounded-full text-xs font-semibold">{infoCount} Informativos</span>
                                    </div>
                                    <div className="space-y-3">
                                        {analysis.issues.map((issue, i) => (
                                            <IssueCard key={i} issue={issue} />
                                        ))}
                                    </div>
                                </>
                            ) : (
                                <div className="bg-card border border-border p-12 text-center" style={{ borderRadius: 'var(--radius-lg)' }}>
                                    <div className="w-16 h-16 rounded-full bg-success/10 flex items-center justify-center mx-auto mb-4">
                                        <AlertCircle size={32} className="text-success" />
                                    </div>
                                    <h3 className="text-lg font-semibold text-foreground mb-2">¡No se encontraron problemas!</h3>
                                    <p className="text-sm text-muted-foreground">Tu sitio web sigue las mejores prácticas de SEO.</p>
                                </div>
                            )}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
