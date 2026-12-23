// src/pages/LoginPage.tsx
import { Link, Navigate } from "react-router";
import { useAuth } from "../context/AuthContext";
import { useLanguage } from "../context/LanguageContext";
import LoginForm from "../features/auth/components/LoginForm";

export default function LoginPage() {
  const { isAuthenticated, loading } = useAuth();
  const { t } = useLanguage();

  if (!loading && isAuthenticated) {
    return <Navigate to="/" replace />;
  }

  return (
    <div className="mx-auto max-w-md px-6 py-12 md:py-20">
      <h1 className="mb-7 border-b border-line pb-5 font-display text-title font-semibold tracking-tight">
        {t.auth.loginTitle}
      </h1>
      <LoginForm />
      <p className="mt-4 text-sm text-neutral-500">
        {t.auth.noAccount}{" "}
        <Link to="/register" className="underline">
          {t.auth.registerLink}
        </Link>
      </p>
    </div>
  );
}
