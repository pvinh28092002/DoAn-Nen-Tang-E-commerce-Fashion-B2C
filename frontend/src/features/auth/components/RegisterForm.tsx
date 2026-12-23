// src/features/auth/components/RegisterForm.tsx
import { useState, type ChangeEvent, type SubmitEvent } from "react";
import { useNavigate } from "react-router";
import { registerUser } from "../api";
import { useAuth } from "../../../context/AuthContext";
import { useLanguage } from "../../../context/LanguageContext";

export default function RegisterForm() {
  const navigate = useNavigate();
  const { refreshUser } = useAuth();
  const { t } = useLanguage();

  const [formData, setFormData] = useState({
    name: "",
    email: "",
    password: "",
  });
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  function handleFormChange(e: ChangeEvent<HTMLInputElement>) {
    const { name, value } = e.target;
    setFormData({ ...formData, [name]: value });
  }

  async function handleFormSubmit(e: SubmitEvent<HTMLFormElement>) {
    e.preventDefault();

    if (
      formData.name.trim() === "" ||
      formData.email.trim() === "" ||
      formData.password === ""
    ) {
      setError(t.auth.allFieldsRequired);
      return;
    }

    try {
      setIsSubmitting(true);
      setError(null);
      await registerUser(formData);
      if (!await refreshUser()) throw new Error(t.auth.loadAccountError);
      navigate("/");
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : t.auth.registerError);
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <form className="space-y-4" onSubmit={handleFormSubmit}>
      <div>
        <label htmlFor="name" className="block text-sm font-medium">
          {t.auth.username}
        </label>
        <input
          id="name"
          name="name"
          type="text"
          value={formData.name}
          onChange={handleFormChange}
          className="mt-2 w-full border border-neutral-300 px-3 py-3 text-sm"
          required
          autoComplete="name"
        />
      </div>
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
          className="mt-2 w-full border border-neutral-300 px-3 py-3 text-sm"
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
          autoComplete="new-password"
          value={formData.password}
          onChange={handleFormChange}
          className="mt-2 w-full border border-neutral-300 px-3 py-3 text-sm"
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
        className="w-full bg-ink px-4 py-3.5 text-sm font-medium text-white disabled:opacity-50"
      >
        {isSubmitting ? t.auth.registering : t.auth.registerButton}
      </button>
    </form>
  );
}
