import { Routes, Route, useLocation, Navigate } from "react-router-dom";
import Navbar from "./components/Navbar";
import ProtectedRoute from "./components/ProtectedRoute";
import Home from "./pages/Home";
import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import Analyze from "./pages/Analyze";
import Report from "./pages/Report";
import History from "./pages/History";
import BillingSuccess from "./pages/BillingSuccess";
import Onboarding from "./pages/Onboarding";
import SiteAudit from "./pages/SiteAudit";
import SiteAuditPage from "./pages/SiteAuditPage";
import SeoRankings from "./pages/SeoRankings";
import SeoGoogle from "./pages/SeoGoogle";
import AiVisibility from "./pages/AiVisibility";
import AiVisibilityRun from "./pages/AiVisibilityRun";
import Opportunities from "./pages/Opportunities";
import OpportunityDetail from "./pages/OpportunityDetail";
import Competitors from "./pages/Competitors";
import { Toaster } from "react-hot-toast";
import { useAppContext } from "./context/AppContext";

export default function App() {

    const { user } = useAppContext();
    const location = useLocation();

    const hideNavbar = ["/login", "/register"].includes(location.pathname);
    const workspace = Boolean(user) && !["/", "/billing/success"].includes(location.pathname);

    return (
        <>
            <Toaster />
            {!hideNavbar && <Navbar workspace={workspace} />}
            <main className={workspace ? "lg:pl-[248px] lg:[&>div]:!pt-8" : ""}>
            <Routes>
                <Route path="/" element={<Home />} />
                <Route path="/login" element={user ? <Navigate to="/dashboard" replace /> : <Login state="login" />} />
                <Route path="/register" element={user ? <Navigate to="/dashboard" replace /> : <Login state="register" />} />
                <Route path="/billing/success" element={<BillingSuccess />} />
                <Route element={<ProtectedRoute />}>
                    <Route path="/dashboard" element={<Dashboard />} />
                    <Route path="/onboarding" element={<Onboarding />} />
                    <Route path="/analyze" element={<Analyze />} />
                    <Route path="/report/:id" element={<Report />} />
                    <Route path="/history" element={<History />} />
                    <Route path="/seo" element={<SiteAudit />} />
                    <Route path="/seo/rankings" element={<SeoRankings />} />
                    <Route path="/seo/google" element={<SeoGoogle />} />
                    <Route path="/ai-visibility" element={<AiVisibility />} />
                    <Route path="/ai-visibility/:runId" element={<AiVisibilityRun />} />
                    <Route path="/opportunities" element={<Opportunities />} />
                    <Route path="/opportunities/:id" element={<OpportunityDetail />} />
                    <Route path="/competitors" element={<Competitors />} />
                    <Route path="/seo/:runId" element={<SiteAudit />} />
                    <Route path="/seo/:runId/pages/:pageId" element={<SiteAuditPage />} />
                    <Route path="/rank-tracker" element={<Navigate to="/dashboard" replace />} />
                    <Route path="/rank/:id" element={<Navigate to="/dashboard" replace />} />
                </Route>
            </Routes>
            </main>
        </>
    );
}
