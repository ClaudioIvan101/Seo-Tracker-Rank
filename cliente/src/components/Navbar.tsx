import { Link, useLocation, useNavigate } from "react-router-dom";
import { useEffect, useState } from "react";
import {
    BarChart3,
    ChartNoAxesColumnIcon,
    FileSearch,
    Flame,
    History,
    LogOut,
    Menu,
    Moon,
    Sparkles,
    Sun,
    Users2,
    X,
} from "lucide-react";
import { useAppContext } from "../context/AppContext";
import { useTheme } from "../context/ThemeContext";

type NavbarProps = {
    workspace: boolean;
};

const navigationItems = [
    { path: "/dashboard", label: "Panel", icon: BarChart3 },
    { path: "/opportunities", label: "Oportunidades", icon: Flame },
    { path: "/seo", label: "SEO", icon: FileSearch },
    { path: "/ai-visibility", label: "GEO", icon: Sparkles },
    { path: "/competitors", label: "Competidores", icon: Users2 },
    { path: "/history", label: "Historial", icon: History },
];

const isCurrentPath = (pathname: string, itemPath: string) => pathname === itemPath || (itemPath !== "/dashboard" && pathname.startsWith(`${itemPath}/`));

function ThemeToggle({ compact = false }: { compact?: boolean }) {
    const { theme, setTheme } = useTheme();
    const nextTheme = theme === "dark" ? "light" : "dark";

    if (compact) {
        return (
            <button type="button" onClick={() => setTheme(nextTheme)} className="inline-flex size-10 items-center justify-center rounded-[var(--radius-sm)] text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-primary" aria-label={`Activar modo ${nextTheme === "dark" ? "oscuro" : "claro"}`}>
                {theme === "dark" ? <Sun size={18} /> : <Moon size={18} />}
            </button>
        );
    }

    return (
        <div className="flex items-center gap-1 rounded-[var(--radius-sm)] border border-border bg-muted/60 p-1" aria-label="Tema">
            <button type="button" onClick={() => setTheme("light")} className={`inline-flex size-8 items-center justify-center rounded-[7px] transition-colors focus-visible:ring-2 focus-visible:ring-primary ${theme === "light" ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"}`} aria-label="Modo claro">
                <Sun size={14} />
            </button>
            <button type="button" onClick={() => setTheme("dark")} className={`inline-flex size-8 items-center justify-center rounded-[7px] transition-colors focus-visible:ring-2 focus-visible:ring-primary ${theme === "dark" ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"}`} aria-label="Modo oscuro">
                <Moon size={14} />
            </button>
        </div>
    );
}

function Brand({ to }: { to: string }) {
    return (
        <Link to={to} className="group inline-flex items-center gap-2.5 rounded-[var(--radius-sm)] px-1 py-1 text-foreground focus-visible:ring-2 focus-visible:ring-primary">
            <span className="inline-flex size-8 items-center justify-center rounded-[9px] bg-primary text-white shadow-sm transition-transform duration-200 group-hover:-translate-y-0.5">
                <ChartNoAxesColumnIcon size={17} strokeWidth={2.3} />
            </span>
            <span className="font-display text-[16px] font-semibold tracking-tight">Rankora</span>
        </Link>
    );
}

function NavigationLinks({ onNavigate }: { onNavigate?: () => void }) {
    const { pathname } = useLocation();

    return (
        <nav aria-label="Navegación principal" className="space-y-1">
            {navigationItems.map(({ path, label, icon: Icon }) => {
                const active = isCurrentPath(pathname, path);
                return (
                    <Link key={path} to={path} onClick={onNavigate} aria-current={active ? "page" : undefined} className={`group flex items-center gap-3 rounded-[var(--radius-sm)] px-3 py-2.5 text-sm font-medium transition-colors focus-visible:ring-2 focus-visible:ring-primary ${active ? "bg-primary text-white shadow-sm" : "text-muted-foreground hover:bg-muted hover:text-foreground"}`}>
                        <Icon size={18} strokeWidth={active ? 2.4 : 1.9} />
                        <span>{label}</span>
                    </Link>
                );
            })}
        </nav>
    );
}

function AccountControls({ onLogout }: { onLogout: () => void }) {
    const { user } = useAppContext();
    const name = user?.name?.trim() || "Usuario";
    const plan = user?.plan || "free";

    return (
        <div className="border-t border-border pt-4">
            <div className="mb-3 flex items-center gap-2.5 px-2">
                <span className="inline-flex size-8 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-bold text-white">{name.charAt(0).toUpperCase()}</span>
                <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-foreground">{name}</p>
                    <p className="truncate text-xs text-muted-foreground">{user?.email || ""}</p>
                </div>
                <span className="rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-primary">{plan}</span>
            </div>
            <div className="flex items-center justify-between gap-2">
                <ThemeToggle />
                <button type="button" onClick={onLogout} className="inline-flex items-center gap-2 rounded-[var(--radius-sm)] px-2.5 py-2 text-sm text-muted-foreground transition-colors hover:bg-danger/10 hover:text-danger focus-visible:ring-2 focus-visible:ring-primary">
                    <LogOut size={16} />
                    Salir
                </button>
            </div>
        </div>
    );
}

