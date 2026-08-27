/* eslint-disable @typescript-eslint/no-explicit-any */
import { ChartNoAxesColumnIcon } from "lucide-react";
import { homefooterLinks } from "../../assets/assets";
import { SiX, SiInstagram, SiFacebook, SiTwitch } from "@icons-pack/react-simple-icons";

export default function Footer() {
    return (
        <footer className="border-t border-border py-12 bg-card text-foreground">
            <div className="max-w-7xl mx-auto px-4">
                <div className="grid grid-cols-2 md:grid-cols-6 gap-12 mb-12">
                    <div className="col-span-2">
                        <div className="flex items-center gap-2 mb-4">
                            <ChartNoAxesColumnIcon className="text-primary" size={20} />
                            <span className="text-xl font-semibold font-display">Rankora</span>
                        </div>
                        <p className="text-[15px] text-muted-foreground mb-6 w-5/6">Optimiza tu sitio web para los motores de búsqueda con análisis impulsados por IA y seguimiento en tiempo real.</p>
                        <div className="flex items-center gap-4">
                            <a href="#" className="text-muted-foreground hover:text-primary transition-colors">
                                <SiX size={18} />
                            </a>
                            <a href="#" className="text-muted-foreground hover:text-primary transition-colors">
                                <SiInstagram size={18} />
                            </a>
                            <a href="#" className="text-muted-foreground hover:text-primary transition-colors">
                                <SiFacebook size={18} />
                            </a>
                            <a href="#" className="text-muted-foreground hover:text-primary transition-colors">
                                <SiTwitch size={18} />
                            </a>
                        </div>
                    </div>

                    {homefooterLinks.map((section: any) => (
                        <div key={section.title}>
                            <h3 className="mb-4 text-[13px] font-semibold uppercase tracking-wider text-muted-foreground">{section.title}</h3>
                            <ul className="space-y-1">
                                {section.links.map((link: any) => (
                                    <li key={link}>
                                        <a href="#" className="text-[15px] text-muted-foreground hover:text-primary transition-colors">
                                            {link}
                                        </a>
                                    </li>
                                ))}
                            </ul>
                        </div>
                    ))}
                </div>

                <div className="pt-8 border-t border-border flex flex-col md:flex-row items-center justify-between gap-4">
                    <p className="text-[12px] text-muted-foreground">© {new Date().getFullYear()} Rankora. Todos los derechos reservados.</p>
                    <div className="flex items-center gap-6">
                        <span className="text-[12px] text-muted-foreground">Estado: Todos los sistemas operativos</span>
                    </div>
                </div>
            </div>
        </footer>
    );
}
