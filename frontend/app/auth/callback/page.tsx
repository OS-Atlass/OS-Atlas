"use client";

import { useEffect, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { setToken } from "@/lib/auth";
import { useAuth } from "@/contexts/AuthContext";

function AuthCallbackContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { refreshUser } = useAuth();

  useEffect(() => {
    const token = searchParams.get("token");
    const provider = searchParams.get("provider");
    const error = searchParams.get("error");

    if (error) {
      // Handle error
      router.push(`/login?error=${error}`);
      return;
    }

    if (token) {
      console.log("✅ Auth callback: Token received", token.substring(0, 20) + "...");
      console.log("✅ Auth callback: Provider:", provider);
      
      // Store token
      setToken(token);
      localStorage.setItem("authProvider", provider || "github");
      
      console.log("✅ Auth callback: Token stored in localStorage");
      console.log("✅ Auth callback: Refreshing user data...");
      
      // Refresh user data
      refreshUser().then(() => {
        console.log("✅ Auth callback: User data refreshed successfully");
        console.log("✅ Auth callback: Redirecting to home page");
        // Redirect to home page
        router.push("/");
      }).catch((err) => {
        console.error("❌ Auth callback: Failed to refresh user:", err);
        router.push("/login?error=failed_to_load_user");
      });
    } else {
      console.error("❌ Auth callback: No token received");
      // No token, redirect to login
      router.push("/login?error=no_token");
    }
  }, [searchParams, router, refreshUser]);

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center">
      <div className="text-center">
        <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-orange-600"></div>
        <p className="mt-4 text-gray-600">Completing authentication...</p>
      </div>
    </div>
  );
}

export default function AuthCallbackPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-gray-50 flex items-center justify-center">
          <div className="text-center">
            <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-orange-600"></div>
            <p className="mt-4 text-gray-600">Loading...</p>
          </div>
        </div>
      }
    >
      <AuthCallbackContent />
    </Suspense>
  );
}