function WorkspaceSidebar() {
    const { logout } = useAppContext();
    const navigate = useNavigate();
    const location = useLocation();
    const [mobileOpen, setMobileOpen] = useState(false);
    const closeMobile = () => setMobileOpen(false);
    const handleLogout = () => {
        closeMobile();
        logout();
        navigate("/");
    };

    useEffect(() => {
        closeMobile();
    }, [location.pathname]);

    useEffect(() => {
        if (!mobileOpen) return undefined;
        const closeOnEscape = (event: KeyboardEvent) => {
            if (event.key === "Escape") closeMobile();
        };
        window.addEventListener("keydown", closeOnEscape);
        return () => window.removeEventListener("keydown", closeOnEscape);
    }, [mobileOpen]);

    return (
        <>
            <aside className="fixed inset-y-0 left-0 z-50 hidden w-[248px] flex-col border-r border-border bg-background px-4 py-5 lg:flex" aria-label="Barra lateral">
                <Brand to="/dashboard" />
                <div className="mt-10">
                    <p className="mb-2 px-3 text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">Workspace</p>
                    <NavigationLinks />
                </div>
                <div className="mt-auto"><AccountControls onLogout={handleLogout} /></div>
            </aside>

            <header className="sticky top-0 z-40 flex h-14 items-center justify-between border-b border-border bg-background/90 px-4 backdrop-blur lg:hidden">
                <Brand to="/dashboard" />
                <div className="flex items-center gap-1">
                    <ThemeToggle compact />
                    <button type="button" onClick={() => setMobileOpen(true)} className="inline-flex size-10 items-center justify-center rounded-[var(--radius-sm)] text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-primary" aria-label="Abrir navegación" aria-expanded={mobileOpen} aria-controls="mobile-navigation">
                        <Menu size={20} />
                    </button>
                </div>
            </header>

            {mobileOpen && (
                <div className="fixed inset-0 z-[60] lg:hidden" role="dialog" aria-modal="true" aria-label="Navegación">
                    <button type="button" aria-label="Cerrar navegación" className="absolute inset-0 bg-black/40" onClick={closeMobile} />
                    <aside id="mobile-navigation" className="relative flex h-full w-[min(82vw,320px)] flex-col bg-background px-4 py-5 shadow-2xl">
                        <div className="flex items-center justify-between">
                            <Brand to="/dashboard" />
                            <button type="button" onClick={closeMobile} className="inline-flex size-10 items-center justify-center rounded-[var(--radius-sm)] text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-primary" aria-label="Cerrar navegación"><X size={20} /></button>
                        </div>
                        <div className="mt-8">
                            <p className="mb-2 px-3 text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">Workspace</p>
                            <NavigationLinks onNavigate={closeMobile} />
                        </div>
                        <div className="mt-auto"><AccountControls onLogout={handleLogout} /></div>
                    </aside>
                </div>
            )}
        </>
    );
}

function PublicHeader() {
    const { user } = useAppContext();
    const { theme, setTheme } = useTheme();

    return (
        <header className="sticky top-0 z-40 border-b border-border bg-background/90 backdrop-blur">
            <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4 sm:px-6">
                <Brand to="/" />
                <div className="flex items-center gap-2">
                    <button type="button" onClick={() => setTheme(theme === "dark" ? "light" : "dark")} className="inline-flex size-9 items-center justify-center rounded-[var(--radius-sm)] text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-primary" aria-label="Cambiar tema">
                        {theme === "dark" ? <Sun size={17} /> : <Moon size={17} />}
                    </button>
                    {user ? <Link to="/dashboard" className="rounded-[var(--radius-sm)] bg-primary px-3.5 py-2 text-sm font-medium text-white transition-colors hover:bg-primary-dark">Ir al panel</Link> : <><Link to="/login" className="px-2.5 py-2 text-sm font-medium text-muted-foreground hover:text-foreground">Ingresar</Link><Link to="/register" className="rounded-[var(--radius-sm)] bg-primary px-3.5 py-2 text-sm font-medium text-white transition-colors hover:bg-primary-dark">Comenzar gratis</Link></>}
                </div>
            </div>
        </header>
    );
}

export default function Navbar({ workspace }: NavbarProps) {
    return workspace ? <WorkspaceSidebar /> : <PublicHeader />;
}
