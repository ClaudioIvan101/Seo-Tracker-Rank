import type { AxiosError, AxiosInstance } from "axios";
import axios from "axios";
import { createContext, useState, useEffect, useContext } from "react";
import UpgradeModal from "../components/UpgradeModal";

interface User {
    _id?: string;
    id?: string;
    name: string;
    email: string;
    plan: string;
    analysisCount?: number;
    lastAnalysisDate?: string;
}

interface AppContextType {
    user: User | null;
    token: string | null;
    loading: boolean;
    error: string | null;
    api: AxiosInstance;
    login: (email: string, password: string) => Promise<{ success: boolean; message?: string }>;
    logout: () => void;
    register: (name: string, email: string, password: string) => Promise<{
        success: boolean;
        message?: string;
    }>;
    checkSession: () => Promise<void>;
    openUpgradeModal: (reason?: string) => void;
    closeUpgradeModal: () => void;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

const BACKEND_URL = import.meta.env.VITE_BACKEND_URL || (import.meta.env.DEV ? "http://localhost:5000" : "");

export const getApiErrorMessage = (error: unknown, fallback = "No pudimos completar la solicitud. Intentá nuevamente.") => {
    const axiosError = error as AxiosError<{ message?: string; error?: { code?: string; message?: string } }>;
    const code = axiosError.response?.data?.error?.code;

    if (code === "DATABASE_UNAVAILABLE") return "La base de datos no está disponible. Intentá nuevamente en unos minutos.";
    if (code === "FEATURE_UNAVAILABLE") return "Esta función está temporalmente deshabilitada mientras actualizamos su fuente de datos.";
    if (code === "AUTH_REQUIRED" || code === "AUTH_INVALID") return "Tu sesión venció. Iniciá sesión nuevamente.";
    if (code === "PLAN_LIMIT_REACHED" || code === "KEYWORD_LIMIT_REACHED") {
        return axiosError.response?.data?.error?.message || axiosError.response?.data?.message || "Has alcanzado el límite de tu plan actual.";
    }
    if (axiosError.response?.data?.message) return axiosError.response.data.message;
    if (!axiosError.response) {
        return BACKEND_URL
            ? "No pudimos conectar con el servidor. Verificá tu conexión e intentá nuevamente."
            : "Falta configurar VITE_BACKEND_URL para esta versión de la aplicación.";
    }
    return fallback;
};

export function AppProvider({ children }: { children: React.ReactNode }) {
    const [user, setUser] = useState<User | null>(null);
    const [token, setToken] = useState<string | null>(localStorage.getItem("token"));
    const [loading, setLoading] = useState<boolean>(true);
    const [error, setError] = useState<string | null>(null);
    const [upgradeModalOpen, setUpgradeModalOpen] = useState(false);
    const [upgradeReason, setUpgradeReason] = useState<string | undefined>(undefined);

    const openUpgradeModal = (reason?: string) => {
        setUpgradeReason(reason);
        setUpgradeModalOpen(true);
    };

    const closeUpgradeModal = () => {
        setUpgradeModalOpen(false);
        setUpgradeReason(undefined);
    };

    // Axios instance 
    const api = axios.create({
        baseURL: BACKEND_URL,
        headers: {
            "Content-Type": "application/json",
            "Authorization": token ? `Bearer ${token}` : ""
        }
    });

    // update axios headers and catch 403 plan limits
    api.interceptors.request.use((config) => {
        if (!BACKEND_URL) {
            return Promise.reject(new Error("VITE_BACKEND_URL no está configurada"));
        }
        const currentToken = localStorage.getItem("token") || token;
        if (currentToken) {
            config.headers["Authorization"] = `Bearer ${currentToken}`;
        }
        return config;
    });

    api.interceptors.response.use(
        (response) => response,
        (err) => {
            const code = err?.response?.data?.code || err?.response?.data?.error?.code;
            if (code === "PLAN_LIMIT_REACHED" || code === "KEYWORD_LIMIT_REACHED") {
                const msg = err?.response?.data?.message || err?.response?.data?.error?.message;
                openUpgradeModal(msg);
            }
            return Promise.reject(err);
        }
    );

    const login = async (email: string, password: string): Promise<{ success: boolean; message?: string }> => {
        try {
            setError(null);
            const res = await api.post("/api/auth/login", { email, password });
            if (res.data.success) {
                setToken(res.data.token);
                setUser(res.data.user);
                localStorage.setItem("token", res.data.token);
                return { success: true };
            }
            return { success: false, message: res.data.message || "Error al iniciar sesión" };
        } catch (err) {
            const message = getApiErrorMessage(err, "No pudimos iniciar sesión.");
            setError(message);
            return { success: false, message };
        }
    };

    const logout = () => {
        localStorage.removeItem("token");
        setToken(null);
        setUser(null);
        setError(null);
    };

    const register = async (name: string, email: string, password: string): Promise<{ success: boolean; message?: string }> => {
        try {
            setError(null);
            const res = await api.post("/api/auth/register", { name, email, password });
            if (res.data.success) {
                setToken(res.data.token);
                setUser(res.data.user);
                localStorage.setItem("token", res.data.token);
                return { success: true };
            }
            return { success: false, message: res.data.message || "Error al registrarse" };
        } catch (err) {
            const message = getApiErrorMessage(err, "No pudimos crear tu cuenta.");
            setError(message);
            return { success: false, message };
        }
    };

    const checkSession = async () => {
        const currentToken = localStorage.getItem("token") || token;
        if (!currentToken) {
            setLoading(false);
            return;
        }
        try {
            const res = await api.get("/api/auth/user");
            if (res.data.success && res.data.user) {
                setUser(res.data.user);
            }
        } catch (err: any) {
            const status = err?.response?.status;
            if (status === 401) {
                logout();
            } else {
                setError(getApiErrorMessage(err, "No pudimos recuperar tu sesión."));
            }
        } finally {
            setLoading(false);
        }
    };

    const loadUser = () => {
        const currentToken = localStorage.getItem("token") || token;
        if (!currentToken) {
            setLoading(false);
            return;
        }
        checkSession();
    };

    useEffect(() => {
        loadUser();
    }, []);

    const value: AppContextType = {
        user,
        token,
        loading,
        error,
        api,
        login,
        logout,
        register,
        checkSession,
        openUpgradeModal,
        closeUpgradeModal,
    };

    return (
        <AppContext.Provider value={value}>
            {children}
            <UpgradeModal
                isOpen={upgradeModalOpen}
                onClose={closeUpgradeModal}
                reason={upgradeReason}
            />
        </AppContext.Provider>
    );
}

export const useAppContext = () => {
    const context = useContext(AppContext);
    if (!context) throw new Error("useAppContext must be used within AppProvider");
    return context;
};
