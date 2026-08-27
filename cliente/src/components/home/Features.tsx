/* eslint-disable @typescript-eslint/no-explicit-any */
import { homeFeaturesData } from "../../assets/assets";

export default function Features() {
    return (
        <section className="relative md:min-h-screen flex flex-col justify-center items-center max-lg:py-24">
            <div className="max-w-6xl mx-auto flex flex-col items-center justify-center px-4 ">
                <div className="text-center mb-14">
                    <h2 className="font-display text-3xl sm:text-4xl font-semibold mb-8 text-foreground" style={{ letterSpacing: '-0.015em' }}>
                        Todo lo que necesitas para <span className="gradient-text">posicionarte mejor</span>
                    </h2>
                    <p className="text-muted-foreground max-w-lg mx-auto text-[16px]">Auditoría y optimización SEO integral impulsada por renderizado de navegador e inteligencia artificial.</p>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 lg:gap-7">
                    {homeFeaturesData.map((f: any) => (
                        <div key={f.title} className="bg-card border border-border p-6 hover:bg-muted/30 transition-all group" style={{ borderRadius: 'var(--radius-lg)', boxShadow: 'var(--shadow-sm)' }}>
                            <div className="text-primary mb-4 group-hover:-translate-y-0.5 transition-transform duration-300 inline-block">{f.icon}</div>
                            <h3 className="text-[17px] font-medium mb-2 text-foreground">{f.title}</h3>
                            <p className="w-5/6 text-[15px] text-muted-foreground leading-relaxed">{f.desc}</p>
                        </div>
                    ))}
                </div>
            </div>
        </section>
    );
}
