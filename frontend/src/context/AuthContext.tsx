//src/context/AuthContext.tsx
import { createContext, useContext, useState, useEffect, useRef, useCallback } from "react";
import { useLanguage } from "./LanguageContext";
import { getCurrentUser, logOutUser } from "../features/auth/api";
import type { UserProfile } from "../features/auth/types";

import type { ReactNode } from "react";

interface AuthContextType {
  user: UserProfile | null;
  isAuthenticated: boolean;
  loading: boolean;
  sessionError: boolean;
  logout: () => Promise<void>;
  refreshUser: () => Promise<UserProfile | null>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  const { t } = useLanguage();
  const [sessionError, setSessionError] = useState(false);
  const request = useRef(0);

  const refreshUser = useCallback(async () => {
    const id = ++request.current;
    try {
      const profile = await getCurrentUser();
      if (request.current !== id) return null;
      setSessionError(false);
      setUser(profile);
      return profile;
    } catch (error) {
      if (request.current !== id) return null;
      const status = error instanceof Error && "status" in error ? error.status : null;
      const expired = status === 401 || status === 403 || status === 404;
      if (expired) setUser(null);
      setSessionError(!expired);
      return null;
    } finally {
      if (request.current === id) setLoading(false);
    }
  }, []);

  useEffect(() => {
    function expire() {
      request.current++;
      setLoading(false);
      setSessionError(false);
      setUser(null);
    }
    window.addEventListener("session-expired", expire);
    const timer = window.setTimeout(refreshUser, 0);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("session-expired", expire);
    };
  }, [refreshUser]);

  const logout = async () => {
    try {
      await logOutUser();
      request.current++;
      setUser(null);
      setSessionError(false);
    } catch {
      window.alert(t.auth.logoutError);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: !!user, // true if user exists, false if null
        loading,
        sessionError,
        logout,
        refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth(): AuthContextType {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
