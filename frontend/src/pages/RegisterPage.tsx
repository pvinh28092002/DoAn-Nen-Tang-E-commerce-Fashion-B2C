// src/pages/RegisterPage.tsx
import { Link, Navigate } from "react-router";
import { useAuth } from "../context/AuthContext";
import { useLanguage } from "../context/LanguageContext";
import RegisterForm from "../features/auth/components/RegisterForm";

export default function RegisterPage() {
  const { isAuthenticated, loading } = useAuth();
  const { t } = useLanguage();

  if (!loading && isAuthenticated) {
    return <Navigate to="/" replace />;
  }

  return (
    <div className="mx-auto max-w-md px-6 py-12 md:py-20">
      <h1 className="mb-7 border-b border-line pb-5 font-display text-title font-semibold tracking-tight">
        {t.auth.registerTitle}
      </h1>
      <RegisterForm />
      <p className="mt-4 text-sm text-neutral-500">
        {t.auth.alreadyHaveAccount}{" "}
        <Link to="/login" className="underline">
          {t.auth.loginLink}
        </Link>
      </p>
    </div>
  );
}
