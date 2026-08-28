import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { CheckCircle, Loader2 } from "lucide-react";
import toast from "react-hot-toast";
import { useAppContext } from "../../context/AppContext";

export default function Pricing() {
    const { user, api } = useAppContext();
    const navigate = useNavigate();
    const [loading, setLoading] = useState(false);
    const [proPlan, setProPlan] = useState({ amount: 26600, referenceUsd: 19 });

    useEffect(() => {
        api.get("/api/billing/plan")
            .then(({ data }) => {
                if (data.success && data.plan) {
                    setProPlan({ amount: data.plan.amount, referenceUsd: data.plan.referenceUsd });
                }
            })
            .catch(() => undefined);
    }, []);

    const startSubscription = async () => {
        if (!user) {
            navigate("/login?redirect=/");
            return;
        }

        setLoading(true);
        try {
            const { data } = await api.post("/api/billing/subscriptions");
            if (!data.initPoint) throw new Error();
            window.location.assign(data.initPoint);
        } catch (error: any) {
            const code = error.response?.data?.code;
            if (code === "ALREADY_SUBSCRIBED") {
                toast.success("Ya tenés una suscripción Pro activa.");
            } else {
                toast.error("No pudimos iniciar la suscripción. Intentá nuevamente.");
            }
        } finally {
            setLoading(false);
        }
    };

    return (
        <section className="relative md:min-h-screen flex flex-col justify-center items-center max-lg:py-24">
            <div className="max-w-5xl w-full mx-auto px-4 ">
                <div className="text-center mb-14">
                    <h2 className="font-display text-3xl sm:text-4xl font-semibold mb-4 text-foreground" style={{ letterSpacing: '-0.015em' }}>
                        Planes <span className="gradient-text">Simples y Claros</span>
                    </h2>
                    <p className="text-muted-foreground text-[16px]">Comienza gratis. Escala cuando lo necesites.</p>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-3xl mx-auto">
                    {/* Free */}
                    <div className="bg-card border border-border p-8 flex flex-col" style={{ borderRadius: 'var(--radius-lg)', boxShadow: 'var(--shadow-sm)' }}>
                        <h3 className="text-xl font-semibold mb-1 text-foreground">Gratis</h3>
                        <div className="flex items-baseline gap-1 mb-6">
                            <span className="text-4xl font-bold text-foreground font-display">$0</span>
                            <span className="text-muted-foreground">/mes</span>
                        </div>
                        <ul className="space-y-3 mb-8 flex-1">
                            {["Auditoría SEO de páginas del proyecto", "Puntaje e incidencias técnicas", "Historial de análisis", "Detección de problemas", "Recomendaciones claras"].map((item) => (
                                <li key={item} className="flex items-center gap-2 text-[15px] text-muted-foreground">
                                    <CheckCircle size={16} className="text-primary shrink-0" />
                                    {item}
                                </li>
                            ))}
                        </ul>
                        <Link to="/register" className="block w-full py-3 rounded-full bg-primary/10 text-foreground text-center text-[15px] font-medium hover:bg-primary/15 transition-colors">
                            Comenzar Gratis
                        </Link>
                    </div>

                    {/* Pro */}
                    <div className="relative p-8 flex flex-col bg-card border border-primary/30 overflow-hidden" style={{ borderRadius: 'var(--radius-lg)', boxShadow: 'var(--shadow)' }}>
                        <div className="absolute top-4 right-4 px-3 py-1 rounded-full bg-primary text-white text-xs font-medium">
                            Popular
                        </div>
                        <h3 className="text-xl font-semibold mb-1 text-foreground">Pro</h3>
                        <div className="flex items-baseline gap-1 mb-6">
                            <span className="text-4xl font-bold text-primary font-display">${new Intl.NumberFormat("es-AR").format(proPlan.amount)}</span>
                            <span className="text-muted-foreground">ARS/mes</span>
                        </div>
                        <p className="text-xs text-muted-foreground -mt-4 mb-6">Aprox. USD {proPlan.referenceUsd}/mes</p>
                        <ul className="space-y-3 mb-8 flex-1">
                            {["Suscripción mensual", "Auditoría SEO de páginas del proyecto", "Puntaje e incidencias técnicas", "Historial de análisis", "Acceso a próximas funciones Pro"].map((item) => (
                                <li key={item} className="flex items-center gap-2 text-[15px] text-muted-foreground">
                                    <CheckCircle size={16} className="text-primary shrink-0" />
                                    {item}
                                </li>
                            ))}
                        </ul>
                        <button onClick={startSubscription} disabled={loading || user?.plan === "pro"} className="w-full py-3 rounded-full bg-primary text-white text-center text-[15px] font-medium hover:bg-primary-dark transition-colors disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center gap-2">
                            {loading ? <Loader2 size={18} className="animate-spin" /> : user?.plan === "pro" ? "Plan Pro activo" : "Actualizar a Pro"}
                        </button>
                    </div>
                </div>
            </div>
        </section>
    );
}
