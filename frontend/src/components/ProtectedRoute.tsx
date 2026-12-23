//src/components/ProtectedRoute.tsx
import { Navigate, useLocation, Outlet } from "react-router";
import { useAuth } from "../context/AuthContext";
import { useLanguage } from "../context/LanguageContext";

export default function ProtectedRoute({ admin = false }: { admin?: boolean }) {
  const { user, loading, sessionError, refreshUser } = useAuth();
  const { t } = useLanguage();
  const location = useLocation();

  if (loading) {
    return (
      <div className="flex min-h-64 items-center justify-center">
        {t.common.loading}
      </div>
    );
  }

  if (sessionError) {
    return (
      <div role="alert" className="p-12 text-center">
        {t.auth.loadAccountError}{" "}
        <button className="underline" onClick={() => void refreshUser()}>{t.common.tryAgain}</button>
      </div>
    );
  }

  if (!user) return <Navigate to="/login" state={{ from: location }} replace />;
  if (admin && user.role !== "ADMIN") return <Navigate to="/" replace />;
  return <Outlet />;
}
