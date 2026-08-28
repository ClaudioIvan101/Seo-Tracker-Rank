import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { SearchIcon, ArrowRightIcon, BarChart3Icon, GlobeIcon, TrendingUpIcon } from "lucide-react";
import AnalysesCard from "../components/AnalysesCard";
import { getApiErrorMessage, useAppContext } from "../context/AppContext";

interface AnalysisSummary {
    _id: string;
    url: string;
    overallScore: number | null;
    scoringStatus?: "pending" | "completed" | null;
    status: string;
    createdAt: string;
    categories: {
        seo: number;
        performance: number;
        accessibility: number;
        bestPractices: number;
    };
}

export default function Dashboard() {
    const { user, api } = useAppContext();
    const navigate = useNavigate();
    const [url, setUrl] = useState("");
    const [analyses, setAnalyses] = useState<AnalysisSummary[]>([]);
    const [loading, setLoading] = useState(true);
    const [projectName, setProjectName] = useState("");
    const [loadError, setLoadError] = useState("");

    const fetchRecent = async (projectId: string) => {
        try {
            const res = await api.get(`/api/analysis?limit=6&projectId=${encodeURIComponent(projectId)}`);
            if (res.data.success) {
                setAnalyses(res.data.analyses);
            }
        } catch (error) {
            setLoadError(getApiErrorMessage(error, "No pudimos cargar los análisis recientes."));
        } finally {
            setLoading(false);
        }
    };

    const handleAnalyze = (e: React.SubmitEvent) => {
        e.preventDefault();
        if (url.trim()) {
            navigate(`/analyze?url=${encodeURIComponent(url)}`);
        }
    };

    const completedAnalyses = analyses.filter((a) => a.status === "completed" && a.scoringStatus !== "pending" && typeof a.overallScore === "number");
    const avgScore = completedAnalyses.length ? Math.round(completedAnalyses.reduce((sum, a) => sum + (a.overallScore || 0), 0) / completedAnalyses.length) : null;
    // const totalIssues = completedAnalyses.length;

    const getScoreClass = (s: number) => {
        if (s >= 80) return "score-good";
        if (s >= 50) return "score-medium";
        return "score-poor";
    };

    useEffect(() => {
        const loadProject = async () => {
            try {
                const { data } = await api.get("/api/projects");
                if (!data.success || !data.projects?.length) {
                    navigate("/onboarding", { replace: true });
                    return;
                }

                const storedId = localStorage.getItem("activeProjectId");
                const project = data.projects.find((item: { _id: string }) => item._id === storedId) || data.projects[0];
                localStorage.setItem("activeProjectId", project._id);
                setProjectName(project.domain);
                await fetchRecent(project._id);
            } catch (error) {
                setLoadError(getApiErrorMessage(error, "No pudimos cargar tu proyecto."));
                setLoading(false);
            }
        };

        void loadProject();
    }, []);

    return (
        <div className="min-h-screen pt-16 md:pt-24 bg-background">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
                {/* Header */}
                <div className="mb-8">
                    <h1 className="font-display text-2xl sm:text-3xl font-semibold text-foreground mb-1" style={{ letterSpacing: '-0.015em' }}>
                        Bienvenido de nuevo, <span className="gradient-text">{user?.name}</span>
                    </h1>
                    <p className="text-muted-foreground text-[15px]">{projectName ? `Proyecto: ${projectName}` : "Analiza sitios web y optimiza tu posicionamiento SEO."}</p>
                </div>

                {/* Quick Analyze */}
                <form onSubmit={handleAnalyze} className="mb-10" style={{ animationDelay: "100ms" }}>
                    <div className="border border-border rounded-full p-2 flex items-center gap-2 max-w-2xl" style={{ boxShadow: 'var(--shadow-sm)' }}>
                        <div className="flex items-center gap-3 flex-1 px-3">
                            <SearchIcon size={20} className="text-muted-foreground shrink-0" />
                            <input type="text" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="Ingresá una URL de tu proyecto..." className="w-full bg-transparent text-foreground placeholder-muted-foreground outline-none text-[15px] py-3" id="dashboard-url-input" />
                        </div>
                        <button type="submit" className="bg-primary px-5 py-3 rounded-full text-white text-[15px] font-medium hover:bg-primary-dark transition-colors shrink-0 flex items-center gap-2" id="dashboard-analyze-btn">
                            Analizar
                            <ArrowRightIcon size={16} />
                        </button>
                    </div>
                </form>

                {/* Stats */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-10">
                    <div className="glass p-5 flex items-center gap-4">
                        <div className="w-12 h-12 flex items-center justify-center text-primary" style={{ borderRadius: 'var(--radius-sm)', background: 'rgba(0, 113, 227, 0.1)' }}>
                            <GlobeIcon size={22} />
                        </div>
                        <div>
                            <p className="text-2xl font-bold text-foreground font-display">{analyses.length}</p>
                            <p className="text-[13px] text-muted-foreground">Análisis Totales</p>
                        </div>
                    </div>
                    <div className="glass p-5 flex items-center gap-4">
                        <div className="w-12 h-12 flex items-center justify-center text-success" style={{ borderRadius: 'var(--radius-sm)', background: 'rgba(52, 199, 89, 0.1)' }}>
                            <TrendingUpIcon size={22} />
                        </div>
                        <div>
                            <p className={`text-2xl font-bold font-display ${avgScore === null ? "text-muted-foreground" : getScoreClass(avgScore)}`}>{avgScore ?? "—"}</p>
                            <p className="text-[13px] text-muted-foreground">Puntuación Promedio</p>
                        </div>
                    </div>
                    <div className="glass p-5 flex items-center gap-4">
                        <div className="w-12 h-12 flex items-center justify-center" style={{ borderRadius: 'var(--radius-sm)', background: 'rgba(0, 199, 190, 0.1)', color: '#00C7BE' }}>
                            <BarChart3Icon size={22} />
                        </div>
                        <div>
                            <p className="text-2xl font-bold text-foreground font-display capitalize">{user?.plan || "free"}</p>
                            <p className="text-[13px] text-muted-foreground">Plan actual</p>
                        </div>
                    </div>
                </div>

                {/* Recent Analyses */}
                <div style={{ animationDelay: "300ms" }}>
                    <div className="flex items-center justify-between mb-5">
                        <h2 className="text-lg font-semibold text-foreground">Análisis Recientes</h2>
                        {analyses.length > 0 && (
                            <Link to="/history" className="text-[13px] text-primary hover:underline flex items-center gap-1">
                                Ver Todos <ArrowRightIcon size={14} />
                            </Link>
                        )}
                    </div>

                    {loadError ? (
                        <div className="glass p-8 text-center">
                            <p className="text-[15px] text-danger">{loadError}</p>
                        </div>
                    ) : loading ? (
                        <div className="flex items-center justify-center py-30">
                            <div className="size-7 border-2 border-primary border-t-transparent rounded-full animate-spin" />
                        </div>
                    ) : analyses.length === 0 ? (
                        <div className="glass p-12 text-center">
                            <SearchIcon size={48} className="mx-auto text-muted-foreground mb-4 opacity-50" />
                            <h3 className="text-lg font-semibold text-foreground mb-2">Aún no hay análisis</h3>
                            <p className="text-[15px] text-muted-foreground mb-6">Ingresa una URL arriba para realizar tu primera auditoría SEO.</p>
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                            {analyses.map((a) => (
                                <AnalysesCard key={a._id} analysis={a} />
                            ))}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
