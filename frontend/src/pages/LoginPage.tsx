// src/pages/LoginPage.tsx
import { Link, Navigate } from "react-router";
import { useAuth } from "../context/AuthContext";
import LoginForm from "../features/auth/components/LoginForm";

export default function LoginPage() {
  const { isAuthenticated, loading } = useAuth();

  if (!loading && isAuthenticated) {
    return <Navigate to="/" replace />;
  }

  return (
    <div className="mx-auto max-w-sm px-5 py-16">
      <h1 className="mb-6 text-2xl font-medium tracking-tight">Log in</h1>
      <LoginForm />
      <p className="mt-4 text-sm text-neutral-500">
        No account yet?{" "}
        <Link to="/register" className="underline">
          Register
        </Link>
      </p>
    </div>
  );
}
