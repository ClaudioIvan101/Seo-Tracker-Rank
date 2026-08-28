import { CheckCircleIcon, FileSearchIcon, GlobeIcon, Loader2 } from "lucide-react";
import type { AuditJob } from "../hooks/useJobPolling";

const stages = [
    { key: "queued", icon: <GlobeIcon size={22} />, label: "En cola", desc: "La auditoría espera su turno de ejecución." },
    { key: "fetching", icon: <GlobeIcon size={22} />, label: "Auditando la página", desc: "Extrayendo señales técnicas del sitio." },
    { key: "evaluating", icon: <FileSearchIcon size={22} />, label: "Evaluando reglas SEO", desc: "Calculando puntajes e incidencias." },
    { key: "completed", icon: <CheckCircleIcon size={22} />, label: "Reporte listo", desc: "Tu auditoría está disponible." },
];

const stageIndex = (stage: string) => {
    const index = stages.findIndex((item) => item.key === stage);
    if (index >= 0) return index;
    return stage === "starting" ? 0 : 1;
};

export default function JobProgress({ job }: { job: AuditJob | null }) {
    const current = stageIndex(job?.stage || "queued");

    return (
        <div className="max-w-md mx-auto space-y-4">
            {stages.map((step, index) => {
                const complete = index < current || job?.status === "completed";
                const active = index === current && job?.status !== "completed";
                const pending = index > current;

                return (
                    <div key={step.key} className={`flex items-center gap-4 p-4 transition-all border ${active ? "border-primary/30 bg-primary/5" : complete ? "border-border bg-card opacity-60" : "border-border bg-card opacity-30"}`} style={{ borderRadius: "var(--radius-md)" }}>
                        <div className={`w-10 h-10 flex items-center justify-center shrink-0 ${complete ? "bg-success/15 text-success" : active ? "bg-primary text-white" : "bg-muted text-muted-foreground"}`} style={{ borderRadius: "var(--radius-sm)" }}>
                            {complete ? <CheckCircleIcon size={20} /> : step.icon}
                        </div>
                        <div className="flex-1">
                            <p className={`text-[15px] font-medium ${pending ? "text-muted-foreground" : "text-foreground"}`}>{step.label}</p>
                            <p className="text-[13px] text-muted-foreground">{active && job?.progress.message ? job.progress.message : step.desc}</p>
                        </div>
                        {active && <Loader2 size={20} className="text-primary animate-spin shrink-0" />}
                    </div>
                );
            })}
        </div>
    );
}
