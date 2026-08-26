import type { AxiosInstance } from "axios";
import axios from "axios";
import { createContext, useState, useEffect, useContext } from "react";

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
}

const AppContext = createContext<AppContextType | undefined>(undefined);

const BACKEND_URL =
    import.meta.env.VITE_BACKEND_URL && !import.meta.env.VITE_BACKEND_URL.includes("-jdtdbpk84-")
        ? import.meta.env.VITE_BACKEND_URL
        : import.meta.env.PROD
        ? "https://seo-track-server.vercel.app"
        : "http://localhost:5000";

export function AppProvider({ children }: { children: React.ReactNode }) {
    const [user, setUser] = useState<User | null>(null);
    const [token, setToken] = useState<string | null>(localStorage.getItem("token"));
    const [loading, setLoading] = useState<boolean>(true);
    const [error, setError] = useState<string | null>(null);

    // Axios instance 
    const api = axios.create({
        baseURL: BACKEND_URL,
        headers: {
            "Content-Type": "application/json",
            "Authorization": token ? `Bearer ${token}` : ""
        }
    });

    // update axios headers when token changes
    api.interceptors.request.use((config) => {
        const currentToken = localStorage.getItem("token") || token;
        if (currentToken) {
            config.headers["Authorization"] = `Bearer ${currentToken}`;
        }
        return config;
    });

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
        } catch (err: any) {
            const message = err.response?.data?.message || "Error al conectar con el servidor";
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
        } catch (err: any) {
            const message = err.response?.data?.message || "Error al conectar con el servidor";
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
        } catch (err) {
            console.error("Error loading user:", err);
            logout();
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
    }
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
        checkSession
    };

    return (
        <AppContext.Provider value={value}>
            {children}
        </AppContext.Provider>
    );
}

export const useAppContext = () => {
    const context = useContext(AppContext);
    if (!context) throw new Error("useAppContext must be used within AppProvider");
    return context;
};