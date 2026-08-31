import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { AlertCircle, FileSearch, Globe2, Loader2, Play, RefreshCw, XCircle } from "lucide-react";
import { getApiErrorMessage, useAppContext } from "../context/AppContext";
import SeoTabs from "../components/seo/SeoTabs";

type Run = {
    id: string;
    status: "queued" | "discovering" | "running" | "completed" | "failed" | "cancelled";
    rootUrl: string;
    error: string | null;
    pages: { discovered: number; selected: number; audited: number; failed: number; excluded: number };
    capturedAt: string | null;
};

type CrawlPage = {
    id: string;
    url: string;
    status: string;
    source: string;
    httpStatus: number | null;
    indexable: boolean | null;
    score: number | null;
    exclusionReason: string | null;
};

type Issue = { code: string; severity: "critical" | "warning" | "info"; message: string; affectedPages: number; examples: { url: string; evidence: string | null }[] };

const isActive = (status?: string) => ["queued", "discovering", "running"].includes(status || "");

export default function SiteAudit() {
    const { api } = useAppContext();
    const { runId } = useParams();
    const navigate = useNavigate();
    const [run, setRun] = useState<Run | null>(null);
    const [pages, setPages] = useState<CrawlPage[]>([]);
    const [issues, setIssues] = useState<Issue[]>([]);
    const [loading, setLoading] = useState(true);
    const [starting, setStarting] = useState(false);
    const [cancelling, setCancelling] = useState(false);
    const [reauditing, setReauditing] = useState(false);
    const [error, setError] = useState("");

    const loadRun = async () => {
        const projectId = localStorage.getItem("activeProjectId");
        if (!runId && !projectId) {
            navigate("/onboarding", { replace: true });
            return;
        }
        try {
            const response = runId
                ? await api.get(`/api/site-audits/${runId}`)
                : await api.get(`/api/site-audits/latest?projectId=${encodeURIComponent(projectId || "")}`);
            const nextRun = response.data.run as Run | null;
            setRun(nextRun);
            if (!nextRun) return;
            const [pagesResponse, issuesResponse] = await Promise.all([
                api.get(`/api/site-audits/${nextRun.id}/pages`),
                api.get(`/api/site-audits/${nextRun.id}/issues`),
            ]);
            setPages(pagesResponse.data.pages || []);
            setIssues(issuesResponse.data.issues || []);
        } catch (loadError) {
            setError(getApiErrorMessage(loadError, "No pudimos cargar la auditoría de sitio."));
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        void loadRun();
    }, [runId]);

    useEffect(() => {
        if (!isActive(run?.status)) return;
        const timeout = setTimeout(() => void loadRun(), 3_000);
        return () => clearTimeout(timeout);
    }, [run?.status, run?.pages.audited]);

    const startAudit = async () => {
        const projectId = localStorage.getItem("activeProjectId");
        if (!projectId) {
            navigate("/onboarding");
            return;
        }
        setStarting(true);
        setError("");
        try {
            const response = await api.post("/api/site-audits", { projectId });
            navigate(`/seo/${response.data.run.id}`);
        } catch (startError) {
            setError(getApiErrorMessage(startError, "No pudimos iniciar la auditoría de sitio."));
        } finally {
            setStarting(false);
        }
    };

    const cancelAudit = async () => {
        if (!run || !isActive(run.status)) return;
        setCancelling(true);
        setError("");
        try {
            const response = await api.post(`/api/site-audits/${run.id}/cancel`);
            setRun(response.data.run);
            await loadRun();
        } catch (cancelError) {
            setError(getApiErrorMessage(cancelError, "No pudimos cancelar la auditoría de sitio."));
        } finally {
            setCancelling(false);
        }
    };

    const reauditarPaginaPrincipal = async () => {
        const projectId = localStorage.getItem("activeProjectId");
        if (!projectId || !run?.rootUrl) return;
        setReauditing(true);
        setError("");
        try {
            const response = await api.post("/api/jobs/page-audits", { projectId, url: run.rootUrl });
            navigate(`/report/${response.data.job.id}`);
        } catch (reauditError) {
            setError(getApiErrorMessage(reauditError, "No pudimos iniciar la reauditoría de la página principal."));
        } finally {
            setReauditing(false);
        }
    };

    if (loading) return <div className="min-h-screen pt-24 flex justify-center"><Loader2 className="animate-spin text-primary" /></div>;

    return (
        <div className="min-h-screen pt-16 md:pt-24 bg-background">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
                <SeoTabs />
                <div className="flex flex-col sm:flex-row gap-4 justify-between sm:items-start mb-8">
                    <div>
                        <h1 className="font-display text-2xl sm:text-3xl font-semibold text-foreground">Auditoría <span className="gradient-text">SEO del sitio</span></h1>
                        <p className="text-muted-foreground text-[15px] mt-1">Descubrimiento, indexabilidad e incidencias con evidencia por página.</p>
                    </div>
                    <div className="flex gap-2 self-start">
                        {run && <button onClick={reauditarPaginaPrincipal} disabled={reauditing} className="border border-border bg-card px-4 py-2.5 rounded-[var(--radius-sm)] text-foreground text-sm font-medium disabled:opacity-60 flex items-center gap-2 hover:bg-muted transition-colors">{reauditing ? <Loader2 size={16} className="animate-spin" /> : <FileSearch size={16} />} Reauditar página principal</button>}
                        {isActive(run?.status) && <button onClick={cancelAudit} disabled={cancelling} className="border border-rose-500/50 text-rose-400 px-4 py-2.5 rounded-[var(--radius-sm)] text-sm font-medium disabled:opacity-60 flex items-center gap-2">{cancelling ? <Loader2 size={16} className="animate-spin" /> : <XCircle size={16} />} Cancelar</button>}
                        <button onClick={startAudit} disabled={starting || isActive(run?.status)} className="bg-primary px-5 py-2.5 rounded-[var(--radius-sm)] text-white text-sm font-medium disabled:opacity-60 flex items-center gap-2">
                            {starting ? <Loader2 size={16} className="animate-spin" /> : <Play size={16} />} {isActive(run?.status) ? "Auditoría en curso" : "Auditar sitio"}
                        </button>
                    </div>
                </div>

                {error && <div className="mb-6 px-4 py-3 severity-critical flex items-center gap-2 rounded-[var(--radius-md)]"><AlertCircle size={18} />{error}</div>}

                {!run ? (
                    <div className="glass p-12 text-center"><Globe2 size={42} className="mx-auto text-muted-foreground mb-4" /><h2 className="font-semibold text-lg">Todavía no hay una auditoría de sitio</h2><p className="text-muted-foreground text-sm mt-2">Iniciá una para revisar las páginas descubiertas en tu dominio.</p></div>
                ) : (
                    <>
                        <div className="glass p-5 mb-6 flex flex-col sm:flex-row gap-4 justify-between">
                            <div><p className="text-xs uppercase tracking-wide text-muted-foreground">{run.status === "completed" ? "Última auditoría" : "Estado actual"}</p><p className="font-medium text-foreground mt-1">{run.rootUrl}</p><p className="text-sm text-primary mt-1 capitalize">{run.status === "discovering" ? "Descubriendo páginas" : run.status === "running" ? "Auditando páginas" : run.status === "queued" ? "En cola" : run.status === "completed" ? "Completada" : run.status === "cancelled" ? "Cancelada" : "Fallida"}</p></div>
                            {isActive(run.status) && <div className="flex items-center gap-2 text-sm text-muted-foreground"><RefreshCw size={16} className="animate-spin" />Actualización automática</div>}
                        </div>

                        <div className="grid grid-cols-2 lg:grid-cols-5 gap-3 mb-8">
                            {[["Descubiertas", run.pages.discovered], ["Seleccionadas", run.pages.selected], ["Auditadas", run.pages.audited], ["Excluidas", run.pages.excluded], ["Fallidas", run.pages.failed]].map(([label, value]) => <div key={String(label)} className="glass p-4"><p className="text-2xl font-display font-semibold">{value}</p><p className="text-xs text-muted-foreground mt-1">{label}</p></div>)}
                        </div>

                        <div className="grid grid-cols-1 lg:grid-cols-[1.4fr_1fr] gap-6">
                            <section className="bg-card border border-border rounded-[var(--radius-lg)] overflow-hidden">
                                <div className="p-5 border-b border-border"><h2 className="font-semibold">Páginas</h2></div>
                                <div className="divide-y divide-border">
                                    {pages.map((page) => <Link key={page.id} to={`/seo/${run.id}/pages/${page.id}`} className="block p-4 hover:bg-muted/40 transition-colors"><div className="flex gap-3 justify-between"><div className="min-w-0"><p className="text-sm font-medium truncate">{page.url}</p><p className="text-xs text-muted-foreground mt-1">{page.status} · {page.source}{page.httpStatus ? ` · HTTP ${page.httpStatus}` : ""}</p></div><div className="text-right shrink-0"><p className="font-display font-semibold">{page.score ?? "—"}</p><p className="text-xs text-muted-foreground">{page.indexable === null ? "sin dato" : page.indexable ? "indexable" : "no indexable"}</p></div></div></Link>)}
                                    {!pages.length && <p className="p-5 text-sm text-muted-foreground">Las páginas aparecerán al terminar el descubrimiento.</p>}
                                </div>
                            </section>
                            <section className="bg-card border border-border rounded-[var(--radius-lg)] overflow-hidden">
                                <div className="p-5 border-b border-border"><h2 className="font-semibold">Incidencias</h2></div>
                                <div className="divide-y divide-border">{issues.map((issue) => <div key={issue.code} className="p-4"><p className="text-sm font-medium">{issue.message}</p><p className="text-xs text-muted-foreground mt-1">{issue.affectedPages} página(s) afectada(s)</p></div>)}{!issues.length && <p className="p-5 text-sm text-muted-foreground">Las incidencias se agrupan cuando se completan páginas.</p>}</div>
                            </section>
                        </div>
                    </>
                )}
            </div>
        </div>
    );
}
