//src/context/AuthContext.tsx
import { createContext, useContext, useState, useEffect } from "react";
import { getCurrentUser, logOutUser } from "../features/auth/api";
import type { UserProfile } from "../features/auth/types";

import type { ReactNode } from "react";

interface AuthContextType {
  user: UserProfile | null;
  isAuthenticated: boolean;
  loading: boolean;
  logout: () => Promise<void>;
  refreshUser: () => Promise<UserProfile | null>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  // Function to fetch or refresh the current user profile from the backend
  const refreshUser = async (): Promise<UserProfile | null> => {
    try {
      const userData = await getCurrentUser();
      setUser(userData);
      return userData;
    } catch {
      setUser(null); // If API fails (e.g., expired token), make sure user is logged out
      return null;
    } finally {
      setLoading(false);
    }
  };

  // Run this automatically when the app first loads up in the browser
  useEffect(() => {
    let isActive = true;

    async function loadUser() {
      try {
        const userData = await getCurrentUser();
        if (isActive) setUser(userData);
      } catch {
        if (isActive) setUser(null);
      } finally {
        if (isActive) setLoading(false);
      }
    }

    void loadUser();

    return () => {
      isActive = false;
    };
  }, []);

  const logout = async () => {
    try {
      await logOutUser();
    } catch (error) {
      console.error(
        "Logout failed API side, clearing local state anyway:",
        error,
      );
    } finally {
      setUser(null); // Always clear the user state locally
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: !!user, // true if user exists, false if null
        loading,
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
