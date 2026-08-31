import { useEffect, useState } from "react";
import { ArrowLeft, Loader2, RefreshCw, XCircle } from "lucide-react";
import { Link, useParams } from "react-router-dom";
import ProviderResultCard from "../components/ai-visibility/ProviderResultCard";
import { getApiErrorMessage, useAppContext } from "../context/AppContext";

type RunData = { run: { status: string; plannedExecutions: number; completedExecutions: number; failedExecutions: number; error: string | null }; results: any[] };
const active = (status: string) => ["queued", "running"].includes(status);

export default function AiVisibilityRun() {
    const { api } = useAppContext(); const { runId } = useParams(); const [data, setData] = useState<RunData | null>(null); const [error, setError] = useState(""); const [cancelling, setCancelling] = useState(false);
    const load = async () => { try { const response = await api.get(`/api/ai-visibility/runs/${runId}`); setData(response.data); } catch (requestError) { setError(getApiErrorMessage(requestError, "No pudimos cargar la ejecución.")); } };
    useEffect(() => { void load(); }, [runId]);
    useEffect(() => { if (!data || !active(data.run.status)) return; const timeout = setTimeout(() => void load(), 3_000); return () => clearTimeout(timeout); }, [data?.run.status, data?.results.length]);
    const cancel = async () => { if (!runId || cancelling) return; setCancelling(true); setError(""); try { await api.post(`/api/ai-visibility/runs/${runId}/cancel`); await load(); } catch (cancelError) { setError(getApiErrorMessage(cancelError, "No pudimos cancelar la ejecución.")); } finally { setCancelling(false); } };
    if (error) return <div className="min-h-screen pt-24 max-w-5xl mx-auto px-4 text-danger">{error}</div>;
    if (!data) return <div className="min-h-screen pt-24 flex justify-center"><Loader2 className="animate-spin text-primary" /></div>;
    return <div className="min-h-screen pt-16 md:pt-24 bg-background"><div className="max-w-6xl mx-auto px-4 sm:px-6 py-8"><Link to="/ai-visibility" className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground mb-5"><ArrowLeft size={16} />Volver a visibilidad IA</Link><div className="glass p-5 flex justify-between gap-4 mb-6"><div><h1 className="font-display text-xl font-semibold capitalize">Ejecución {data.run.status}</h1><p className="text-sm text-muted-foreground mt-1">{data.run.completedExecutions} completadas · {data.run.failedExecutions} fallidas · {data.run.plannedExecutions} planificadas</p></div><div className="flex items-center gap-2">{active(data.run.status) && <button onClick={cancel} disabled={cancelling} className="inline-flex items-center gap-2 rounded-[var(--radius-sm)] border border-rose-500/50 px-3 py-2 text-sm font-medium text-rose-400 transition-colors hover:bg-rose-500/10 disabled:opacity-60">{cancelling ? <Loader2 size={15} className="animate-spin" /> : <XCircle size={15} />} Cancelar</button>}{active(data.run.status) && <RefreshCw className="animate-spin text-primary" />}</div></div>{data.run.error && <p className="text-danger mb-5">{data.run.error}</p>}<div className="grid lg:grid-cols-2 gap-4">{data.results.map((result) => <ProviderResultCard key={result.id} result={result} />)}{!data.results.length && <p className="text-muted-foreground">Preparando consultas…</p>}</div></div></div>;
}
