import { SearchIcon, ArrowRightIcon } from "lucide-react";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { HomeWave } from "../../assets/assets";

export default function Hero() {
    const [url, setUrl] = useState("");
    const navigate = useNavigate();

    const handleQuickAnalyze = (e: React.SubmitEvent) => {
        e.preventDefault();
        navigate(`/analyze?url=${encodeURIComponent(url)}`);
    };

    return (
        <section className="max-w-2xl mx-auto px-4 py-40 sm:py-44 min-h-screen text-center">
            <div className="inline-flex items-center gap-2 px-4 py-1.5 bg-primary/5 rounded-full text-xs text-primary mb-6 border border-primary/20">
                <div className="relative flex items-center justify-center">
                    <div className="absolute bg-primary size-2 rounded-full animate-ping"></div>
                    <div className="bg-primary size-1.5 rounded-full"></div>
                </div>
                Impulsado por BrowserBase y Gemini AI
            </div>
            <h1 className="text-4xl sm:text-5xl md:text-6xl font-medium leading-tight mb-6 text-foreground">
                Analiza y Mejora tus <span className="gradient-text dm-serif">Posiciones SEO</span>
            </h1>
            <p className="text-sm  text-muted-foreground max-w-xl mx-auto mb-10 leading-relaxed">Obtén auditorías SEO instantáneas con IA para cualquier sitio web. Descubre problemas técnicos, optimiza el rendimiento y supera a tu competencia.</p>

            {/* URL Input Bar */}
            <form onSubmit={handleQuickAnalyze} className="max-w-2xl mx-auto relative">
                <div className="bg-card border border-border rounded-full px-2 py-1.5 flex items-center gap-2 animate-pulse-glow">
                    <div className="flex items-center gap-2 flex-1 px-3">
                        <SearchIcon size={16} className="text-muted-foreground shrink-0" />
                        <input type="text" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="Ingresa la URL de la web (ej. miempresa.com)" className="w-full bg-transparent text-foreground placeholder-muted-foreground outline-none text-sm py-2" id="hero-url-input" />
                    </div>

                    <button type="submit" className="bg-primary px-5 py-2.5 rounded-full text-white text-sm hover:opacity-90 transition-opacity shrink-0 flex items-center gap-2 shadow-sm shadow-primary/30" id="hero-analyze-btn">
                        Analizar
                        <ArrowRightIcon size={14} />
                    </button>
                </div>
            </form>

            <p className="text-muted-foreground text-sm mt-6 ">Gratis — Sin tarjeta de crédito requerida • 5 análisis por día</p>

            {/* Animated Wave */}
            <div className="absolute bottom-0 left-0 w-full overflow-hidden pointer-events-none -z-1">
                <HomeWave />
            </div>
        </section>
    );
}
