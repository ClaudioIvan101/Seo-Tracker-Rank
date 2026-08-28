import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import {
    ArrowLeft,
    Sparkles,
    Loader2,
    Copy,
    Check,
    AlertCircle,
    Flame,
    HelpCircle,
    FileText,
    ListChecks,
} from "lucide-react";

import { getApiErrorMessage, useAppContext } from "../context/AppContext";

type Evidence = {
    sourceType: string;
    metric: string;
    details: any;
    capturedAt: string;
};

type AiSolution = {
    suggestedTitle?: string;
    suggestedMetaDescription?: string;
    suggestedH1?: string;
    suggestedHeadings?: string[];
    suggestedFaq?: { question: string; answer: string }[];
    contentBrief?: string;
    actionPlan?: string[];
    generatedAt?: string;
};

type Opportunity = {
    _id: string;
    title: string;
    description: string;
    type: string;
    category: string;
    status: "open" | "in_progress" | "completed" | "dismissed";
    priority: string;
    impact: string;
    confidence: number;
    effort: string;
    score: number;
    targetUrl?: string;
    targetQuery?: string;
    competitorName?: string;
    evidence: Evidence[];
    recommendedActions: string[];
    aiSolution?: AiSolution;
    createdAt: string;
};

export default function OpportunityDetail() {
    const { api } = useAppContext();
    const { id } = useParams();
    const [opportunity, setOpportunity] = useState<Opportunity | null>(null);
    const [loading, setLoading] = useState(true);
    const [generating, setGenerating] = useState(false);
    const [updatingStatus, setUpdatingStatus] = useState(false);
    const [error, setError] = useState("");
    const [copiedField, setCopiedField] = useState<string | null>(null);

    const loadOpportunity = async () => {
        if (!id) return;
        try {
            const res = await api.get(`/api/opportunities/${id}`);
            setOpportunity(res.data.opportunity);
        } catch (err) {
            setError(getApiErrorMessage(err, "No pudimos cargar la oportunidad."));
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        void loadOpportunity();
    }, [id]);

    const handleStatusChange = async (newStatus: string) => {
        if (!opportunity) return;
        setUpdatingStatus(true);
        try {
            const res = await api.patch(`/api/opportunities/${opportunity._id}`, { status: newStatus });
            setOpportunity(res.data.opportunity);
        } catch (err) {
            setError(getApiErrorMessage(err, "No pudimos actualizar el estado."));
        } finally {
            setUpdatingStatus(false);
        }
    };

    const handleGenerateSolution = async () => {
        if (!opportunity) return;
        setGenerating(true);
        setError("");
        try {
            const res = await api.post(`/api/opportunities/${opportunity._id}/solution`);
            setOpportunity(res.data.opportunity);
        } catch (err) {
            setError(getApiErrorMessage(err, "No pudimos generar la solución con IA."));
        } finally {
            setGenerating(false);
        }
    };

    const copyToClipboard = (text: string, fieldKey: string) => {
        void navigator.clipboard.writeText(text);
        setCopiedField(fieldKey);
        setTimeout(() => setCopiedField(null), 2000);
    };

    if (loading) {
        return (
            <div className="min-h-screen pt-24 flex justify-center items-center">
                <Loader2 className="animate-spin text-primary" size={32} />
            </div>
        );
    }

    if (error || !opportunity) {
        return (
            <div className="min-h-screen pt-24 max-w-4xl mx-auto px-4 text-center">
                <p className="text-danger mb-4">{error || "Oportunidad no encontrada."}</p>
                <Link to="/opportunities" className="text-primary hover:underline text-sm inline-flex items-center gap-1">
                    <ArrowLeft size={16} /> Volver a Oportunidades
                </Link>
            </div>
        );
    }

    const hasSolution = Boolean(opportunity.aiSolution?.suggestedTitle || opportunity.aiSolution?.contentBrief);

    return (
        <div className="min-h-screen pt-16 md:pt-20 pb-20 bg-background">
            <div className="max-w-4xl mx-auto px-4 sm:px-6">
                {/* Back Link & Actions */}
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6 pt-4">
                    <Link
                        to="/opportunities"
                        className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors"
                    >
                        <ArrowLeft size={16} /> Volver a oportunidades
                    </Link>

                    <div className="flex items-center gap-3">
                        <span className="text-xs text-muted-foreground">Estado:</span>
                        <select
                            value={opportunity.status}
                            disabled={updatingStatus}
                            onChange={(e) => handleStatusChange(e.target.value)}
                            className="bg-card border border-border text-xs font-medium rounded-[var(--radius-sm)] px-3 py-1.5 text-foreground outline-none cursor-pointer"
                        >
                            <option value="open">Abierta</option>
                            <option value="in_progress">En Progreso</option>
                            <option value="completed">Completada</option>
                            <option value="dismissed">Descartada</option>
                        </select>
                    </div>
                </div>

                {/* Main Card Header */}
                <div className="bg-card border border-border rounded-[var(--radius-lg)] p-6 mb-6 shadow-sm">
                    <div className="flex flex-col sm:flex-row justify-between items-start gap-4">
                        <div className="space-y-2 flex-1">
                            <div className="flex items-center gap-2">
                                <span className="text-xs px-2.5 py-0.5 rounded-full bg-primary/10 text-primary font-medium uppercase tracking-wider">
                                    {opportunity.category.replace("_", " ")}
                                </span>
                                <span className="text-xs text-muted-foreground">
                                    Impacto: <strong className="capitalize">{opportunity.impact}</strong> · Esfuerzo: <strong className="capitalize">{opportunity.effort}</strong>
                                </span>
                            </div>
                            <h1 className="font-display text-xl sm:text-2xl font-bold text-foreground">
                                {opportunity.title}
                            </h1>
                            <p className="text-sm text-muted-foreground leading-relaxed">
                                {opportunity.description}
                            </p>
                        </div>

                        <div className="flex items-center gap-2 px-4 py-2 rounded-xl bg-amber-500/10 border border-amber-500/20 shrink-0">
                            <Flame className="text-amber-500" size={20} />
                            <div>
                                <div className="font-display text-xl font-bold text-amber-500 leading-none">
                                    {opportunity.score}
                                </div>
                                <span className="text-[10px] text-muted-foreground uppercase font-medium">Score</span>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Grid 2 Columnas: Evidencia + Estrategia */}
                <div className="grid md:grid-cols-2 gap-6 mb-8">
                    {/* Evidencia */}
                    <section className="bg-card border border-border rounded-[var(--radius-lg)] p-5 space-y-3">
                        <h2 className="font-semibold text-sm flex items-center gap-2 text-foreground">
                            <AlertCircle size={16} className="text-primary" /> Evidencia Detectada
                        </h2>
                        <div className="space-y-2">
                            {opportunity.evidence.map((ev, i) => (
                                <div key={i} className="p-3 rounded-[var(--radius-sm)] bg-muted/40 text-xs space-y-1">
                                    <div className="font-mono font-medium text-foreground">{ev.metric}</div>
                                    <div className="text-muted-foreground flex justify-between text-[11px]">
                                        <span className="capitalize">Fuente: {ev.sourceType.replace("_", " ")}</span>
                                        <span>{new Date(ev.capturedAt).toLocaleDateString()}</span>
                                    </div>
                                </div>
                            ))}
                            {!opportunity.evidence.length && (
                                <p className="text-xs text-muted-foreground">Sin evidencia específica adicional.</p>
                            )}
                        </div>
                    </section>

                    {/* Acciones Recomendadas */}
                    <section className="bg-card border border-border rounded-[var(--radius-lg)] p-5 space-y-3">
                        <h2 className="font-semibold text-sm flex items-center gap-2 text-foreground">
                            <ListChecks size={16} className="text-primary" /> Estrategia Recomendada
                        </h2>
                        <ul className="space-y-2">
                            {opportunity.recommendedActions.map((action, i) => (
                                <li key={i} className="flex items-start gap-2 text-xs text-muted-foreground leading-relaxed">
                                    <span className="w-4 h-4 rounded-full bg-primary/10 text-primary text-[10px] flex items-center justify-center font-bold shrink-0 mt-0.5">
                                        {i + 1}
                                    </span>
                                    <span>{action}</span>
                                </li>
                            ))}
                        </ul>
                    </section>
                </div>

                {/* AI Solution Generator Section */}
                <section className="bg-card border border-border rounded-[var(--radius-lg)] p-6 shadow-sm space-y-6">
                    <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 pb-4 border-b border-border">
                        <div>
                            <h2 className="font-display text-lg font-semibold flex items-center gap-2">
                                <Sparkles className="text-primary" size={18} /> Solución Generada con IA
                            </h2>
                            <p className="text-xs text-muted-foreground mt-0.5">
                                Propuesta de contenidos, etiquetas y FAQs optimizadas para implementar en tu sitio.
                            </p>
                        </div>
                        <button
                            onClick={handleGenerateSolution}
                            disabled={generating}
                            className="bg-primary hover:bg-primary/90 text-white text-xs font-medium px-4 py-2.5 rounded-full inline-flex items-center gap-2 transition-all disabled:opacity-60 shadow-sm"
                        >
                            {generating ? <Loader2 size={14} className="animate-spin" /> : <Sparkles size={14} />}
                            {hasSolution ? "Regenerar Solución" : "Generar Solución con IA"}
                        </button>
                    </div>

                    {hasSolution && opportunity.aiSolution ? (
                        <div className="space-y-6">
                            {/* Suggested Title & Description */}
                            <div className="grid sm:grid-cols-2 gap-4">
                                <div className="p-4 rounded-[var(--radius-md)] bg-muted/30 border border-border/80 space-y-1.5 relative group">
                                    <div className="flex justify-between items-center text-xs text-muted-foreground">
                                        <span className="font-medium text-foreground">Title Sugerido</span>
                                        <button
                                            onClick={() => copyToClipboard(opportunity.aiSolution?.suggestedTitle || "", "title")}
                                            className="text-muted-foreground hover:text-primary transition-colors"
                                            title="Copiar"
                                        >
                                            {copiedField === "title" ? <Check size={14} className="text-emerald-400" /> : <Copy size={14} />}
                                        </button>
                                    </div>
                                    <p className="text-sm font-medium text-foreground">{opportunity.aiSolution.suggestedTitle}</p>
                                    <span className="text-[10px] text-muted-foreground">
                                        {opportunity.aiSolution.suggestedTitle?.length || 0} caracteres (óptimo: 50-60)
                                    </span>
                                </div>

                                <div className="p-4 rounded-[var(--radius-md)] bg-muted/30 border border-border/80 space-y-1.5 relative group">
                                    <div className="flex justify-between items-center text-xs text-muted-foreground">
                                        <span className="font-medium text-foreground">Meta Description</span>
                                        <button
                                            onClick={() => copyToClipboard(opportunity.aiSolution?.suggestedMetaDescription || "", "meta")}
                                            className="text-muted-foreground hover:text-primary transition-colors"
                                            title="Copiar"
                                        >
                                            {copiedField === "meta" ? <Check size={14} className="text-emerald-400" /> : <Copy size={14} />}
                                        </button>
                                    </div>
                                    <p className="text-xs text-muted-foreground leading-relaxed">{opportunity.aiSolution.suggestedMetaDescription}</p>
                                    <span className="text-[10px] text-muted-foreground">
                                        {opportunity.aiSolution.suggestedMetaDescription?.length || 0} caracteres (óptimo: 140-160)
                                    </span>
                                </div>
                            </div>

                            {/* Headings */}
                            {opportunity.aiSolution.suggestedH1 && (
                                <div className="p-4 rounded-[var(--radius-md)] bg-muted/20 border border-border/60 space-y-2">
                                    <div className="text-xs font-semibold text-foreground">Encabezado H1 y Subtítulos (H2/H3)</div>
                                    <div className="text-sm font-semibold text-primary">{opportunity.aiSolution.suggestedH1}</div>
                                    {opportunity.aiSolution.suggestedHeadings && opportunity.aiSolution.suggestedHeadings.length > 0 && (
                                        <div className="pt-2 flex flex-wrap gap-2">
                                            {opportunity.aiSolution.suggestedHeadings.map((h, i) => (
                                                <span key={i} className="text-xs px-2.5 py-1 rounded bg-card border border-border text-foreground">
                                                    {h}
                                                </span>
                                            ))}
                                        </div>
                                    )}
                                </div>
                            )}

                            {/* FAQs */}
                            {opportunity.aiSolution.suggestedFaq && opportunity.aiSolution.suggestedFaq.length > 0 && (
                                <div className="space-y-3">
                                    <div className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                                        <HelpCircle size={14} className="text-primary" /> Preguntas Frecuentes Sugeridas (FAQ Schema)
                                    </div>
                                    <div className="grid gap-3">
                                        {opportunity.aiSolution.suggestedFaq.map((faq, i) => (
                                            <div key={i} className="p-3 rounded-[var(--radius-sm)] bg-muted/30 border border-border/60 text-xs space-y-1">
                                                <div className="font-medium text-foreground">Q: {faq.question}</div>
                                                <div className="text-muted-foreground leading-relaxed">A: {faq.answer}</div>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}

                            {/* Content Brief */}
                            {opportunity.aiSolution.contentBrief && (
                                <div className="p-4 rounded-[var(--radius-md)] bg-muted/20 border border-border/60 space-y-2">
                                    <div className="flex justify-between items-center">
                                        <span className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                                            <FileText size={14} className="text-primary" /> Content Brief y Enfoque Estratégico
                                        </span>
                                        <button
                                            onClick={() => copyToClipboard(opportunity.aiSolution?.contentBrief || "", "brief")}
                                            className="text-xs text-primary hover:underline inline-flex items-center gap-1"
                                        >
                                            {copiedField === "brief" ? "Copiado!" : "Copiar brief"}
                                        </button>
                                    </div>
                                    <p className="text-xs text-muted-foreground whitespace-pre-wrap leading-relaxed">
                                        {opportunity.aiSolution.contentBrief}
                                    </p>
                                </div>
                            )}
                        </div>
                    ) : (
                        <div className="text-center py-10 border border-dashed border-border rounded-[var(--radius-md)]">
                            <Sparkles size={28} className="text-primary/50 mx-auto mb-2" />
                            <p className="text-sm font-medium text-foreground">Solución aún no generada</p>
                            <p className="text-xs text-muted-foreground max-w-sm mx-auto mt-1 mb-4">
                                Pulsa el botón superior para que la IA elabore recomendaciones de Title, H1, FAQs y brief a partir de la evidencia recopilada.
                            </p>
                        </div>
                    )}
                </section>
            </div>
        </div>
    );
}
