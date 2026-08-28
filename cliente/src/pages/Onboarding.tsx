import { useState } from "react";
import { ArrowRight, Globe2, Loader2, Plus, X } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useAppContext } from "../context/AppContext";

const MAX_COMPETITORS = 3;

export default function Onboarding() {
    const { api } = useAppContext();
    const navigate = useNavigate();
    const [website, setWebsite] = useState("");
    const [country, setCountry] = useState("AR");
    const [language, setLanguage] = useState("es");
    const [competitor, setCompetitor] = useState("");
    const [competitors, setCompetitors] = useState<string[]>([]);
    const [error, setError] = useState("");
    const [saving, setSaving] = useState(false);

    const addCompetitor = () => {
        const value = competitor.trim();
        if (!value || competitors.length >= MAX_COMPETITORS || competitors.includes(value)) return;
        setCompetitors((current) => [...current, value]);
        setCompetitor("");
    };

    const submit = async (event: React.SubmitEvent) => {
        event.preventDefault();
        setError("");
        setSaving(true);

        try {
            const { data } = await api.post("/api/projects", { website, country, language, competitors });
            if (!data.success || !data.project) throw new Error(data.message || "No pudimos crear el proyecto");
            localStorage.setItem("activeProjectId", data.project._id);
            navigate("/dashboard", { replace: true });
        } catch (requestError: any) {
            setError(requestError.response?.data?.message || requestError.message || "No pudimos crear el proyecto");
        } finally {
            setSaving(false);
        }
    };

    return (
        <main className="min-h-screen bg-background flex items-center justify-center px-4 py-12">
            <section className="w-full max-w-xl glass p-6 sm:p-9">
                <div className="w-11 h-11 rounded-[var(--radius-sm)] flex items-center justify-center bg-primary/10 text-primary mb-6">
                    <Globe2 size={22} />
                </div>
                <p className="text-primary text-sm font-medium mb-2">Configuración inicial</p>
                <h1 className="font-display text-3xl font-semibold text-foreground">Conectá tu primer sitio</h1>
                <p className="mt-3 text-muted-foreground text-[15px]">En menos de un minuto vamos a preparar tu primer análisis de visibilidad.</p>

                <form className="mt-8 space-y-6" onSubmit={submit}>
                    <label className="block">
                        <span className="block text-sm font-medium text-foreground mb-2">¿Cuál es tu sitio web?</span>
                        <input value={website} onChange={(event) => setWebsite(event.target.value)} placeholder="https://tuempresa.com" required className="w-full border border-border bg-background rounded-[var(--radius-sm)] px-4 py-3 text-foreground outline-none focus:border-primary" />
                    </label>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <label className="block">
                            <span className="block text-sm font-medium text-foreground mb-2">País</span>
                            <select value={country} onChange={(event) => setCountry(event.target.value)} className="w-full border border-border bg-background rounded-[var(--radius-sm)] px-4 py-3 text-foreground outline-none focus:border-primary">
                                <option value="AR">Argentina</option>
                                <option value="MX">México</option>
                                <option value="ES">España</option>
                                <option value="CL">Chile</option>
                                <option value="CO">Colombia</option>
                                <option value="US">Estados Unidos</option>
                            </select>
                        </label>
                        <label className="block">
                            <span className="block text-sm font-medium text-foreground mb-2">Idioma</span>
                            <select value={language} onChange={(event) => setLanguage(event.target.value)} className="w-full border border-border bg-background rounded-[var(--radius-sm)] px-4 py-3 text-foreground outline-none focus:border-primary">
                                <option value="es">Español</option>
                                <option value="en">English</option>
                                <option value="pt">Português</option>
                            </select>
                        </label>
                    </div>

                    <div>
                        <span className="block text-sm font-medium text-foreground mb-2">Competidores <span className="text-muted-foreground font-normal">(opcional, hasta 3)</span></span>
                        <div className="flex gap-2">
                            <input value={competitor} onChange={(event) => setCompetitor(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter") { event.preventDefault(); addCompetitor(); } }} placeholder="competidor.com" className="min-w-0 flex-1 border border-border bg-background rounded-[var(--radius-sm)] px-4 py-3 text-foreground outline-none focus:border-primary" />
                            <button type="button" onClick={addCompetitor} disabled={competitors.length >= MAX_COMPETITORS} className="px-3 rounded-[var(--radius-sm)] border border-border text-foreground hover:bg-muted disabled:opacity-50" aria-label="Añadir competidor"><Plus size={18} /></button>
                        </div>
                        {competitors.length > 0 && <div className="flex flex-wrap gap-2 mt-3">{competitors.map((item) => <span key={item} className="inline-flex items-center gap-1 rounded-full bg-primary/10 text-primary px-3 py-1 text-sm">{item}<button type="button" onClick={() => setCompetitors((items) => items.filter((value) => value !== item))} aria-label={`Quitar ${item}`}><X size={14} /></button></span>)}</div>}
                    </div>

                    {error && <p className="text-sm text-danger">{error}</p>}
                    <button disabled={saving} type="submit" className="w-full flex items-center justify-center gap-2 py-3 rounded-full bg-primary text-white font-medium hover:bg-primary-dark disabled:opacity-60">
                        {saving ? <Loader2 size={18} className="animate-spin" /> : <>Crear proyecto <ArrowRight size={17} /></>}
                    </button>
                </form>
            </section>
        </main>
    );
}
