import { Link, useLocation } from "react-router-dom";

const tabs = [
    { path: "/seo", label: "Técnico" },
    { path: "/seo/rankings", label: "Rankings" },
    { path: "/seo/google", label: "Google" },
];

export default function SeoTabs() {
    const location = useLocation();
    return <nav className="flex gap-1 border-b border-border mb-7" aria-label="Secciones SEO">
        {tabs.map((tab) => <Link key={tab.path} to={tab.path} className={`px-4 py-2.5 text-sm border-b-2 -mb-px transition-colors ${location.pathname === tab.path || (tab.path === "/seo" && /^\/seo\/[a-f\d]{24}/.test(location.pathname)) ? "border-primary text-primary font-medium" : "border-transparent text-muted-foreground hover:text-foreground"}`}>{tab.label}</Link>)}
    </nav>;
}
