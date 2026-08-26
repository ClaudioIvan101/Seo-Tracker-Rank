import { Link } from "react-router-dom";
import { CheckCircle } from "lucide-react";

export default function Pricing() {
    return (
        <section className="relative md:min-h-screen flex flex-col justify-center items-center max-lg:py-24">
            <div className="bg-dot-pattern absolute inset-0 -z-1 opacity-10"></div>
            <div className="max-w-5xl w-full mx-auto px-4 ">
                <div className="text-center mb-14">
                    <h2 className="text-3xl sm:text-4xl font-semibold mb-4 text-foreground">
                        Planes <span className="gradient-text">Simples y Claros</span>
                    </h2>
                    <p className="text-muted-foreground">Comienza gratis. Escala cuando lo necesites.</p>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-3xl mx-auto">
                    {/* Free */}
                    <div className="bg-card border border-border rounded-2xl p-8 flex flex-col">
                        <h3 className="text-xl font-semibold mb-1 text-foreground">Gratis</h3>
                        <div className="flex items-baseline gap-1 mb-6">
                            <span className="text-4xl font-bold text-foreground">$0</span>
                            <span className="text-muted-foreground">/mes</span>
                        </div>
                        <ul className="space-y-3 mb-8 flex-1">
                            {["5 análisis por día", "Informe SEO completo", "Análisis de keywords", "Detección de problemas", "Exportar resultados"].map((item) => (
                                <li key={item} className="flex items-center gap-2 text-sm text-muted-foreground">
                                    <CheckCircle size={16} className="text-primary shrink-0" />
                                    {item}
                                </li>
                            ))}
                        </ul>
                        <Link to="/register" className="block w-full py-3 rounded-xl bg-primary/10 text-secondary-foreground text-center text-sm  hover:opacity-90 transition-colors">
                            Comenzar Gratis
                        </Link>
                    </div>

                    {/* Pro */}
                    <div className="relative rounded-2xl p-8 flex flex-col bg-card border border-primary/30 overflow-hidden">
                        <div className="absolute top-4 right-4 px-3 py-1 rounded-full bg-primary text-white text-xs font-medium">
                            Popular
                        </div>
                        <h3 className="text-xl font-semibold mb-1 text-foreground">Pro</h3>
                        <div className="flex items-baseline gap-1 mb-6">
                            <span className="text-4xl font-bold text-primary">$19</span>
                            <span className="text-muted-foreground">/mes</span>
                        </div>
                        <ul className="space-y-3 mb-8 flex-1">
                            {["Análisis ilimitados", "Procesamiento prioritario", "Análisis de competidores", "Historial de rankings", "Acceso a la API", "Reportes por email"].map((item) => (
                                <li key={item} className="flex items-center gap-2 text-sm text-muted-foreground">
                                    <CheckCircle size={16} className="text-primary shrink-0" />
                                    {item}
                                </li>
                            ))}
                        </ul>
                        <button className="w-full py-3 rounded-xl bg-primary text-white text-center text-sm font-medium hover:opacity-90 transition-opacity shadow-sm shadow-primary/30">
                            Actualizar a Pro
                        </button>
                    </div>
                </div>
            </div>
        </section>
    );
}
