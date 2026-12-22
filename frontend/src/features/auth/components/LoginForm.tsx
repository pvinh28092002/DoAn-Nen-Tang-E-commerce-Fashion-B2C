// src/features/auth/components/LoginForm.tsx
import { useState, type ChangeEvent, type SubmitEvent } from "react";
import { useLocation, useNavigate } from "react-router";
import { loginUser } from "../api";
import { useAuth } from "../../../context/AuthContext";
import { useLanguage } from "../../../context/LanguageContext";

export default function LoginForm() {
  const navigate = useNavigate();
  const { refreshUser } = useAuth();
  const { t } = useLanguage();
  const location = useLocation();

  const [formData, setFormData] = useState({ email: "", password: "" });
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  function handleFormChange(e: ChangeEvent<HTMLInputElement>) {
    const { name, value } = e.target;
    setFormData({ ...formData, [name]: value });
  }

  async function handleFormSubmit(e: SubmitEvent<HTMLFormElement>) {
    e.preventDefault();

    if (formData.email.trim() === "" || formData.password === "") {
      setError(t.auth.emailPasswordRequired);
      return;
    }

    try {
      setIsSubmitting(true);
      setError(null);
      await loginUser(formData);
      const loggedInUser = await refreshUser();
      if (!loggedInUser) {
        throw new Error(t.auth.loadAccountError);
      }

      const requestedPath = (
        location.state as { from?: { pathname?: string } } | null
      )?.from?.pathname;
      const isAdminPath = requestedPath?.startsWith("/admin");
      const destination =
        requestedPath && (!isAdminPath || loggedInUser.role === "ADMIN")
          ? requestedPath
          : loggedInUser.role === "ADMIN"
            ? "/admin/"
            : "/";
      navigate(destination, { replace: true });
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : t.auth.loginError);
    } finally {
      setIsSubmitting(false);
    }
  }
  return (
    <form className="space-y-4" onSubmit={handleFormSubmit}>
      <div>
        <label htmlFor="email" className="block text-sm font-medium">
          {t.auth.email}
        </label>
        <input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          value={formData.email}
          onChange={handleFormChange}
          className="mt-1 w-full border border-neutral-300 px-3 py-2 text-sm"
          required
        />
      </div>

      <div>
        <label htmlFor="password" className="block text-sm font-medium">
          {t.auth.password}
        </label>
        <input
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
          value={formData.password}
          onChange={handleFormChange}
          className="mt-1 w-full border border-neutral-300 px-3 py-2 text-sm"
          required
        />
      </div>

      {error && (
        <p role="alert" className="text-sm text-red-600">
          {error}
        </p>
      )}

      <button
        type="submit"
        disabled={isSubmitting}
        className="w-full bg-neutral-900 px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
      >
        {isSubmitting ? t.auth.loggingIn : t.auth.loginButton}
      </button>
    </form>
  );
}
