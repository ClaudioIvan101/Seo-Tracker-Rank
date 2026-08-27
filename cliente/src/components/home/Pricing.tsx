import { Link } from "react-router-dom";
import { CheckCircle } from "lucide-react";

export default function Pricing() {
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
                            {["5 análisis por día", "Informe SEO completo", "Análisis de keywords", "Detección de problemas", "Exportar resultados"].map((item) => (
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
                            <span className="text-4xl font-bold text-primary font-display">$19</span>
                            <span className="text-muted-foreground">/mes</span>
                        </div>
                        <ul className="space-y-3 mb-8 flex-1">
                            {["Análisis ilimitados", "Procesamiento prioritario", "Análisis de competidores", "Historial de rankings", "Acceso a la API", "Reportes por email"].map((item) => (
                                <li key={item} className="flex items-center gap-2 text-[15px] text-muted-foreground">
                                    <CheckCircle size={16} className="text-primary shrink-0" />
                                    {item}
                                </li>
                            ))}
                        </ul>
                        <button className="w-full py-3 rounded-full bg-primary text-white text-center text-[15px] font-medium hover:bg-primary-dark transition-colors">
                            Actualizar a Pro
                        </button>
                    </div>
                </div>
            </div>
        </section>
    );
}
