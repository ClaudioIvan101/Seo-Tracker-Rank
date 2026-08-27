import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { Mail, Lock, Loader2, ChartNoAxesColumnIcon, User2Icon } from "lucide-react";
import { useAppContext } from "../context/AppContext";
import toast from "react-hot-toast";


export default function Login({ state }: { state: string }) {
    const [isLoginState, setIsLoginState] = useState(state === "login");
    const [name, setName] = useState("");
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [loading, setLoading] = useState(false);
    const { login, register } = useAppContext();
    const [searchParams] = useSearchParams();
    const navigate = useNavigate();

    const handleSubmit = async (e: React.SubmitEvent) => {
        e.preventDefault();
        setLoading(true);
        let result;
        if (isLoginState) {
            result = await login(email, password);
        } else {
            result = await register(name, email, password);
        }
        if (result.success) {
            const redirect = searchParams.get("redirect") || "/dashboard";
            navigate(redirect, { replace: true });
        } else {
            toast.error(result.message || "Error al iniciar sesión");
        }

        setLoading(false);
        try {

        } catch (error) {

        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen flex items-center justify-center px-4">
            <div className="w-full max-w-md">
                {/* Logo */}
                <div className="text-center mb-8">
                    <Link to="/" className="flex items-center justify-center gap-2 group mb-10">
                        <ChartNoAxesColumnIcon size={20} />
                        <span className="text-xl tracking-tight text-foreground font-semibold font-display">Rankora</span>
                    </Link>
                </div>

                {/* Form Card */}
                <div className="bg-card border border-border p-8" style={{ borderRadius: 'var(--radius-lg)', boxShadow: 'var(--shadow)' }}>
                    <form onSubmit={handleSubmit} className="space-y-5">
                        <div className="text-center py-5">
                            <h1 className="text-2xl text-foreground font-display font-semibold">{isLoginState ? "Bienvenido de nuevo" : "Crear una cuenta"}</h1>
                            <p className="text-muted-foreground text-[15px] mt-1">{isLoginState ? "Inicia sesión en tu cuenta de" : "Regístrate en"} Rankora</p>
                        </div>

                        {!isLoginState && (
                            <label>
                                <div className="block text-[15px] text-foreground mb-1.5">Nombre</div>
                                <div className="relative">
                                    <User2Icon size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
                                    <input
                                        type="text"
                                        required
                                        value={name}
                                        onChange={(e) => setName(e.target.value)}
                                        placeholder="Ingresa tu nombre"
                                        className="w-full pl-11 pr-4 py-3 bg-muted/60 border border-border text-foreground placeholder-muted-foreground outline-none focus:border-primary/50 transition-colors text-[15px]"
                                        style={{ borderRadius: 'var(--radius-md)' }}
                                    />
                                </div>
                            </label>
                        )}
                        <label>
                            <div className="block text-[15px] text-foreground mb-1.5 mt-4">Correo electrónico</div>
                            <div className="relative">
                                <Mail size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
                                <input
                                    type="email"
                                    required
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                    placeholder="tu@ejemplo.com"
                                    className="w-full pl-11 pr-4 py-3 bg-muted/60 border border-border text-foreground placeholder-muted-foreground outline-none focus:border-primary/50 transition-colors text-[15px]"
                                    style={{ borderRadius: 'var(--radius-md)' }}
                                />
                            </div>
                        </label>

                        <label>
                            <div className="block text-[15px] text-foreground mb-1.5 mt-4">Contraseña</div>
                            <div className="relative">
                                <Lock size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
                                <input
                                    type="password"
                                    required
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    placeholder="Ingresa tu contraseña"
                                    className="w-full pl-11 pr-4 py-3 bg-muted/60 border border-border text-foreground placeholder-muted-foreground outline-none focus:border-primary/50 transition-colors text-[15px]"
                                    style={{ borderRadius: 'var(--radius-md)' }}
                                />
                            </div>
                        </label>

                        <button
                            type="submit"
                            disabled={loading}
                            className="w-full py-3 mt-5 rounded-full bg-primary text-[15px] font-medium text-white flex items-center justify-center gap-2 hover:bg-primary-dark transition-colors disabled:opacity-50"
                            id="login-submit-btn"
                        >
                            {loading ? <Loader2 size={18} className="animate-spin" /> : isLoginState ? "Iniciar Sesión" : "Crear Cuenta"}
                        </button>
                    </form>
                </div>

                <p className="text-center text-[15px] text-muted-foreground mt-6">
                    {isLoginState ? "¿No tienes una cuenta?" : "¿Ya tienes una cuenta?"}
                    <button onClick={() => setIsLoginState((prev) => !prev)} className="text-primary hover:underline font-medium pl-1">
                        {isLoginState ? "Regístrate" : "Inicia sesión"}
                    </button>
                </p>
            </div>
        </div>
    );
}
