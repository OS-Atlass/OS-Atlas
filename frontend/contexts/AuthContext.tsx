"use client";

import { createContext, useContext, useEffect, useState, ReactNode } from "react";
import { useRouter } from "next/navigation";
import { User, verifyToken, getToken, removeToken, logout as authLogout } from "@/lib/auth";

interface AuthContextType {
  user: User | null;
  loading: boolean;
  isAuthenticated: boolean;
  login: () => void;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  const checkAuth = async () => {
    try {
      console.log("🔍 AuthContext: Checking authentication...");
      const token = getToken();
      
      if (!token) {
        console.log("❌ AuthContext: No token found");
        setUser(null);
        setLoading(false);
        return;
      }

      console.log("✅ AuthContext: Token found, verifying...");
      const response = await verifyToken();
      
      if (response && response.valid) {
        console.log("✅ AuthContext: Token valid, user:", response.user.username);
        setUser(response.user);
        // Store user for persistence
        localStorage.setItem("user", JSON.stringify(response.user));
      } else {
        console.log("❌ AuthContext: Token invalid");
        setUser(null);
        removeToken();
      }
    } catch (error) {
      console.error("❌ AuthContext: Auth check failed:", error);
      setUser(null);
      removeToken();
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    checkAuth();
  }, []);

  const handleLogout = async () => {
    console.log("🔄 AuthContext: Logging out...");
    await authLogout();
    setUser(null);
    router.push("/");
  };

  const handleRefresh = async () => {
    console.log("🔄 AuthContext: Refreshing user...");
    await checkAuth();
  };

  const value: AuthContextType = {
    user,
    loading,
    isAuthenticated: !!user,
    login: () => router.push("/login"),
    logout: handleLogout,
    refreshUser: handleRefresh,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}

