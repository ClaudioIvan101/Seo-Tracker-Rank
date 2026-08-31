import { useState } from "react";
import {
    X,
    Check,
    Sparkles,
    ShieldCheck,
    Trophy,
    Flame,
    Loader2,
    Lock,
    ExternalLink,
} from "lucide-react";
import { getApiErrorMessage, useAppContext } from "../context/AppContext";

interface Props {
    isOpen: boolean;
    onClose: () => void;
    reason?: string;
}

export default function UpgradeModal({ isOpen, onClose, reason }: Props) {
    const { api } = useAppContext();
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    if (!isOpen) return null;

    const handleSubscribe = async () => {
        setLoading(true);
        setError("");
        try {
            const res = await api.post("/api/payments/subscribe", {
                returnUrl: window.location.href,
            });
            const initPoint = res.data?.subscription?.initPoint || res.data?.initPoint;
            if (initPoint) {
                window.location.href = initPoint;
            } else {
                setError("No pudimos generar el enlace de pago. Intenta de nuevo.");
            }
        } catch (err: any) {
            setError(getApiErrorMessage(err, "Error al iniciar suscripción con Mercado Pago."));
        } finally {
            setLoading(false);
        }
    };

    const features = [
        {
            icon: <ShieldCheck size={18} className="text-emerald-400" />,
            title: "Auditoría SEO de hasta 100 páginas",
            desc: "Rastreo profundo de estructura, directivas robots, velocidad y Core Web Vitals.",
        },
        {
            icon: <Trophy size={18} className="text-amber-500" />,
            title: "30 Keywords & Top 10 Google en vivo",
            desc: "Monitoreo de posiciones exactas y desglose de competidores líderes con DataForSEO.",
        },
        {
            icon: <Sparkles size={18} className="text-indigo-400" />,
            title: "15 Prompts GEO & 60 consultas de IA al mes",
            desc: "Mide cómo responden los motores de búsqueda generativa ante tu marca y rivales.",
        },
        {
            icon: <Flame size={18} className="text-rose-400" />,
            title: "Opportunity Engine con Gemini AI ilimitado",
            desc: "Soluciones completas de Titles, Metas, FAQs y Content Briefs generadas al instante.",
        },
        {
            icon: <Lock size={18} className="text-primary" />,
            title: "Hasta 5 Proyectos simultáneos",
            desc: "Administra múltiples dominios y marcas desde una sola cuenta.",
        },
    ];

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-background/80 backdrop-blur-md animate-fadeIn">
            <div className="relative w-full max-w-xl bg-card border border-border rounded-[var(--radius-lg)] p-6 sm:p-8 shadow-2xl space-y-6">
                {/* Botón Cerrar */}
                <button
                    onClick={onClose}
                    className="absolute top-4 right-4 p-2 text-muted-foreground hover:text-foreground rounded-full hover:bg-muted/40 transition-colors"
                >
                    <X size={20} />
                </button>

                {/* Header */}
                <div className="text-center space-y-2 pt-2">
                    <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary/10 text-primary text-xs font-bold uppercase tracking-wider">
                        <Sparkles size={14} /> Plan Pro
                    </div>
                    <h2 className="font-display text-2xl sm:text-3xl font-bold text-foreground">
                        Desbloquea todo el potencial de <span className="gradient-text">Rankora</span>
                    </h2>
                    {reason ? (
                        <p className="text-xs sm:text-sm text-amber-400 bg-amber-500/10 p-2.5 rounded-[var(--radius-sm)] font-medium">
                            {reason}
                        </p>
                    ) : (
                        <p className="text-xs sm:text-sm text-muted-foreground">
                            Escala tus auditorías técnicas, monitoreo de palabras clave y visibilidad en motores de IA.
                        </p>
                    )}
                </div>

                {/* Precios */}
                <div className="glass p-5 rounded-[var(--radius-md)] text-center space-y-1">
                    <div className="flex items-baseline justify-center gap-1">
                        <span className="text-3xl sm:text-4xl font-extrabold font-display text-foreground">
                            $26.600
                        </span>
                        <span className="text-xs text-muted-foreground font-medium">ARS / mes</span>
                        <span className="text-xs text-muted-foreground/70 ml-2">(o $19 USD)</span>
                    </div>
                    <p className="text-[11px] text-muted-foreground">
                        Suscripción mensual recurrente · Cancela en cualquier momento con 1 clic.
                    </p>
                </div>

                {/* Lista de Características */}
                <div className="space-y-3">
                    {features.map((f, i) => (
                        <div key={i} className="flex items-start gap-3 text-xs">
                            <div className="p-1 rounded-full bg-muted/60 shrink-0 mt-0.5">
                                <Check size={13} className="text-primary" />
                            </div>
                            <div>
                                <span className="font-semibold text-foreground">{f.title}: </span>
                                <span className="text-muted-foreground">{f.desc}</span>
                            </div>
                        </div>
                    ))}
                </div>

                {error && (
                    <div className="p-3 bg-danger/10 border border-danger/20 rounded text-danger text-xs text-center">
                        {error}
                    </div>
                )}

                {/* Botón de Acción */}
                <div className="pt-2">
                    <button
                        onClick={handleSubscribe}
                        disabled={loading}
                        className="w-full bg-primary hover:bg-primary/90 text-white py-3.5 px-6 rounded-[var(--radius-sm)] text-sm font-semibold flex items-center justify-center gap-2 transition-all shadow-lg hover:shadow-primary/25 disabled:opacity-60"
                    >
                        {loading ? (
                            <Loader2 size={18} className="animate-spin" />
                        ) : (
                            <>
                                <span>Suscribirme con Mercado Pago</span>
                                <ExternalLink size={16} />
                            </>
                        )}
                    </button>
                    <p className="text-[10px] text-muted-foreground text-center mt-2.5">
                        Procesado de forma 100% segura mediante la pasarela oficial de Mercado Pago.
                    </p>
                </div>
            </div>
        </div>
    );
}
