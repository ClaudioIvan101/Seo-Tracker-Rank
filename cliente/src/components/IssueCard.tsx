import { useState } from "react";
import { ChevronDown, ChevronUp, AlertTriangle, AlertCircle, Info } from "lucide-react";

interface Issue {
    code?: string;
    severity: string;
    category: string;
    message: string;
    evidence?: string;
    recommendation: string;
}

export default function IssueCard({ issue }: { issue: Issue }) {
    const [expanded, setExpanded] = useState(false);

    const severityConfig: Record<string, { icon: React.ReactNode; class: string; label: string }> = {
        critical: {
            icon: <AlertCircle size={16} />,
            class: "severity-critical",
            label: "Crítico",
        },
        warning: {
            icon: <AlertTriangle size={16} />,
            class: "severity-warning",
            label: "Advertencia",
        },
        info: {
            icon: <Info size={16} />,
            class: "severity-info",
            label: "Informativo",
        },
    };

    const config = severityConfig[issue.severity] || severityConfig.info;

    return (
        <div className="bg-card border border-border overflow-hidden transition-all hover:border-primary/20 cursor-pointer" style={{ borderRadius: 'var(--radius-md)' }} onClick={() => setExpanded(!expanded)}>
            <div className="flex items-start gap-3 p-4">
                <span className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[12px] font-semibold shrink-0 ${config.class}`}>
                    {config.icon}
                    {config.label}
                </span>
                <div className="flex-1 min-w-0">
                    <p className="text-[15px] font-medium text-foreground">{issue.message}</p>
                    <p className="text-[13px] text-muted-foreground mt-0.5">{issue.category}</p>
                </div>
                <div className="text-muted-foreground shrink-0 mt-0.5">{expanded ? <ChevronUp size={18} /> : <ChevronDown size={18} />}</div>
            </div>
            {expanded && (
                <div className="px-4 pb-4 border-t border-border pt-3">
                    <div className="flex items-start gap-2">
                        <span className="text-primary text-[15px] mt-0.5">💡</span>
                        <p className="text-[15px] text-muted-foreground leading-relaxed">{issue.recommendation}</p>
                    </div>
                    {issue.evidence && (
                        <p className="mt-3 text-[12px] text-muted-foreground break-all">Detectado: {issue.evidence}</p>
                    )}
                </div>
            )}
        </div>
    );
}
