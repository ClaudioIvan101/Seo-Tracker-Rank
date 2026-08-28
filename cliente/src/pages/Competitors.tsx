import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
    Users2,
    Bot,
    Loader2,
    AlertCircle,
    CheckCircle2,
    XCircle,
    Settings,
} from "lucide-react";

import { getApiErrorMessage, useAppContext } from "../context/AppContext";

type CompetitorStat = {
    name: string;
    aiMentionsCount: number;
    aiShareOfMentions: number;
    citationsCount: number;
    promptsWon: number;
};

type PromptBreakdown = {
    prompt: string;
    provider: string;
    youMentioned: boolean;
    competitorsMentioned: string[];
};

type ComparisonData = {
    brandName: string;
    domain: string;
    you: {
        brandName: string;
        aiShareOfMentions: number;
        aiMentionsCount: number;
        keywordsTop10: number;
        citationsCount: number;
        promptsWon: number;
    };
    competitors: CompetitorStat[];
    promptsBreakdown: PromptBreakdown[];
};

export default function Competitors() {
    const { api } = useAppContext();
    const projectId = localStorage.getItem("activeProjectId");
    const [data, setData] = useState<ComparisonData | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const loadComparison = async () => {
        if (!projectId) {
            setLoading(false);
            return;
        }
        try {
            const res = await api.get(`/api/competitors/comparison?projectId=${encodeURIComponent(projectId)}`);
            setData(res.data.comparison);
        } catch (err) {
            setError(getApiErrorMessage(err, "No pudimos cargar la comparativa de competidores."));
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        void loadComparison();
    }, [projectId]);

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
                <p className="text-muted-foreground">Seleccioná un proyecto para ver la comparativa de competidores.</p>
            </div>
        );
    }

    return (
        <div className="min-h-screen pt-16 md:pt-20 pb-20 bg-background">
            <div className="max-w-6xl mx-auto px-4 sm:px-6">
                {/* Header */}
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-8 pt-4">
                    <div>
                        <h1 className="font-display text-2xl sm:text-3xl font-semibold flex items-center gap-2">
                            Competitor <span className="gradient-text">Intelligence</span>
                        </h1>
                        <p className="text-sm text-muted-foreground mt-1">
                            Comparativa de presencia entre tu marca y tus competidores en Google SERP y motores de IA.
                        </p>
                    </div>

                    <Link
                        to="/ai-visibility"
                        className="bg-card border border-border hover:bg-muted text-foreground text-xs font-medium px-3.5 py-2 rounded-full inline-flex items-center gap-1.5 transition-colors shadow-sm"
                    >
                        <Settings size={14} /> Configurar Competidores
                    </Link>
                </div>

                {error && (
                    <div className="severity-critical p-4 rounded-[var(--radius-md)] flex items-center gap-3 mb-6">
                        <AlertCircle size={18} className="shrink-0" />
                        <span className="text-sm">{error}</span>
                    </div>
                )}

                {data && (
                    <div className="space-y-8">
                        {/* Comparativa Principal: You vs Competidores */}
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                            {/* Tarjeta de Tu Marca */}
                            <div className="bg-card border-2 border-primary/40 rounded-[var(--radius-lg)] p-5 relative overflow-hidden shadow-sm">
                                <div className="absolute top-0 right-0 px-3 py-1 bg-primary text-white text-[10px] font-bold rounded-bl uppercase">
                                    Tu Marca
                                </div>
                                <h2 className="font-display text-lg font-bold text-foreground truncate">
                                    {data.you.brandName}
                                </h2>
                                <p className="text-xs text-muted-foreground mb-4">{data.domain || "Tu Dominio"}</p>

                                <div className="space-y-3 text-sm">
                                    <div className="flex justify-between items-center pb-2 border-b border-border">
                                        <span className="text-muted-foreground text-xs">Share of Mentions (IA):</span>
                                        <strong className="text-primary font-display font-bold text-base">
                                            {data.you.aiShareOfMentions}%
                                        </strong>
                                    </div>
                                    <div className="flex justify-between items-center pb-2 border-b border-border">
                                        <span className="text-muted-foreground text-xs">Keywords en Top 10:</span>
                                        <strong className="text-foreground">{data.you.keywordsTop10}</strong>
                                    </div>
                                    <div className="flex justify-between items-center">
                                        <span className="text-muted-foreground text-xs">Citas a tu Dominio:</span>
                                        <strong className="text-foreground">{data.you.citationsCount}</strong>
                                    </div>
                                </div>
                            </div>

                            {/* Tarjetas de Competidores */}
                            {data.competitors.map((comp, i) => (
                                <div
                                    key={i}
                                    className="bg-card border border-border rounded-[var(--radius-lg)] p-5 shadow-sm space-y-4"
                                >
                                    <div>
                                        <span className="text-[10px] text-muted-foreground uppercase font-semibold tracking-wider">
                                            Competidor {i + 1}
                                        </span>
                                        <h3 className="font-display text-base font-bold text-foreground truncate">
                                            {comp.name}
                                        </h3>
                                    </div>

                                    <div className="space-y-3 text-sm">
                                        <div className="flex justify-between items-center pb-2 border-b border-border">
                                            <span className="text-muted-foreground text-xs">Share of Mentions:</span>
                                            <strong className="text-foreground font-display font-bold">
                                                {comp.aiShareOfMentions}%
                                            </strong>
                                        </div>
                                        <div className="flex justify-between items-center pb-2 border-b border-border">
                                            <span className="text-muted-foreground text-xs">Menciones Totales:</span>
                                            <strong className="text-foreground">{comp.aiMentionsCount}</strong>
                                        </div>
                                        <div className="flex justify-between items-center">
                                            <span className="text-muted-foreground text-xs">Citas / Fuentes:</span>
                                            <strong className="text-foreground">{comp.citationsCount}</strong>
                                        </div>
                                    </div>
                                </div>
                            ))}

                            {!data.competitors.length && (
                                <div className="md:col-span-2 bg-card border border-dashed border-border rounded-[var(--radius-lg)] p-6 flex flex-col items-center justify-center text-center">
                                    <Users2 size={32} className="text-muted-foreground/60 mb-2" />
                                    <p className="text-sm font-semibold">No hay competidores agregados</p>
                                    <p className="text-xs text-muted-foreground mt-1 mb-4">
                                        Agregá hasta 3 competidores en la configuración del Perfil GEO para compararte automáticamente.
                                    </p>
                                    <Link
                                        to="/ai-visibility"
                                        className="text-xs text-primary hover:underline font-medium"
                                    >
                                        Ir al Perfil GEO
                                    </Link>
                                </div>
                            )}
                        </div>

                        {/* Desglose de Prompts Ganados vs Perdidos */}
                        {data.promptsBreakdown.length > 0 && (
                            <section className="bg-card border border-border rounded-[var(--radius-lg)] overflow-hidden shadow-sm">
                                <div className="p-4 border-b border-border">
                                    <h2 className="font-semibold text-sm text-foreground flex items-center gap-2">
                                        <Bot size={16} className="text-primary" /> Desglose por Prompt y Motor de IA
                                    </h2>
                                    <p className="text-xs text-muted-foreground mt-0.5">
                                        Muestra si tu marca fue nombrada frente a los competidores en cada consulta.
                                    </p>
                                </div>

                                <div className="divide-y divide-border">
                                    {data.promptsBreakdown.map((item, index) => (
                                        <div
                                            key={index}
                                            className="p-4 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 hover:bg-muted/20 transition-colors"
                                        >
                                            <div className="space-y-1 flex-1">
                                                <div className="flex items-center gap-2">
                                                    <span className="text-[11px] px-2 py-0.5 rounded bg-muted font-medium text-muted-foreground uppercase">
                                                        {item.provider}
                                                    </span>
                                                    <p className="text-sm font-medium text-foreground">{item.prompt}</p>
                                                </div>
                                            </div>

                                            <div className="flex items-center gap-4 text-xs shrink-0">
                                                <div className="flex items-center gap-1.5">
                                                    <span className="text-muted-foreground">Tu Marca:</span>
                                                    {item.youMentioned ? (
                                                        <span className="inline-flex items-center gap-1 text-emerald-400 font-medium">
                                                            <CheckCircle2 size={14} /> Mencionada
                                                        </span>
                                                    ) : (
                                                        <span className="inline-flex items-center gap-1 text-muted-foreground font-normal">
                                                            <XCircle size={14} className="text-muted-foreground/60" /> No
                                                        </span>
                                                    )}
                                                </div>

                                                {item.competitorsMentioned.length > 0 && (
                                                    <div className="flex items-center gap-1">
                                                        <span className="text-muted-foreground">Competidores:</span>
                                                        <span className="px-2 py-0.5 rounded-full bg-rose-500/10 text-rose-400 text-[11px]">
                                                            {item.competitorsMentioned.join(", ")}
                                                        </span>
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </section>
                        )}
                    </div>
                )}
            </div>
        </div>
    );
}
