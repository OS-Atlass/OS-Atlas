"use client";

import { useEffect, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { setToken, setRefreshToken } from "@/lib/auth";
import { useAuth } from "@/contexts/AuthContext";

function AuthCallbackContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { refreshUser } = useAuth();

  useEffect(() => {
    const token = searchParams.get("token");
    const refreshToken = searchParams.get("refreshToken");
    const provider = searchParams.get("provider");
    const error = searchParams.get("error");

    if (error) {
      // Handle error - redirect back to signup or login based on the flow
      router.push(`/signup?error=${error}`);
      return;
    }

    if (token) {
      // Store tokens
      setToken(token);
      if (refreshToken) {
        setRefreshToken(refreshToken);
      }
      localStorage.setItem("authProvider", provider || "github");
      
      // Refresh user data
      refreshUser().then(() => {
        // Redirect to home page
        router.push("/");
      });
    } else {
      // No token, redirect to signup
      router.push("/signup?error=no_token");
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

