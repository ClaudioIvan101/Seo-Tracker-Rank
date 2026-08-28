import { useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";
import { AlertCircle, CheckSquare, Loader2, Play, Plus, Sparkles } from "lucide-react";
import { Link } from "react-router-dom";
import { getApiErrorMessage, useAppContext } from "../context/AppContext";

type Profile = { brandName: string; brandAliases: string[]; category: string; country: string; language: string; competitors: { name: string; aliases: string[] }[] };
type Prompt = { _id: string; text: string; active: boolean; source: string };
type Run = { id: string; status: string; plannedExecutions: number; completedExecutions: number; failedExecutions: number; providers: string[]; createdAt: string };

const formatProviderName = (provider: string) => {
    switch (provider) {
        case "dataforseo_ai_overview":
        case "google_ai_overview":
            return "Google AI Overview (DataForSEO)";
        case "openai":
            return "OpenAI Search";
        case "gemini":
            return "Google Gemini";
        case "perplexity":
            return "Perplexity Sonar";
        default:
            return provider.replace(/_/g, " ");
    }
};

export default function AiVisibility() {
    const { api } = useAppContext();
    const projectId = localStorage.getItem("activeProjectId");
    const [profile, setProfile] = useState<Profile | null>(null);
    const [prompts, setPrompts] = useState<Prompt[]>([]);
    const [runs, setRuns] = useState<Run[]>([]);
    const [providers, setProviders] = useState<string[]>([]);
    const [selectedProviders, setSelectedProviders] = useState<string[]>([]);
    const [newPrompt, setNewPrompt] = useState("");
    const [loading, setLoading] = useState(true);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");

    const load = async () => {
        if (!projectId) { setLoading(false); return; }
        try {
            const [profileResponse, promptsResponse, runsResponse] = await Promise.all([
                api.get(`/api/ai-visibility/profile?projectId=${encodeURIComponent(projectId)}`), api.get(`/api/ai-visibility/prompts?projectId=${encodeURIComponent(projectId)}`), api.get(`/api/ai-visibility/runs?projectId=${encodeURIComponent(projectId)}`),
            ]);
            setProfile(profileResponse.data.profile); setProviders(profileResponse.data.configuredProviders || []); setSelectedProviders((current) => current.length ? current : profileResponse.data.configuredProviders || []); setPrompts(promptsResponse.data.prompts || []); setRuns(runsResponse.data.runs || []);
        } catch (loadError) { setError(getApiErrorMessage(loadError, "No pudimos cargar la visibilidad IA.")); }
        finally { setLoading(false); }
    };
    useEffect(() => { void load(); }, []);
    const activePrompts = useMemo(() => prompts.filter((prompt) => prompt.active).length, [prompts]);

    const saveProfile = async (event: FormEvent) => { event.preventDefault(); if (!profile || !projectId) return; setBusy(true); setError(""); try { const response = await api.put("/api/ai-visibility/profile", { projectId, ...profile }); setProfile(response.data.profile); } catch (requestError) { setError(getApiErrorMessage(requestError)); } finally { setBusy(false); } };
    const generate = async () => { if (!projectId) return; setBusy(true); try { await api.post("/api/ai-visibility/prompts/generate", { projectId }); await load(); } catch (requestError) { setError(getApiErrorMessage(requestError)); } finally { setBusy(false); } };
    const addPrompt = async (event: FormEvent) => { event.preventDefault(); if (!projectId || !newPrompt.trim()) return; setBusy(true); try { await api.post("/api/ai-visibility/prompts", { projectId, text: newPrompt }); setNewPrompt(""); await load(); } catch (requestError) { setError(getApiErrorMessage(requestError)); } finally { setBusy(false); } };
    const togglePrompt = async (prompt: Prompt) => { try { await api.patch(`/api/ai-visibility/prompts/${prompt._id}`, { active: !prompt.active }); setPrompts((current) => current.map((item) => item._id === prompt._id ? { ...item, active: !item.active } : item)); } catch (requestError) { setError(getApiErrorMessage(requestError)); } };
    const run = async () => { if (!projectId) return; setBusy(true); try { await api.post("/api/ai-visibility/runs", { projectId, providers: selectedProviders }); await load(); } catch (requestError) { setError(getApiErrorMessage(requestError)); } finally { setBusy(false); } };
    const toggleProvider = (provider: string) => setSelectedProviders((current) => current.includes(provider) ? current.filter((item) => item !== provider) : [...current, provider]);

    if (loading) return <div className="min-h-screen pt-24 flex justify-center"><Loader2 className="animate-spin text-primary" /></div>;
    if (!projectId) return <div className="min-h-screen pt-24 max-w-5xl mx-auto px-4">Elegí o creá un proyecto antes de medir visibilidad IA.</div>;
    return <div className="min-h-screen pt-16 md:pt-24 bg-background"><div className="max-w-6xl mx-auto px-4 sm:px-6 py-8"><div className="flex flex-col sm:flex-row justify-between gap-4 mb-8"><div><h1 className="font-display text-2xl font-semibold">Visibilidad <span className="gradient-text">GEO</span></h1><p className="text-sm text-muted-foreground mt-1">Evidencia por prompt y proveedor; no representa un ranking universal de IA.</p></div><button disabled={busy || !activePrompts || !selectedProviders.length} onClick={run} className="bg-primary text-white px-4 py-2.5 rounded-[var(--radius-sm)] text-sm flex items-center gap-2 self-start disabled:opacity-60"><Play size={16} />Ejecutar {activePrompts * selectedProviders.length || 0} consultas</button></div>{error && <div className="severity-critical p-3 rounded-[var(--radius-md)] flex gap-2 mb-6"><AlertCircle size={18} />{error}</div>}{profile && <form onSubmit={saveProfile} className="glass p-5 mb-6"><div className="flex justify-between gap-3 mb-4"><h2 className="font-semibold">Perfil GEO</h2><button disabled={busy} className="text-sm text-primary">Guardar</button></div><div className="grid sm:grid-cols-2 gap-3"><input value={profile.brandName} onChange={(event) => setProfile({ ...profile, brandName: event.target.value })} placeholder="Marca" className="bg-background border border-border rounded-[var(--radius-sm)] px-3 py-2 text-sm" /><input value={profile.category} onChange={(event) => setProfile({ ...profile, category: event.target.value })} placeholder="Categoría, ej. software SEO" className="bg-background border border-border rounded-[var(--radius-sm)] px-3 py-2 text-sm" /></div><p className="text-xs text-muted-foreground mt-3">Los prompts y sus respuestas se envían únicamente a los proveedores que selecciones. Las respuestas se almacenan cifradas.</p></form>}<div className="grid lg:grid-cols-[1.3fr_.7fr] gap-6"><section className="bg-card border border-border rounded-[var(--radius-lg)] overflow-hidden"><div className="p-4 border-b border-border flex justify-between gap-3"><div><h2 className="font-semibold">Prompts</h2><p className="text-xs text-muted-foreground">Revisá y activá solo los que querés medir.</p></div><button onClick={generate} disabled={busy || !profile?.category} className="text-sm text-primary flex items-center gap-1"><Sparkles size={15} />Generar plantillas</button></div><form onSubmit={addPrompt} className="p-3 flex gap-2 border-b border-border"><input value={newPrompt} onChange={(event) => setNewPrompt(event.target.value)} maxLength={1200} placeholder="Agregar prompt propio" className="flex-1 bg-transparent outline-none text-sm" /><button className="text-primary"><Plus size={18} /></button></form><div className="divide-y divide-border">{prompts.map((prompt) => <button onClick={() => togglePrompt(prompt)} key={prompt._id} className="w-full text-left p-4 flex gap-3 hover:bg-muted/30"><CheckSquare size={18} className={prompt.active ? "text-primary shrink-0" : "text-muted-foreground shrink-0"} /><span className="text-sm">{prompt.text}</span></button>)}{!prompts.length && <p className="p-6 text-sm text-muted-foreground">Guardá el perfil y generá plantillas para empezar.</p>}</div></section><aside className="space-y-6"><section className="glass p-5"><h2 className="font-semibold">Proveedores habilitados</h2>{providers.length ? <div className="space-y-2 mt-4">{providers.map((provider) => <label key={provider} className="flex items-center gap-2 text-sm"><input type="checkbox" checked={selectedProviders.includes(provider)} onChange={() => toggleProvider(provider)} />{formatProviderName(provider)}</label>)}</div> : <p className="text-sm text-muted-foreground mt-3">No hay credenciales de DataForSEO configuradas en el backend.</p>}<p className="text-xs text-muted-foreground mt-4">En Vercel Hobby las ejecuciones son manuales; no se promete monitoreo semanal automático.</p></section><section className="bg-card border border-border rounded-[var(--radius-lg)] overflow-hidden"><div className="p-4 border-b border-border"><h2 className="font-semibold">Ejecuciones</h2></div><div className="divide-y divide-border">{runs.map((item) => <Link to={`/ai-visibility/${item.id}`} key={item.id} className="block p-4 hover:bg-muted/30"><div className="flex justify-between gap-2"><span className="text-sm capitalize">{item.status}</span><span className="text-xs text-muted-foreground">{item.completedExecutions + item.failedExecutions}/{item.plannedExecutions}</span></div><p className="text-xs text-muted-foreground mt-1">{new Date(item.createdAt).toLocaleString()}</p></Link>)}{!runs.length && <p className="p-4 text-sm text-muted-foreground">Todavía no hay ejecuciones.</p>}</div></section></aside></div></div></div>;

}

