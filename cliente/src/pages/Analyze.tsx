/* eslint-disable react-hooks/exhaustive-deps */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { useState, useEffect, useRef } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { SearchIcon, GlobeIcon, FileSearchIcon, BrainIcon, CheckCircleIcon, AlertCircle, Loader2, ArrowRightIcon } from "lucide-react";
import { useAppContext } from "../context/AppContext";

const STEPS = [
    { icon: <GlobeIcon size={22} />, label: "Conectando al navegador", desc: "Iniciando sesión de navegador en la nube..." },
    { icon: <FileSearchIcon size={22} />, label: "Escaneando sitio web", desc: "Extrayendo etiquetas meta, enlaces e imágenes..." },
    { icon: <BrainIcon size={22} />, label: "Análisis con IA", desc: "Gemini está analizando tus datos SEO..." },
    { icon: <CheckCircleIcon size={22} />, label: "Reporte Listo", desc: "¡Tu reporte SEO está completo!" },
];

export default function Analyze() {
    const { api } = useAppContext();

    const [url, setUrl] = useState("");
    const [analyzing, setAnalyzing] = useState(false);
    const [currentStep, setCurrentStep] = useState(0);
    const [error, setError] = useState("");
    const [searchParams] = useSearchParams();
    const pollRef = useRef<any>(null);

    const navigate = useNavigate();

    const handleAnalyze = async (submitUrl?: string) => {
        const targetUrl = submitUrl || url;
        if (!targetUrl.trim()) return;
        const projectId = localStorage.getItem("activeProjectId");
        if (!projectId) {
            navigate("/onboarding");
            return;
        }

        if (pollRef.current) clearInterval(pollRef.current);
        setError("");
        setAnalyzing(true);
        setCurrentStep(0);

        try {
            // 0. Connecting
            setCurrentStep(0);
            const res = await api.post('/api/analysis', {
                url: targetUrl.startsWith('http') ? targetUrl : `https://${targetUrl}`,
                projectId,
                scope: "page",
            });
            if (!res.data.success) {
                throw new Error(res.data.message || "Error al iniciar el análisis");
            }

            const analysisId = res.data.analysisId;

            // 1. Scanning
            setCurrentStep(1);

            // Poll for completion
            let attempts = 0;
            const maxAttempts = 60;
            pollRef.current = setInterval(async () => {
                attempts++;
                if (attempts > maxAttempts) {
                    if (pollRef.current) clearInterval(pollRef.current);
                    setError("Tiempo de espera agotado");
                    setAnalyzing(false);
                    return;
                }
                try {
                    const check = await api.get(`/api/analysis/${analysisId}`);
                    const data = check.data.analysis;
                    if (!data) return;

                    if (data.status === 'completed') {
                        if (pollRef.current) clearInterval(pollRef.current);
                        setCurrentStep(3);
                        setTimeout(() => {
                            navigate(`/report/${analysisId}`);
                        }, 1000);
                        return;
                    } else if (data.status === "running") {
                        setCurrentStep(2);
                    }
                    if (data.status === 'failed') {
                        if (pollRef.current) clearInterval(pollRef.current);
                        setError(data.error || "El análisis falló");
                        setAnalyzing(false);
                        return;
                    } else {
                        // Still processing advance visual steps
                        if (attempts > 5) setCurrentStep(2);
                    }
                } catch (error) {
                    if (pollRef.current) clearInterval(pollRef.current);
                    setError("Error al verificar el estado del análisis");
                    setAnalyzing(false);
                    return;
                }
            }, 2000);

        } catch (err: any) {
            console.error("Analysis initiation error:", err);
            setError(err?.response?.data?.message || err.message || "Error al iniciar el análisis");
            setAnalyzing(false);
        }
    };

    const handleSubmit = (e: React.SubmitEvent) => {
        e.preventDefault();
        handleAnalyze();
    };

    useEffect(() => {
        const prefillUrl = searchParams.get("url");
        if (prefillUrl) {
            (() => setUrl(prefillUrl))();
            // Auto-start if URL is provided
            setTimeout(() => handleAnalyze(prefillUrl), 500);
        }

        return () => {
            if (pollRef.current) clearInterval(pollRef.current);
        };
    }, []);

    return (
        <div className="min-h-screen pt-16 md:pt-24 bg-background">
            <div className="max-w-3xl mx-auto px-4 py-12">
                {!analyzing ? (
                    <div>
                        <div className="text-center mb-10 mt-24">
                            <h1 className="font-display text-3xl sm:text-4xl font-semibold text-foreground mb-3" style={{ letterSpacing: '-0.015em' }}>
                                Analiza <span className="gradient-text">Cualquier Sitio Web</span>
                            </h1>
                            <p className="text-muted-foreground text-[16px]">Ingresa una URL para obtener una auditoría SEO completa impulsada por IA.</p>
                        </div>

                        {error && (
                            <div className="mb-6 px-4 py-3 rounded-[var(--radius-md)] severity-critical text-[15px] flex items-center gap-2 max-w-xl mx-auto">
                                <AlertCircle size={18} className="shrink-0" />
                                {error}
                            </div>
                        )}

                        <form onSubmit={handleSubmit} className="max-w-xl mx-auto">
                            <div className="border border-border rounded-full p-1.5 px-2 flex items-center gap-2" style={{ boxShadow: 'var(--shadow-sm)' }}>
                                <div className="flex items-center gap-3 flex-1 px-3">
                                    <SearchIcon size={20} className="text-muted-foreground shrink-0" />
                                    <input
                                        type="text"
                                        value={url}
                                        onChange={(e) => setUrl(e.target.value)}
                                        placeholder="Ingresa la URL del sitio web (ej. miempresa.com)"
                                        className="w-full bg-transparent text-foreground placeholder-muted-foreground outline-none text-[15px] py-3"
                                        id="analyze-url-input"
                                        autoFocus
                                    />
                                </div>
                                <button type="submit" className="bg-primary px-6 py-3 rounded-full flex items-center gap-2 text-white text-[15px] font-medium hover:bg-primary-dark transition-colors shrink-0" id="analyze-submit-btn">
                                    Analizar <ArrowRightIcon className="size-4 shrink-0" />
                                </button>
                            </div>
                        </form>

                        <div className="mt-6 text-center text-[13px] text-muted-foreground">
                            Ejemplos:{" "}
                            {["github.com", "stripe.com", "vercel.com"].map((ex, i) => (
                                <span key={ex}>
                                    <button
                                        onClick={() => {
                                            setUrl(ex);
                                        }}
                                        className="text-primary hover:underline"
                                    >
                                        {ex}
                                    </button>
                                    {i < 2 ? ", " : ""}
                                </span>
                            ))}
                        </div>
                    </div>
                ) : (
                    <div>
                        {/* Analyzing State */}
                        <div className="text-center mb-12">
                            <h2 className="font-display text-2xl font-semibold text-foreground">Analizando tu Sitio Web</h2>
                            <div className="flex justify-center items-center gap-2 mt-2">
                                <Loader2 size={16} className="text-primary/60 mt-0.5 animate-spin" />
                                <p className="text-muted-foreground sm:text-lg">{url}</p>
                            </div>
                        </div>

                        {/* Progress Steps */}
                        <div className="max-w-md mx-auto space-y-4">
                            {STEPS.map((step, i) => {
                                const isComplete = i < currentStep;
                                const isCurrent = i === currentStep;
                                const isPending = i > currentStep;

                                return (
                                    <div key={step.label} className={`flex items-center gap-4 p-4 transition-all border ${isCurrent ? "border-primary/30 bg-primary/5" : isComplete ? "border-border bg-card opacity-60" : "border-border bg-card opacity-30"}`} style={{ borderRadius: 'var(--radius-md)' }}>
                                        <div
                                            className={`w-10 h-10 flex items-center justify-center shrink-0 ${isComplete ? "bg-success/15 text-success" : isCurrent ? "bg-primary text-white" : "bg-muted text-muted-foreground"}`}
                                            style={{ borderRadius: 'var(--radius-sm)' }}
                                        >
                                            {isComplete ? <CheckCircleIcon size={20} /> : step.icon}
                                        </div>
                                        <div className="flex-1">
                                            <p className={`text-[15px] font-medium ${isPending ? "text-muted-foreground" : "text-foreground"}`}>{step.label}</p>
                                            <p className="text-[13px] text-muted-foreground">{step.desc}</p>
                                        </div>
                                        {isCurrent && <div className="w-5 h-5 border-2 border-primary border-t-transparent rounded-full animate-spin shrink-0" />}
                                    </div>
                                );
                            })}
                        </div>

                        <p className="text-center text-[12px] text-muted-foreground mt-8">Esto puede tomar entre 15 y 30 segundos según el sitio web.</p>
                    </div>
                )}
            </div>
        </div>
    );
}
