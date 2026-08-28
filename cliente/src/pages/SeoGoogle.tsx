import { useEffect, useState } from "react";
import { AlertCircle, CheckCircle2, Loader2, RefreshCw } from "lucide-react";
import SeoTabs from "../components/seo/SeoTabs";
import { getApiErrorMessage, useAppContext } from "../context/AppContext";

type Property = { siteUrl: string; permissionLevel: string };
type Metric = { query?: string; page?: string; date?: string; clicks: number; impressions: number; ctr: number; position: number };
type Overview = { connection: null | { email: string; status: string }; property: Property | null; run: null | { startDate: string; endDate: string; capturedAt: string }; daily: Metric[]; queries: Metric[]; pages: Metric[] };

const percentage = (value: number) => `${(value * 100).toFixed(1)}%`;

export default function SeoGoogle() {
    const { api } = useAppContext();
    const [data, setData] = useState<Overview | null>(null);
    const [properties, setProperties] = useState<Property[]>([]);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");
    const projectId = localStorage.getItem("activeProjectId");

    const load = async () => {
        if (!projectId) return;
        try { const response = await api.get(`/api/google-search-console/overview?projectId=${encodeURIComponent(projectId)}`); setData(response.data); }
        catch (loadError) { setError(getApiErrorMessage(loadError, "No pudimos cargar Search Console.")); }
    };
    useEffect(() => { void load(); }, []);
    const connect = () => { if (projectId) window.location.assign(`${api.defaults.baseURL}/api/google-search-console/connect?projectId=${encodeURIComponent(projectId)}`); };
    const loadProperties = async () => { if (!projectId) return; setBusy(true); try { const response = await api.get(`/api/google-search-console/properties?projectId=${encodeURIComponent(projectId)}`); setProperties(response.data.properties || []); } catch (requestError) { setError(getApiErrorMessage(requestError)); } finally { setBusy(false); } };
    const select = async (property: Property) => { if (!projectId) return; setBusy(true); try { await api.post("/api/google-search-console/property", { projectId, ...property }); await load(); } catch (requestError) { setError(getApiErrorMessage(requestError)); } finally { setBusy(false); } };
    const sync = async () => { if (!projectId) return; setBusy(true); try { await api.post("/api/google-search-console/sync", { projectId }); await load(); } catch (requestError) { setError(getApiErrorMessage(requestError)); } finally { setBusy(false); } };
    const quickWins = (data?.queries || []).filter((metric) => metric.position >= 8 && metric.position <= 20 && metric.impressions > 0).slice(0, 20);

    return <div className="min-h-screen pt-16 md:pt-24 bg-background"><div className="max-w-6xl mx-auto px-4 sm:px-6 py-8"><SeoTabs /><h1 className="font-display text-2xl font-semibold">Google Search Console</h1><p className="text-sm text-muted-foreground mt-1 mb-6">Datos reales de búsqueda. Google puede demorar algunos días en consolidarlos.</p>{error && <div className="severity-critical p-3 rounded-[var(--radius-md)] flex gap-2 mb-5"><AlertCircle size={18} />{error}</div>}{!projectId ? <p className="text-muted-foreground">Primero elegí o creá un proyecto.</p> : !data?.connection ? <section className="glass p-7"><h2 className="font-semibold">Conectá tu propiedad</h2><p className="text-sm text-muted-foreground mt-2 mb-4">Autorizás acceso de solo lectura a Search Console. Las credenciales se guardan cifradas en el servidor.</p><button onClick={connect} className="bg-primary text-white px-4 py-2 rounded-[var(--radius-sm)] text-sm">Conectar Google</button></section> : !data.property ? <section className="glass p-7"><div className="flex gap-2 items-center"><CheckCircle2 size={19} className="text-primary" /><h2 className="font-semibold">Google conectado</h2></div><p className="text-sm text-muted-foreground mt-2 mb-4">Elegí la propiedad que corresponde a este proyecto.</p><button onClick={loadProperties} disabled={busy} className="border border-border px-4 py-2 rounded-[var(--radius-sm)] text-sm">{busy ? "Buscando…" : "Ver propiedades"}</button><div className="mt-4 space-y-2">{properties.map((property) => <button key={property.siteUrl} onClick={() => select(property)} className="w-full text-left border border-border p-3 rounded-[var(--radius-sm)] text-sm hover:border-primary"><strong>{property.siteUrl}</strong><span className="text-muted-foreground ml-2">{property.permissionLevel}</span></button>)}</div></section> : <><section className="glass p-5 flex flex-col sm:flex-row gap-4 justify-between mb-6"><div><p className="font-medium">{data.property.siteUrl}</p><p className="text-xs text-muted-foreground mt-1">{data.run ? `Última sincronización: ${new Date(data.run.capturedAt).toLocaleString()} · Datos ${data.run.startDate} a ${data.run.endDate}` : "Todavía no hay datos importados"}</p></div><button onClick={sync} disabled={busy} className="bg-primary text-white px-4 py-2 rounded-[var(--radius-sm)] text-sm flex gap-2 items-center self-start disabled:opacity-60">{busy ? <Loader2 size={16} className="animate-spin" /> : <RefreshCw size={16} />}Sincronizar</button></section><div className="grid lg:grid-cols-2 gap-6"><MetricTable title="Queries con potencial" rows={quickWins} field="query" /><MetricTable title="Landing pages" rows={data.pages || []} field="page" /></div></>}</div></div>;
}

function MetricTable({ title, rows, field }: { title: string; rows: Metric[]; field: "query" | "page" }) {
    return <section className="bg-card border border-border rounded-[var(--radius-lg)] overflow-hidden"><div className="p-4 border-b border-border"><h2 className="font-semibold">{title}</h2></div><div className="divide-y divide-border">{rows.length ? rows.map((row, index) => <div className="p-3 grid grid-cols-[1fr_auto_auto] gap-3 text-sm" key={`${row[field]}-${index}`}><span className="truncate">{row[field]}</span><span>{row.impressions} imp.</span><span>#{row.position.toFixed(1)} · {percentage(row.ctr)}</span></div>) : <p className="p-5 text-sm text-muted-foreground">Sin datos para mostrar todavía.</p>}</div></section>;
}
