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
    <div className="mx-auto max-w-sm px-5 py-16">
      <h1 className="mb-6 text-2xl font-medium tracking-tight">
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
