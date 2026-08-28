import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { AlertCircle, ArrowLeft, ExternalLink, Loader2 } from "lucide-react";
import IssueCard from "../components/IssueCard";
import { getApiErrorMessage, useAppContext } from "../context/AppContext";

export default function SiteAuditPage() {
    const { api } = useAppContext();
    const { runId, pageId } = useParams();
    const [data, setData] = useState<any>(null);
    const [error, setError] = useState("");

    useEffect(() => {
        api.get(`/api/site-audits/${runId}/pages/${pageId}`).then((response) => setData(response.data)).catch((loadError) => setError(getApiErrorMessage(loadError, "No pudimos cargar la página auditada.")));
    }, [pageId, runId]);

    if (error) return <div className="min-h-screen pt-24 max-w-3xl mx-auto px-4"><p className="severity-critical p-4 rounded-[var(--radius-md)]">{error}</p></div>;
    if (!data) return <div className="min-h-screen pt-24 flex justify-center"><Loader2 className="animate-spin text-primary" /></div>;
    const { page, audit } = data;
    const scores = (audit?.performanceData?.lighthouse?.scores || {}) as Record<string, number | null>;

    return <div className="min-h-screen pt-16 md:pt-24 bg-background"><div className="max-w-5xl mx-auto px-4 sm:px-6 py-8"><Link to={`/seo/${runId}`} className="inline-flex gap-2 items-center text-sm text-muted-foreground hover:text-foreground mb-6"><ArrowLeft size={16} />Volver a auditoría SEO</Link><div className="bg-card border border-border p-6 rounded-[var(--radius-lg)]"><div className="flex justify-between gap-4"><div className="min-w-0"><h1 className="font-display text-xl font-semibold truncate">{page.url}</h1><p className="text-sm text-muted-foreground mt-2">HTTP {page.httpStatus || "—"} · {page.indexable ? "Indexable" : page.indexable === false ? "No indexable" : "Sin dato"}</p></div><a href={page.url} target="_blank" rel="noreferrer" className="text-primary"><ExternalLink size={18} /></a></div></div>{audit ? <><div className="grid grid-cols-2 sm:grid-cols-4 gap-3 my-6">{Object.entries(scores).map(([key, value]) => <div key={key} className="glass p-4"><p className="text-xl font-semibold">{value ?? "—"}</p><p className="text-xs text-muted-foreground capitalize">{key}</p></div>)}</div><section className="space-y-3"><h2 className="font-semibold text-lg">Incidencias con evidencia</h2>{audit.issues?.length ? audit.issues.map((issue: any, index: number) => <IssueCard key={`${issue.code}-${index}`} issue={issue} />) : <p className="text-muted-foreground text-sm">No se encontraron incidencias en esta página.</p>}</section></> : <div className="mt-6 flex gap-2 text-muted-foreground"><AlertCircle size={18} />La página todavía no tiene un resultado completo.</div>}</div></div>;
}
