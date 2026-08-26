import { Navigate, Outlet } from "react-router-dom";
import { useAppContext } from "../context/AppContext";

export default function ProtectedRoute() {

    const { token, loading } = useAppContext();
    if (loading) {
        return
        <div className="flex items-center justify-center h-screen bg-dark-900">
            <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-primary"></div>
        </div>
    }

    if (!token) {
        return <Navigate to="/login" replace />
    }

    return <Outlet />;
}
