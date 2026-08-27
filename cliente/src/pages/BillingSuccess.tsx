import { Link } from "react-router-dom";
import { CheckCircle2 } from "lucide-react";

export default function BillingSuccess() {
    return (
        <main className="min-h-screen flex items-center justify-center px-4 bg-background">
            <section className="w-full max-w-md text-center bg-card border border-border p-8" style={{ borderRadius: "var(--radius-lg)", boxShadow: "var(--shadow)" }}>
                <CheckCircle2 size={40} className="mx-auto text-success mb-4" />
                <h1 className="text-2xl font-semibold font-display text-foreground">Suscripción iniciada</h1>
                <p className="mt-3 text-[15px] text-muted-foreground">
                    Mercado Pago confirmará el estado del pago. Tu acceso Pro se activará automáticamente cuando recibamos la confirmación.
                </p>
                <Link to="/dashboard" className="inline-flex mt-6 px-5 py-3 rounded-full bg-primary text-white text-[15px] font-medium hover:bg-primary-dark transition-colors">
                    Ir al panel
                </Link>
            </section>
        </main>
    );
}
