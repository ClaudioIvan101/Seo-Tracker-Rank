/* eslint-disable @typescript-eslint/no-explicit-any */
import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { Target, Plus, RefreshCw, Trash2, TrendingUp, TrendingDown, Minus, ExternalLink, Clock, Loader2, X, Search, Globe, AlertCircle, Eye, EyeOff, Filter, ArrowUpDown } from "lucide-react";
import { useAppContext } from "../context/AppContext";

interface KeywordItem {
    _id: string;
    keyword: string;
    url: string;
    domain: string;
    currentPosition: number | null;
    currentPage: number | null;
    bestPosition: number | null;
    positionChange: number;
    active: boolean;
    lastChecked: string | null;
    status: string;
    competitors: { position: number; url: string; domain: string; title: string; snippet: string }[];
}

export default function RankTracker() {
    const { api } = useAppContext();
    const [keywords, setKeywords] = useState<KeywordItem[]>([]);
    const [loading, setLoading] = useState(true);
    const [showAddModal, setShowAddModal] = useState(false);
    const [newKeyword, setNewKeyword] = useState("");
    const [newUrl, setNewUrl] = useState("");
    const [adding, setAdding] = useState(false);
    const [addError, setAddError] = useState("");
    const [refreshing, setRefreshing] = useState<string | null>(null);
    const [deleting, setDeleting] = useState<string | null>(null);
    const [searchQuery, setSearchQuery] = useState("");
    const [statusFilter, setStatusFilter] = useState("all");
    const [sortBy, setSortBy] = useState("newest");
    const [error, setError] = useState("");

    const fetchKeywords = async () => {
        try {
            setError("");
            const res = await api.get("/api/rank/list");
            if (res.data.success) {
                setKeywords(res.data.keywords);
            } else {
                setError(res.data.message || "No pudimos cargar las palabras clave rastreadas.");
            }
        } catch (error: any) {
            console.error("Error fetching keywords", error);
            setError(error.response?.data?.message || "No pudimos cargar las palabras clave rastreadas.");
        } finally {
            setLoading(false);
        }
    };

    const handleAdd = async (e: React.SubmitEvent) => {
        e.preventDefault();
        if (!newKeyword.trim() || !newUrl.trim()) {
            setAddError("Por favor ingresa tanto la palabra clave como la URL");
            return;
        }
        setAdding(true);
        setAddError("");
        setError("");
        try {
            const res = await api.post("/api/rank/add", {
                keyword: newKeyword.trim(),
                url: newUrl.trim()
            });
            if (res.data.success) {
                const addedItem = res.data.tracking || res.data.keyword;
                setKeywords((prev) => [addedItem, ...prev]);
                setShowAddModal(false);
                setNewKeyword("");
                setNewUrl("");
                // poll for completion
                const id = addedItem?._id;
                if (id) {
                    const pollInterval = setInterval(async () => {
                        try {
                            const pollRes = await api.get(`/api/rank/${id}`);
                            const updated = pollRes.data.tracking || pollRes.data.keyword;
                            if (updated && updated.status !== "checking") {
                                clearInterval(pollInterval);
                                setKeywords((prev) => prev.map((k) => k._id === id ? updated : k));
                            }
                        } catch (error) {
                            console.error("Error polling keyword", error);
                            clearInterval(pollInterval);
                        }
                    }, 4000);
                }
            }
        } catch (error: any) {
            setAddError(error.response?.data?.message || "Error al agregar la palabra clave");
            console.error("Error adding keyword", error);
        } finally {
            setAdding(false);
        }
    };


    const handleRefresh = async (id: string) => {
        if (!id) return;
        setRefreshing(id);
        try {
            const res = await api.post(`/api/rank/${id}/refresh`);
            if (res.data.success) {
                // Update status to checking
                setKeywords((prev) => prev.map((k) => k._id === id ? { ...k, status: "checking" } : k));
                // poll for completion
                const pollInterval = setInterval(async () => {
                    try {
                        const pollRes = await api.get(`/api/rank/${id}`);
                        const updated = pollRes.data.tracking || pollRes.data.keyword;
                        if (updated && updated.status !== "checking") {
                            clearInterval(pollInterval);
                            setKeywords((prev) => prev.map((k) => k._id === id ? updated : k));
                        }
                    } catch (error) {
                        console.error("Error polling refreshed keyword", error);
                        clearInterval(pollInterval);
                    }
                }, 4000);
            }
        } catch (error: any) {
            console.error("Error refreshing keyword", error);
            setError(error.response?.data?.message || "No pudimos actualizar la posición de esta palabra clave.");
        } finally {
            setRefreshing(null);
        }
    };

    const handleDelete = async (id: string) => {
        if (!confirm("¿Deseas eliminar el seguimiento de esta palabra clave?")) return;
        setDeleting(id);
        try {
            const res = await api.delete(`/api/rank/${id}`);
            if (res.data.success) {
                setKeywords((prev) => prev.filter((k) => k._id !== id));
            }
        } catch (error: any) {
            console.error("Error deleting keyword", error);
            setError(error.response?.data?.message || "No pudimos eliminar esta palabra clave.");
        } finally {
            setDeleting(null);
        }
    };

    const handleToggle = async (id: string) => {
        try {
            const res = await api.post(`/api/rank/${id}/toggle`);
            if (res.data.success) {
                const updated = res.data.tracking || res.data.keyword;
                setKeywords((prev) => prev.map((k) => k._id === id ? (updated || { ...k, active: !k.active }) : k));
            }
        } catch (error: any) {
            console.error("Error toggling keyword", error);
            setError(error.response?.data?.message || "No pudimos cambiar el estado del seguimiento.");
        }
    };

    const getPositionBadge = (pos: number | null) => {
        if (pos === null) return { text: "Sin ranking", class: "text-muted-foreground bg-muted/50" };
        if (pos <= 3) return { text: `#${pos}`, class: "text-success bg-success/15 border border-success/30" };
        if (pos <= 10) return { text: `#${pos}`, class: "text-primary bg-primary/15 border border-primary/30" };
        if (pos <= 20) return { text: `#${pos}`, class: "text-warning bg-warning/15 border border-warning/30" };
        return { text: `#${pos}`, class: "text-danger bg-danger/15 border border-danger/30" };
    };

    const getChangeIndicator = (change: number) => {
        if (change > 0) return { icon: <TrendingUp size={14} />, text: `+${change}`, class: "text-success" };
        if (change < 0) return { icon: <TrendingDown size={14} />, text: `${change}`, class: "text-danger" };
        return { icon: <Minus size={14} />, text: "0", class: "text-muted-foreground" };
    };

    let processedData = [...keywords];

    if (searchQuery) {
        processedData = processedData.filter((k) => k.keyword.toLowerCase().includes(searchQuery.toLowerCase()) || k.domain.toLowerCase().includes(searchQuery.toLowerCase()));
    }

    if (statusFilter !== "all") {
        if (statusFilter === "active") {
            processedData = processedData.filter((k) => k.active === true);
        } else if (statusFilter === "paused") {
            processedData = processedData.filter((k) => k.active === false);
        }
    }

    processedData.sort((a: any, b: any) => {
        if (sortBy === "newest") {
            return new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime();
        } else if (sortBy === "rank_asc") {
            return (a.currentPosition || 999) - (b.currentPosition || 999);
        } else if (sortBy === "rank_desc") {
            return (b.currentPosition || 0) - (a.currentPosition || 0);
        } else if (sortBy === "change") {
            return (b.positionChange || 0) - (a.positionChange || 0);
        }
        return 0;
    });

    useEffect(() => {
        (async () => await fetchKeywords())();
    }, []);

    return (
        <div className="min-h-screen pt-16 md:pt-24 bg-background">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
                {/* Header */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
                    <div>
                        <h1 className="font-display text-2xl sm:text-3xl font-semibold text-foreground" style={{ letterSpacing: '-0.015em' }}>
                            Rastreador de <span className="gradient-text">Posiciones SEO</span>
                        </h1>
                        <p className="text-muted-foreground text-[15px] mt-1">Monitorea las posiciones de tus palabras clave en Google — actualizado diariamente.</p>
                    </div>
                    <button onClick={() => setShowAddModal(true)} className="bg-primary px-5 py-2.5 text-[15px] font-medium text-white hover:bg-primary-dark transition-colors flex items-center gap-2 self-start" id="add-keyword-btn" style={{ borderRadius: 'var(--radius-sm)' }}>
                        <Plus size={18} />
                        Rastrear Palabra Clave
                    </button>
                </div>

                {error && (
                    <div className="mb-6 px-4 py-3 severity-critical text-[15px] flex items-center gap-2" style={{ borderRadius: 'var(--radius-md)' }}>
                        <AlertCircle size={18} className="shrink-0" />
                        {error}
                    </div>
                )}

                {/* Filters Row */}
                <div className="mb-6 flex flex-col md:flex-row gap-3" style={{ animationDelay: "100ms" }}>
                    <div className="glass px-4 py-2.5 flex items-center gap-2 flex-1" style={{ borderRadius: 'var(--radius-md)' }}>
                        <Search size={18} className="text-muted-foreground" />
                        <input type="text" value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} placeholder="Buscar palabras clave o dominios..." className="bg-transparent text-[15px] text-foreground placeholder-muted-foreground outline-none flex-1" id="rank-search-input" />
                    </div>

                    <div className="flex gap-3">
                        <div className="glass px-4 py-2.5 flex items-center gap-2" style={{ borderRadius: 'var(--radius-md)' }}>
                            <Filter size={16} className="text-muted-foreground" />
                            <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="bg-transparent text-[15px] text-foreground outline-none appearance-none pr-4 cursor-pointer">
                                <option value="all" className="bg-background">
                                    Todos los Estados
                                </option>
                                <option value="active" className="bg-background">
                                    Activo
                                </option>
                                <option value="paused" className="bg-background">
                                    Pausado
                                </option>
                            </select>
                        </div>
                        <div className="glass px-4 py-2.5 flex items-center gap-2" style={{ borderRadius: 'var(--radius-md)' }}>
                            <ArrowUpDown size={16} className="text-muted-foreground" />
                            <select value={sortBy} onChange={(e) => setSortBy(e.target.value)} className="bg-transparent text-[15px] text-foreground outline-none appearance-none pr-4 cursor-pointer">
                                <option value="newest" className="bg-background">
                                    Más recientes
                                </option>
                                <option value="rank_asc" className="bg-background">
                                    Mejor posicionados
                                </option>
                                <option value="rank_desc" className="bg-background">
                                    Menor posición
                                </option>
                                <option value="change" className="bg-background">
                                    Mayor cambio
                                </option>
                            </select>
                        </div>
                    </div>
                </div>

                {/* Keywords List */}
                {loading ? (
                    <div className="flex items-center justify-center py-30">
                        <div className="size-7 border-2 border-primary border-t-transparent rounded-full animate-spin" />
                    </div>
                ) : processedData.length === 0 ? (
                    <div className="glass p-12 text-center">
                        <Target size={48} className="mx-auto text-muted-foreground mb-4 opacity-50" />
                        <h3 className="text-lg font-semibold text-foreground mb-2">Aún no hay palabras clave rastreadas</h3>
                        <p className="text-[15px] text-muted-foreground mb-6">Agrega tu primera palabra clave y URL para comenzar a monitorear tus posiciones en Google.</p>
                        <button onClick={() => setShowAddModal(true)} className="bg-primary px-5 py-2.5 text-[15px] font-medium text-white hover:bg-primary-dark transition-colors" style={{ borderRadius: 'var(--radius-sm)' }}>
                            Rastrear Tu Primera Palabra Clave
                        </button>
                    </div>
                ) : (
                    <div className="space-y-3" style={{ animationDelay: "200ms" }}>
                        {processedData.map((kw) => {
                            const posBadge = getPositionBadge(kw.currentPosition);
                            const change = getChangeIndicator(kw.positionChange);

                            return (
                                <div key={kw._id} className={`bg-card border border-border p-5 hover:bg-muted/50 transition-all ${!kw.active ? "opacity-50" : ""}`} style={{ borderRadius: 'var(--radius-md)' }}>
                                    <div className="flex flex-col lg:flex-row lg:items-center gap-4">
                                        {/* Rank badge */}
                                        <div className="flex items-center gap-4 lg:w-32 shrink-0">
                                            {kw.status === "checking" ? (
                                                <div className="w-16 h-16 bg-card border border-border flex items-center justify-center" style={{ borderRadius: 'var(--radius-sm)' }}>
                                                    <Loader2 size={24} className="text-primary animate-spin" />
                                                </div>
                                            ) : (
                                                <div className={`w-16 h-16 flex items-center justify-center text-lg font-bold ${posBadge.class}`} style={{ borderRadius: 'var(--radius-sm)' }}>{kw.currentPosition ? `#${kw.currentPosition}` : "—"}</div>
                                            )}
                                            {kw.status === "completed" && kw.currentPosition && (
                                                <div className="text-center mt-1">
                                                    <div className={`flex items-center justify-center gap-1 text-[15px] font-medium ${change.class}`}>
                                                        {change.icon}
                                                        {change.text}
                                                    </div>
                                                    <p className="text-[10px] text-muted-foreground mt-0.5">cambio</p>
                                                </div>
                                            )}
                                        </div>

                                        <div className="flex-1 min-w-0">
                                            <Link to={`/rank/${kw._id}`} className="text-[17px] font-semibold text-foreground hover:text-primary transition-colors block truncate">
                                                "{kw.keyword}"
                                            </Link>
                                            <div className="flex items-center gap-2 mt-1">
                                                <Globe size={12} className="text-muted-foreground" />
                                                <span className="text-[15px] text-muted-foreground truncate">{kw.domain}</span>
                                                {kw.currentPage && <span className="text-[12px] text-muted-foreground bg-muted px-2 py-0.5 rounded-full">Página {kw.currentPage}</span>}
                                            </div>
                                            {kw.lastChecked && (
                                                <div className="flex items-center gap-1 mt-1 text-[12px] text-muted-foreground">
                                                    <Clock size={10} />
                                                    Última verificación: {new Date(kw.lastChecked).toLocaleString()}
                                                </div>
                                            )}
                                        </div>

                                        {/* Stats */}
                                        {kw.status === "completed" && (
                                            <div className="hidden md:flex items-center gap-5">
                                                <div className="text-center">
                                                    <p className="text-[15px] font-bold text-primary">{kw.bestPosition || "—"}</p>
                                                    <p className="text-[10px] text-muted-foreground">Mejor</p>
                                                </div>
                                                <div className="text-center">
                                                    <p className="text-[15px] font-bold" style={{ color: '#00C7BE' }}>{kw.competitors?.length || 0}</p>
                                                    <p className="text-[10px] text-muted-foreground">Competidores</p>
                                                </div>
                                            </div>
                                        )}

                                        {/* Actions */}
                                        <div className="flex items-center gap-1.5 shrink-0">
                                            <Link to={`/rank/${kw._id}`} className="p-2 rounded-[var(--radius-sm)] hover:bg-muted text-muted-foreground hover:text-primary transition-all" title="Ver Detalles">
                                                <ExternalLink size={16} />
                                            </Link>
                                            <button onClick={() => handleRefresh(kw._id)} disabled={refreshing === kw._id || kw.status === "checking"} className="p-2 rounded-[var(--radius-sm)] hover:bg-muted text-muted-foreground hover:text-primary transition-all disabled:opacity-30" title="Actualizar Posición">
                                                <RefreshCw size={16} className={refreshing === kw._id ? "animate-spin" : ""} />
                                            </button>
                                            <button
                                                onClick={() => handleToggle(kw._id)}
                                                className={`p-2 rounded-[var(--radius-sm)] hover:bg-muted transition-all ${kw.active ? "text-success hover:text-success" : "text-muted-foreground hover:text-foreground"}`}
                                                title={kw.active ? "Pausar Seguimiento" : "Reanudar Seguimiento"}
                                            >
                                                {kw.active ? <Eye size={16} /> : <EyeOff size={16} />}
                                            </button>
                                            <button onClick={() => handleDelete(kw._id)} disabled={deleting === kw._id} className="p-2 rounded-[var(--radius-sm)] hover:bg-danger/10 text-muted-foreground hover:text-danger transition-all disabled:opacity-50" title="Eliminar">
                                                {deleting === kw._id ? <Loader2 size={16} className="animate-spin" /> : <Trash2 size={16} />}
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}
            </div>

            {/* Add Modal */}
            {showAddModal && (
                <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
                    <div className="bg-background border border-border p-6 w-full max-w-md" style={{ borderRadius: 'var(--radius-lg)', boxShadow: 'var(--shadow)' }}>
                        <div className="flex items-center justify-between mb-6">
                            <h2 className="text-lg font-bold text-foreground font-display">Rastrear Nueva Palabra Clave</h2>
                            <button
                                onClick={() => {
                                    setShowAddModal(false);
                                    setAddError("");
                                }}
                                className="text-muted-foreground hover:text-foreground"
                            >
                                <X size={20} />
                            </button>
                        </div>

                        {addError && (
                            <div className="mb-4 px-4 py-3 severity-critical text-[15px] flex items-center gap-2" style={{ borderRadius: 'var(--radius-md)' }}>
                                <AlertCircle size={16} className="shrink-0" />
                                {addError}
                            </div>
                        )}

                        <form onSubmit={handleAdd} className="space-y-4">
                            <div>
                                <label htmlFor="modal-keyword" className="block text-[15px] font-medium text-foreground mb-1.5">
                                    Palabra Clave
                                </label>
                                <div className="relative">
                                    <Search size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
                                    <input
                                        id="modal-keyword"
                                        type="text"
                                        value={newKeyword}
                                        onChange={(e) => setNewKeyword(e.target.value)}
                                        placeholder='ej., "mejores herramientas seo"'
                                        required
                                        className="w-full pl-11 pr-4 py-3 bg-muted border border-border text-foreground placeholder-muted-foreground outline-none focus:border-primary/50 transition-colors text-[15px]"
                                        style={{ borderRadius: 'var(--radius-md)' }}
                                    />
                                </div>
                            </div>
                            <div>
                                <label htmlFor="modal-url" className="block text-[15px] font-medium text-foreground mb-1.5">
                                    URL del Sitio Web
                                </label>
                                <div className="relative">
                                    <Globe size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
                                    <input
                                        id="modal-url"
                                        type="text"
                                        value={newUrl}
                                        onChange={(e) => setNewUrl(e.target.value)}
                                        placeholder="ej., misitio.com"
                                        required
                                        className="w-full pl-11 pr-4 py-3 bg-muted border border-border text-foreground placeholder-muted-foreground outline-none focus:border-primary/50 transition-colors text-[15px]"
                                        style={{ borderRadius: 'var(--radius-md)' }}
                                    />
                                </div>
                            </div>

                            <div className="border border-primary/20 p-3 text-[13px] text-muted-foreground" style={{ borderRadius: 'var(--radius-md)', background: 'rgba(0, 113, 227, 0.05)' }}>
                                <p>💡 Buscaremos en Google tu palabra clave, encontraremos la posición de tu sitio (hasta la página 5) y la monitorearemos a diario.</p>
                            </div>

                            <button type="submit" disabled={adding} className="w-full py-3 rounded-full bg-primary font-medium text-[15px] text-white flex items-center justify-center gap-2 hover:bg-primary-dark transition-colors disabled:opacity-50">
                                {adding ? (
                                    <Loader2 size={18} className="animate-spin" />
                                ) : (
                                    <>
                                        <Target size={18} />
                                        Iniciar Seguimiento
                                    </>
                                )}
                            </button>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}
