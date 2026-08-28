/* eslint-disable react-hooks/exhaustive-deps */
import { useState, useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { SearchIcon, AlertCircle, Loader2, ArrowRightIcon } from "lucide-react";
import { getApiErrorMessage, useAppContext } from "../context/AppContext";
import JobProgress from "../components/JobProgress";
import { useJobPolling, type AuditJob } from "../hooks/useJobPolling";

export default function Analyze() {
    const { api } = useAppContext();

    const [url, setUrl] = useState("");
    const [analyzing, setAnalyzing] = useState(false);
    const [error, setError] = useState("");
    const [searchParams] = useSearchParams();
    const [activeJobId, setActiveJobId] = useState<string | null>(null);
    const [failedJob, setFailedJob] = useState<AuditJob | null>(null);

    const navigate = useNavigate();
    const { job, error: pollingError } = useJobPolling(api, activeJobId, analyzing);

    const handleAnalyze = async (submitUrl?: string) => {
        const targetUrl = submitUrl || url;
        if (!targetUrl.trim()) return;
        const projectId = localStorage.getItem("activeProjectId");
        if (!projectId) {
            navigate("/onboarding");
            return;
        }

        setError("");
        setFailedJob(null);
        setActiveJobId(null);
        setAnalyzing(true);

        try {
            const res = await api.post('/api/jobs/page-audits', {
                url: targetUrl.startsWith('http') ? targetUrl : `https://${targetUrl}`,
                projectId,
            });
            if (!res.data.success) {
                throw new Error(res.data.message || "Error al iniciar el análisis");
            }
            setActiveJobId(res.data.job.id);

        } catch (err) {
            console.error("Analysis initiation error:", err);
            setError(getApiErrorMessage(err, "No pudimos iniciar el análisis."));
            setAnalyzing(false);
        }
    };

    const retryFailedJob = async () => {
        if (!failedJob) return;
        setError("");
        setActiveJobId(null);
        setAnalyzing(true);
        try {
            const response = await api.post(`/api/jobs/${failedJob.id}/retry`);
            setFailedJob(null);
            setActiveJobId(response.data.job.id);
        } catch (retryError) {
            setError(getApiErrorMessage(retryError, "No pudimos reintentar la auditoría."));
            setAnalyzing(false);
        }
    };

    const handleSubmit = (e: React.SubmitEvent) => {
        e.preventDefault();
        handleAnalyze();
    };

    useEffect(() => {
        if (pollingError) {
            setError(getApiErrorMessage(pollingError, "No pudimos verificar el estado de la auditoría."));
            setAnalyzing(false);
            return;
        }
        if (!job) return;
        if (job.status === "completed") {
            navigate(`/report/${job.id}`, { replace: true });
        } else if (job.status === "failed") {
            setFailedJob(job);
            setError(job.error || "No pudimos completar la auditoría.");
            setAnalyzing(false);
        }
    }, [job, pollingError]);

    useEffect(() => {
        const prefillUrl = searchParams.get("url");
        if (prefillUrl) {
            (() => setUrl(prefillUrl))();
            // Auto-start if URL is provided
            setTimeout(() => handleAnalyze(prefillUrl), 500);
        }

    }, []);

    return (
        <div className="min-h-screen pt-16 md:pt-24 bg-background">
            <div className="max-w-3xl mx-auto px-4 py-12">
                {!analyzing ? (
                    <div>
                        <div className="text-center mb-10 mt-24">
                            <h1 className="font-display text-3xl sm:text-4xl font-semibold text-foreground mb-3" style={{ letterSpacing: '-0.015em' }}>
                                Analizá una página de <span className="gradient-text">tu proyecto</span>
                            </h1>
                            <p className="text-muted-foreground text-[16px]">Ingresá una URL del dominio que configuraste para obtener una auditoría SEO técnica.</p>
                        </div>

                        {error && (
                            <div className="mb-6 px-4 py-3 rounded-[var(--radius-md)] severity-critical text-[15px] flex items-center gap-2 max-w-xl mx-auto">
                                <AlertCircle size={18} className="shrink-0" />
                                <span className="flex-1">{error}</span>
                                {failedJob && failedJob.attempts < failedJob.maxAttempts && (
                                    <button type="button" onClick={retryFailedJob} className="text-sm font-medium underline underline-offset-2">Reintentar</button>
                                )}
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
                                        placeholder="Ej. https://tudominio.com/pagina"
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

                        <p className="mt-6 text-center text-[13px] text-muted-foreground">La URL debe pertenecer al dominio de tu proyecto.</p>
                    </div>
                ) : (
                    <div>
                        {/* Analyzing State */}
                        <div className="text-center mb-12">
                            <h2 className="font-display text-2xl font-semibold text-foreground">Analizando una página</h2>
                            <div className="flex justify-center items-center gap-2 mt-2">
                                <Loader2 size={16} className="text-primary/60 mt-0.5 animate-spin" />
                                <p className="text-muted-foreground sm:text-lg">{url}</p>
                            </div>
                        </div>

                        <JobProgress job={job} />

                        <p className="text-center text-[12px] text-muted-foreground mt-8">Esto puede tomar entre 15 y 30 segundos según el sitio web.</p>
                    </div>
                )}
            </div>
        </div>
    );
}
