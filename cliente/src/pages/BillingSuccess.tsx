import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { CheckCircle2, Loader2 } from "lucide-react";
import { useAppContext } from "../context/AppContext";

export default function BillingSuccess() {
    const { user, checkSession, api } = useAppContext();
    const [checking, setChecking] = useState(true);
    const isProRef = useRef(false);

    useEffect(() => {
        isProRef.current = user?.plan === "pro";
        if (isProRef.current) setChecking(false);
    }, [user?.plan]);

    useEffect(() => {
        let attempts = 0;
        let cancelled = false;
        let timer: number | undefined;

        const refreshPlan = async () => {
            try {
                await api.post("/api/billing/subscriptions/refresh");
            } catch {
                // The subscription may still be pending; keep checking until the webhook or API confirms it.
            }
            await checkSession();
            attempts += 1;

            if (cancelled || isProRef.current || attempts >= 10) {
                setChecking(false);
                return;
            }

            timer = window.setTimeout(refreshPlan, 2000);
        };

        void refreshPlan();
        return () => {
            cancelled = true;
            if (timer) window.clearTimeout(timer);
        };
        // This is intentionally run only on the redirect from Mercado Pago.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const isPro = user?.plan === "pro";

    return (
        <main className="min-h-screen flex items-center justify-center px-4 bg-background">
            <section className="w-full max-w-md text-center bg-card border border-border p-8" style={{ borderRadius: "var(--radius-lg)", boxShadow: "var(--shadow)" }}>
                <CheckCircle2 size={40} className="mx-auto text-success mb-4" />
                <h1 className="text-2xl font-semibold font-display text-foreground">
                    {isPro ? "Plan Pro activado" : "Suscripción iniciada"}
                </h1>
                <p className="mt-3 text-[15px] text-muted-foreground">
                    {isPro
                        ? "Tu cuenta ya tiene acceso Pro."
                        : "Mercado Pago está confirmando el pago. Actualizamos tu acceso Pro automáticamente."}
                </p>
                {!isPro && checking && (
                    <div className="mt-4 flex items-center justify-center gap-2 text-sm text-muted-foreground">
                        <Loader2 size={16} className="animate-spin" />
                        Verificando la suscripción…
                    </div>
                )}
                <Link to="/dashboard" className="inline-flex mt-6 px-5 py-3 rounded-full bg-primary text-white text-[15px] font-medium hover:bg-primary-dark transition-colors">
                    Ir al panel
                </Link>
            </section>
        </main>
    );
}
