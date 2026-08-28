import { Link, useNavigate, useLocation } from "react-router-dom";
import { useTheme } from "../context/ThemeContext";
import { BarChart3, History, LogOut, Menu, X, Sun, Moon, ChartNoAxesColumnIcon, FileSearch, Sparkles, Flame, Users2 } from "lucide-react";
import { useState } from "react";
import { useAppContext } from "../context/AppContext";

export default function Navbar() {
    const { user, logout } = useAppContext();
    const { theme, setTheme } = useTheme();
    const navigate = useNavigate();
    const location = useLocation();
    const [mobileOpen, setMobileOpen] = useState(false);

    const handleLogout = () => {
        logout();
        navigate("/");
    };

    const isActive = (path: string) => location.pathname === path;

    const navLinks = [
        { path: "/dashboard", label: "Panel", icon: <BarChart3 size={18} /> },
        { path: "/opportunities", label: "Oportunidades", icon: <Flame size={18} /> },
        { path: "/seo", label: "SEO", icon: <FileSearch size={18} /> },
        { path: "/ai-visibility", label: "GEO / IA", icon: <Sparkles size={18} /> },
        { path: "/competitors", label: "Competidores", icon: <Users2 size={18} /> },
        { path: "/history", label: "Historial", icon: <History size={18} /> },
    ];

    return (
        <nav className="fixed top-0 w-full z-50 border-b border-border" style={{ background: 'var(--nav-bg)', backdropFilter: 'saturate(180%) blur(20px)', WebkitBackdropFilter: 'saturate(180%) blur(20px)' }}>
            <div className="max-w-[1100px] mx-auto px-4 sm:px-8">
                <div className="flex items-center justify-between h-[52px]">
                    {/* Logo */}
                    <Link to="/" className="flex items-center gap-2 group">
                        <ChartNoAxesColumnIcon size={20} />
                        <span className="text-[15px] tracking-tight text-foreground font-semibold font-display">Rankora</span>
                    </Link>

                    {/* Desktop nav */}
                    {user && (
                        <div className="hidden md:flex items-center gap-1">
                            {navLinks.map((link) => (
                                <Link
                                    key={link.path}
                                    to={link.path}
                                    className={`flex items-center gap-2 px-3.5 py-1.5 rounded-full text-[13px] transition-all ${
                                        isActive(link.path)
                                            ? "bg-primary/10 text-primary font-medium"
                                            : "text-foreground/80 hover:text-foreground"
                                    }`}
                                >
                                    {link.icon}
                                    {link.label}
                                </Link>
                            ))}
                        </div>
                    )}

                    {/* Right side */}
                    <div className="hidden md:flex items-center gap-3">
                        {/* Theme segmented control */}
                        <div className="relative flex items-center rounded-full p-[2px] h-[30px] w-[80px]" style={{ background: 'var(--surface-2)' }}>
                            <div
                                className="absolute top-[2px] h-[calc(100%-4px)] w-[calc(50%-2px)] rounded-full bg-background transition-transform duration-300"
                                style={{
                                    left: '2px',
                                    transform: theme === 'dark' ? 'translateX(100%)' : 'translateX(0)',
                                    boxShadow: '0 1px 3px rgba(0,0,0,0.15)',
                                }}
                            />
                            <button onClick={() => setTheme("light")} className="flex-1 relative z-10 flex items-center justify-center" aria-label="Modo claro">
                                <Sun size={13} className={theme === 'light' ? 'text-foreground' : 'text-muted-foreground'} />
                            </button>
                            <button onClick={() => setTheme("dark")} className="flex-1 relative z-10 flex items-center justify-center" aria-label="Modo oscuro">
                                <Moon size={13} className={theme === 'dark' ? 'text-foreground' : 'text-muted-foreground'} />
                            </button>
                        </div>

                        {user ? (
                            <>
                                <div className="flex items-center gap-2 px-2 py-1 rounded-full border border-border bg-card text-[13px]">
                                    <div className="w-6 h-6 rounded-full bg-primary flex items-center justify-center text-[10px] font-bold text-white">
                                        {user.name.charAt(0).toUpperCase()}
                                    </div>
                                    <span className="text-foreground font-medium">{user.name}</span>
                                    <span className="px-2 py-0.5 rounded-full text-[10px] font-medium uppercase bg-primary/10 border border-primary/15 text-primary">{user.plan}</span>
                                </div>
                                <button onClick={handleLogout} className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[13px] text-muted-foreground hover:text-foreground hover:bg-muted transition-all">
                                    <LogOut size={14} />
                                    Salir
                                </button>
                            </>
                        ) : (
                            <>
                                <Link to="/login" className="px-4 py-1.5 text-[13px] font-medium text-foreground/80 hover:text-foreground transition-colors">
                                    Iniciar Sesión
                                </Link>
                                <Link to="/register" className="px-5 py-[9px] rounded-full bg-primary text-white text-[13px] font-medium hover:bg-primary-dark transition-colors">
                                    Comenzar Gratis
                                </Link>
                            </>
                        )}
                    </div>

                    {/* Mobile toggle container */}
                    <div className="flex items-center gap-2 md:hidden">
                        <button onClick={() => setTheme(theme === "dark" ? "light" : "dark")} className="p-2 text-muted-foreground hover:text-foreground rounded-full transition-colors">
                            {theme === "dark" ? <Sun size={18} /> : <Moon size={18} />}
                        </button>
                        <button className="text-muted-foreground hover:text-foreground p-2" onClick={() => setMobileOpen(!mobileOpen)}>
                            {mobileOpen ? <X size={24} /> : <Menu size={24} />}
                        </button>
                    </div>
                </div>
            </div>

            {/* Mobile menu */}
            {mobileOpen && (
                <div className="md:hidden border-b border-border bg-background origin-top">
                    <div className="px-4 py-3 space-y-1">
                        {user ? (
                            <>
                                <div className="flex items-center gap-3 px-3 py-3 mb-2 rounded-[var(--radius-md)]" style={{ background: 'var(--surface-2)' }}>
                                    <div className="w-10 h-10 rounded-full bg-primary flex items-center justify-center text-sm font-bold text-white">
                                        {user.name.charAt(0).toUpperCase()}
                                    </div>
                                    <div>
                                        <div className="text-sm font-semibold text-foreground">{user.name}</div>
                                        <div className="text-xs text-muted-foreground">{user.email}</div>
                                    </div>
                                </div>
                                <div className="py-2 space-y-1">
                                    {navLinks.map((link) => (
                                        <Link
                                            key={link.path}
                                            to={link.path}
                                            onClick={() => setMobileOpen(false)}
                                            className={`flex items-center gap-3 px-3 py-3 rounded-[var(--radius-sm)] text-sm font-medium transition-all ${isActive(link.path) ? "bg-primary/10 text-primary" : "text-muted-foreground hover:text-foreground hover:bg-muted"}`}
                                        >
                                            {link.icon}
                                            {link.label}
                                        </Link>
                                    ))}
                                </div>
                                <button
                                    onClick={() => {
                                        handleLogout();
                                        setMobileOpen(false);
                                    }}
                                    className="flex items-center gap-3 px-3 py-3 rounded-[var(--radius-sm)] text-sm text-danger hover:bg-danger/10 w-full mt-2"
                                >
                                    <LogOut size={18} />
                                    Cerrar Sesión
                                </button>
                            </>
                        ) : (
                            <div className="py-2 space-y-2">
                                <Link to="/login" onClick={() => setMobileOpen(false)} className="block px-3 py-3 text-sm font-medium text-foreground text-center rounded-[var(--radius-sm)] hover:bg-muted">
                                    Iniciar Sesión
                                </Link>
                                <Link to="/register" onClick={() => setMobileOpen(false)} className="block px-3 py-3 text-sm font-semibold text-center rounded-full bg-primary text-white">
                                    Comenzar Gratis
                                </Link>
                            </div>
                        )}
                    </div>
                </div>
            )}
        </nav>
    );
}
