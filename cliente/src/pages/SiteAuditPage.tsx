import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
    AlertCircle,
    ArrowLeft,
    ExternalLink,
    Loader2,
    Clock,
    CheckCircle2,
    FileText,
    Gauge,
    ShieldAlert,
    XCircle,
} from "lucide-react";
import IssueCard from "../components/IssueCard";
import { getApiErrorMessage, useAppContext } from "../context/AppContext";

export default function SiteAuditPage() {
    const { api } = useAppContext();
    const { runId, pageId } = useParams();
    const [data, setData] = useState<any>(null);
    const [error, setError] = useState("");

    const loadPage = async () => {
        if (!runId || !pageId) return;
        try {
            console.log(`[SiteAuditPage] Fetching page ${pageId} for run ${runId}`);
            const response = await api.get(`/api/site-audits/${runId}/pages/${pageId}`);
            console.log("[SiteAuditPage] Loaded data:", response.data);
            setData(response.data);
        } catch (loadError) {
            console.error("[SiteAuditPage] Error loading page:", loadError);
            setError(getApiErrorMessage(loadError, "No pudimos cargar la página auditada."));
        }
    };

    useEffect(() => {
        void loadPage();
    }, [pageId, runId]);

    // Polling si la página todavía está en cola o auditando
    useEffect(() => {
        if (!data || data.audit || ["excluded", "failed", "cancelled"].includes(data.page?.status)) {
            return;
        }
        const interval = setInterval(() => {
            console.log("[SiteAuditPage] Polling for audit completion...");
            void loadPage();
        }, 3000);
        return () => clearInterval(interval);
    }, [data, pageId, runId]);

    if (error) {
        return (
            <div className="min-h-screen pt-24 max-w-3xl mx-auto px-4">
                <div className="severity-critical p-4 rounded-[var(--radius-md)] flex items-center gap-2">
                    <AlertCircle size={18} />
                    <span>{error}</span>
                </div>
            </div>
        );
    }

    if (!data) {
        return (
            <div className="min-h-screen pt-24 flex justify-center items-center">
                <Loader2 className="animate-spin text-primary" size={32} />
            </div>
        );
    }

    const { page, audit } = data;
    const scores = (audit?.performanceData?.lighthouse?.scores || {}) as Record<string, number | null>;
    const isAuditing = !audit && !["excluded", "failed", "cancelled"].includes(page.status);

    return (
        <div className="min-h-screen pt-16 md:pt-24 pb-20 bg-background">
            <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8">
                <Link
                    to={`/seo/${runId}`}
                    className="inline-flex gap-2 items-center text-sm text-muted-foreground hover:text-foreground mb-6 transition-colors"
                >
                    <ArrowLeft size={16} /> Volver a auditoría SEO
                </Link>

                {/* Header de la Página */}
                <div className="bg-card border border-border p-6 rounded-[var(--radius-lg)] mb-6 shadow-sm">
                    <div className="flex flex-col sm:flex-row justify-between items-start gap-4">
                        <div className="min-w-0 flex-1 space-y-1">
                            <div className="flex items-center gap-2">
                                <span className="text-xs px-2.5 py-0.5 rounded-full bg-primary/10 text-primary font-medium">
                                    Página Rastreada
                                </span>
                                {audit ? (
                                    <span className="text-xs px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 font-medium inline-flex items-center gap-1">
                                        <CheckCircle2 size={12} /> Completada
                                    </span>
                                ) : page.status === "cancelled" ? (
                                    <span className="text-xs px-2 py-0.5 rounded-full bg-muted text-muted-foreground font-medium inline-flex items-center gap-1"><XCircle size={12} /> Cancelada</span>
                                ) : (
                                    <span className="text-xs px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-500 font-medium inline-flex items-center gap-1">
                                        <Clock size={12} /> {page.status === "auditing" ? "Auditando..." : "En cola"}
                                    </span>
                                )}
                            </div>
                            <h1 className="font-display text-lg sm:text-xl font-semibold break-all text-foreground">
                                {page.url}
                            </h1>
                            <p className="text-xs sm:text-sm text-muted-foreground">
                                HTTP <strong>{page.httpStatus || 200}</strong> ·{" "}
                                {page.indexable ? (
                                    <span className="text-emerald-400 font-medium">Indexable</span>
                                ) : page.indexable === false ? (
                                    <span className="text-rose-400 font-medium">No indexable</span>
                                ) : (
                                    "Evaluando..."
                                )}
                            </p>
                        </div>
                        <a
                            href={page.url}
                            target="_blank"
                            rel="noreferrer"
                            className="text-primary hover:text-primary/80 transition-colors p-2 bg-muted/40 rounded-lg shrink-0"
                            title="Abrir URL"
                        >
                            <ExternalLink size={18} />
                        </a>
                    </div>
                </div>

                {/* Si la auditoría está lista */}
                {audit ? (
                    <div className="space-y-6">
                        {/* Scores de Lighthouse */}
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                            {[
                                { key: "seo", label: "SEO", icon: <FileText size={16} /> },
                                { key: "performance", label: "Rendimiento", icon: <Gauge size={16} /> },
                                { key: "accessibility", label: "Accesibilidad", icon: <CheckCircle2 size={16} /> },
                                { key: "bestPractices", label: "Buenas Prácticas", icon: <ShieldAlert size={16} /> },
                            ].map((item) => {
                                const val = scores[item.key] ?? audit.categories?.[item.key] ?? null;
                                return (
                                    <div key={item.key} className="glass p-4 rounded-[var(--radius-md)] space-y-1">
                                        <div className="flex items-center justify-between text-muted-foreground text-xs">
                                            <span className="font-medium">{item.label}</span>
                                            {item.icon}
                                        </div>
                                        <p className="text-2xl font-bold font-display text-foreground">
                                            {val !== null ? `${val}` : "—"}
                                        </p>
                                    </div>
                                );
                            })}
                        </div>

                        {/* Metadatos extraídos */}
                        {audit.metaData && (
                            <div className="bg-card border border-border p-5 rounded-[var(--radius-lg)] space-y-3">
                                <h3 className="font-semibold text-sm text-foreground">Metadatos de la Página</h3>
                                <div className="grid sm:grid-cols-2 gap-3 text-xs">
                                    <div className="p-3 bg-muted/30 rounded space-y-1">
                                        <span className="text-muted-foreground font-medium">Title:</span>
                                        <p className="text-foreground">{audit.metaData.title || "—"}</p>
                                    </div>
                                    <div className="p-3 bg-muted/30 rounded space-y-1">
                                        <span className="text-muted-foreground font-medium">Meta Description:</span>
                                        <p className="text-foreground">{audit.metaData.description || "—"}</p>
                                    </div>
                                    <div className="p-3 bg-muted/30 rounded space-y-1">
                                        <span className="text-muted-foreground font-medium">Encabezado H1:</span>
                                        <p className="text-foreground">{audit.headings?.h1?.[0] || "—"}</p>
                                    </div>
                                    <div className="p-3 bg-muted/30 rounded space-y-1">
                                        <span className="text-muted-foreground font-medium">Palabras y Carga:</span>
                                        <p className="text-foreground">
                                            {audit.wordCount || 0} palabras · {((audit.loadTime || 0) / 1000).toFixed(2)}s tiempo de carga
                                        </p>
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* Incidencias con Evidencia */}
                        <section className="space-y-3">
                            <h2 className="font-semibold text-base text-foreground flex items-center gap-2">
                                <ShieldAlert size={18} className="text-primary" /> Incidencias y Sugerencias Detectadas
                            </h2>
                            {audit.issues?.length ? (
                                audit.issues.map((issue: any, index: number) => (
                                    <IssueCard key={`${issue.code}-${index}`} issue={issue} />
                                ))
                            ) : (
                                <p className="text-muted-foreground text-sm p-6 bg-card border border-border rounded-[var(--radius-lg)] text-center">
                                    No se encontraron incidencias críticas en esta página.
                                </p>
                            )}
                        </section>
                    </div>
                ) : page.status === "cancelled" ? (
                    <section className="bg-card border border-border rounded-[var(--radius-lg)] p-8 text-center"><XCircle size={32} className="mx-auto text-muted-foreground mb-3" /><h2 className="font-semibold">Auditoría cancelada</h2><p className="text-sm text-muted-foreground mt-2">La URL no seguirá procesándose. Podés iniciar una auditoría nueva cuando quieras.</p></section>
                ) : isAuditing ? (
                    <div className="bg-card border border-border p-8 rounded-[var(--radius-lg)] text-center space-y-3">
                        <Loader2 className="animate-spin text-primary mx-auto" size={32} />
                        <h3 className="font-semibold text-base text-foreground">Auditando página en segundo plano</h3>
                        <p className="text-xs sm:text-sm text-muted-foreground max-w-md mx-auto">
                            El motor de rastreo está analizando el código fuente, rendimiento y etiquetas de esta URL. Esta vista se actualizará automáticamente en unos segundos.
                        </p>
                    </div>
                ) : (
                    <div className="bg-card border border-border p-6 rounded-[var(--radius-lg)] flex items-center gap-3 text-muted-foreground text-sm">
                        <AlertCircle size={20} className="text-amber-500 shrink-0" />
                        <span>Esta página fue excluida del análisis según las reglas de rastreo del sitio.</span>
                    </div>
                )}
            </div>
        </div>
    );
}
