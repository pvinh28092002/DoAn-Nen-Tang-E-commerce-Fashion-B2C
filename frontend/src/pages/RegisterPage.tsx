// src/pages/RegisterPage.tsx
import { Link, Navigate } from "react-router";
import { useAuth } from "../context/AuthContext";
import RegisterForm from "../features/auth/components/RegisterForm";

export default function RegisterPage() {
  const { isAuthenticated, loading } = useAuth();

  if (!loading && isAuthenticated) {
    return <Navigate to="/" replace />;
  }

  return (
    <div className="mx-auto max-w-sm px-5 py-16">
      <h1 className="mb-6 text-2xl font-medium tracking-tight">Register</h1>
      <RegisterForm />
      <p className="mt-4 text-sm text-neutral-500">
        Already got an account?{" "}
        <Link to="/login" className="underline">
          Login
        </Link>
      </p>
    </div>
  );
}
