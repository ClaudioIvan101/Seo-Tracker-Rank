import { Navigate, Outlet } from "react-router-dom";
import { useAppContext } from "../context/AppContext";

export default function ProtectedRoute() {

    const { token, loading } = useAppContext();
    if (loading) {
        return (
            <div className="flex items-center justify-center h-screen bg-background">
                <div className="size-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
            </div>
        );
    }

    if (!token) {
        return <Navigate to="/login" replace />
    }

    return <Outlet />;
}
