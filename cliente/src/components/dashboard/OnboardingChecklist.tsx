import { useState } from "react";
import { Link } from "react-router-dom";
import {
    CheckCircle2,
    Circle,
    ArrowRight,
    Sparkles,
    ShieldCheck,
    Search,
    Flame,
    ChevronDown,
    ChevronUp,
    Rocket,
} from "lucide-react";

interface OnboardingData {
    hasProject: boolean;
    hasSiteAudit: boolean;
    hasKeywords: boolean;
    hasGeoProfile: boolean;
    hasReviewedOpportunity: boolean;
    completedSteps: number;
    totalSteps: number;
    percentage: number;
}

interface Props {
    onboarding: OnboardingData;
    projectName: string;
}

export default function OnboardingChecklist({ onboarding, projectName }: Props) {
    const [collapsed, setCollapsed] = useState(false);
    const isCompleted = onboarding.percentage === 100;

    const steps = [
        {
            id: "project",
            title: "Crear y verificar tu proyecto",
            description: `Dominio activo: ${projectName || "Configurado"}`,
            done: onboarding.hasProject,
            link: "/dashboard",
            icon: <Rocket size={16} />,
            actionLabel: "Ver proyecto",
        },
        {
            id: "audit",
            title: "Ejecutar auditoría técnica de sitio",
            description: "Analiza salud técnica, velocidad y directivas robots en todas las páginas.",
            done: onboarding.hasSiteAudit,
            link: "/seo",
            icon: <ShieldCheck size={16} />,
            actionLabel: "Iniciar auditoría SEO",
        },
        {
            id: "keywords",
            title: "Monitorear al menos 3 palabras clave",
            description: "Rastrea tus posiciones orgánicas y descubre los 10 líderes de Google.",
            done: onboarding.hasKeywords,
            link: "/seo/rankings",
            icon: <Search size={16} />,
            actionLabel: "Agregar keywords",
        },
        {
            id: "geo",
            title: "Configurar tu perfil GEO y marcas rivales",
            description: "Mide cómo responden los motores de búsqueda generativa (IA) ante tu marca.",
            done: onboarding.hasGeoProfile,
            link: "/ai-visibility",
            icon: <Sparkles size={16} />,
            actionLabel: "Configurar GEO",
        },
        {
            id: "opportunities",
            title: "Revisar y resolver oportunidades con IA",
            description: "Aplica las soluciones generadas por Gemini para títulos, metadatos y contenido.",
            done: onboarding.hasReviewedOpportunity,
            link: "/opportunities",
            icon: <Flame size={16} />,
            actionLabel: "Ver oportunidades",
        },
    ];

    return (
        <div className="bg-card border border-border rounded-[var(--radius-lg)] p-5 sm:p-6 mb-8 shadow-sm transition-all">
            <div className="flex items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center text-primary shrink-0">
                        <Rocket size={20} />
                    </div>
                    <div>
                        <h2 className="font-semibold text-base sm:text-lg text-foreground flex items-center gap-2">
                            Puesta en marcha de tu proyecto
                            <span className="text-xs px-2.5 py-0.5 rounded-full bg-primary/10 text-primary font-bold">
                                {onboarding.completedSteps}/{onboarding.totalSteps} completados ({onboarding.percentage}%)
                            </span>
                        </h2>
                        <p className="text-xs sm:text-sm text-muted-foreground mt-0.5">
                            {isCompleted
                                ? "¡Excelente! Has configurado todos los pilares de tu estrategia SEO y GEO."
                                : "Completa estos pasos para obtener diagnósticos y oportunidades precisas."}
                        </p>
                    </div>
                </div>

                <button
                    onClick={() => setCollapsed(!collapsed)}
                    className="p-2 text-muted-foreground hover:text-foreground hover:bg-muted/40 rounded-lg transition-colors"
                    title={collapsed ? "Mostrar pasos" : "Ocultar pasos"}
                >
                    {collapsed ? <ChevronDown size={20} /> : <ChevronUp size={20} />}
                </button>
            </div>

            {/* Barra de Progreso */}
            <div className="w-full bg-muted/60 h-2 rounded-full mt-4 overflow-hidden">
                <div
                    className="bg-primary h-full transition-all duration-700 ease-out"
                    style={{ width: `${Math.max(8, onboarding.percentage)}%` }}
                />
            </div>

            {/* Lista de Pasos */}
            {!collapsed && (
                <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3 mt-5 pt-4 border-t border-border/60">
                    {steps.map((step) => (
                        <div
                            key={step.id}
                            className={`p-4 rounded-[var(--radius-md)] border text-xs flex flex-col justify-between transition-all ${
                                step.done
                                    ? "bg-emerald-500/5 border-emerald-500/20"
                                    : "bg-muted/20 border-border hover:border-primary/40"
                            }`}
                        >
                            <div className="space-y-1.5 mb-3">
                                <div className="flex items-center justify-between">
                                    <span className="flex items-center gap-1.5 font-semibold text-foreground">
                                        {step.icon}
                                        <span>{step.title}</span>
                                    </span>
                                    {step.done ? (
                                        <CheckCircle2 size={16} className="text-emerald-400 shrink-0" />
                                    ) : (
                                        <Circle size={16} className="text-muted-foreground shrink-0" />
                                    )}
                                </div>
                                <p className="text-muted-foreground text-[11px] leading-relaxed">
                                    {step.description}
                                </p>
                            </div>

                            {!step.done && (
                                <Link
                                    to={step.link}
                                    className="inline-flex items-center gap-1 text-primary font-medium hover:underline text-[11px] pt-1"
                                >
                                    <span>{step.actionLabel}</span>
                                    <ArrowRight size={12} />
                                </Link>
                            )}
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}
