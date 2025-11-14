"use client"

import { useAuth } from "@/contexts/AuthContext"
import { ThemeSwitcher } from "./theme-switcher"
import Link from "next/link"
import Image from "next/image"

export default function Header() {
  const { user, isAuthenticated, logout, loading } = useAuth()

  return (
    <header className="bg-gradient-to-r from-[#271E37] to-[#8A6FA0] dark:from-[#271E37] dark:to-[#533F67] text-white py-3 px-4 sticky top-0 z-50 shadow-md">
      <div className="max-w-7xl mx-auto flex items-center justify-between gap-4">
        {/* Left side - Logo and title */}
        <Link
          href="/"
          className="flex items-center gap-2 hover:opacity-80 transition-opacity"
        >
          <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 20 20">
            <path d="M10.394 2.08a1 1 0 00-.788 0l-7 3a1 1 0 000 1.84L5.25 8.051a.999.999 0 01.356-.257l4-1.714a1 1 0 11.788 1.838L7.667 9.088l1.94.831a1 1 0 00.787 0l7-3a1 1 0 000-1.838l-7-3zM3.31 9.397L5 10.12v4.102a8.969 8.969 0 00-1.05-.174 1 1 0 01-.89-.89 11.115 11.115 0 01.25-3.762zM9.3 16.573A9.026 9.026 0 007 14.935v-3.957l1.818.78a3 3 0 002.364 0l5.508-2.361a11.026 11.026 0 01.25 3.762 1 1 0 01-.89.89 8.968 8.968 0 00-5.35 2.524 1 1 0 01-1.4 0zM6 18a1 1 0 001-1v-2.065a8.935 8.935 0 00-2-.712V17a1 1 0 001 1z" />
          </svg>
          <span className="font-bold text-lg hidden sm:inline">
            Open Source Tracker
          </span>
        </Link>

        {/* Center - Navigation */}
        <nav className="flex items-center gap-4 text-sm">
          <Link href="/" className="hover:text-[#B899D6] transition-colors">
            Home
          </Link>
          <Link
            href="/organizations"
            className="hover:text-[#B899D6] transition-colors"
          >
            Organizations
          </Link>
          <Link
            href="/timeline"
            className="hover:text-[#B899D6] transition-colors"
          >
            Timeline
          </Link>
          <Link
            href="/programs/compare"
            className="hover:text-[#B899D6] transition-colors"
          >
            Programs
          </Link>
          <Link
            href="/statistics"
            className="hover:text-[#B899D6] transition-colors"
          >
            Statistics
          </Link>
          <Link
            href="/showcase"
            className="hover:text-[#B899D6] transition-colors"
          >
            Showcase
          </Link>
          {isAuthenticated && (
            <>
              <Link
                href="/wishlist"
                className="hover:text-[#B899D6] transition-colors flex items-center gap-1"
              >
                <span className="hidden sm:inline">Wishlist</span>
              </Link>
              <Link
                href="/settings/alerts"
                className="hover:text-[#B899D6] transition-colors"
              >
                Alerts
              </Link>
            </>
          )}
        </nav>

        {/* Right side - User info and actions */}
        <div className="flex items-center gap-3">
          {loading ? (
            <div className="text-xs opacity-75">Loading...</div>
          ) : isAuthenticated && user ? (
            <div className="flex items-center gap-3">
              {/* User info */}
              <div className="hidden md:flex items-center gap-2 bg-white/10 rounded-full px-3 py-1.5">
                {user.avatar && (
                  <Image
                    src={user.avatar}
                    alt={user.username}
                    width={24}
                    height={24}
                    className="w-6 h-6 rounded-full"
                    unoptimized
                  />
                )}
                <span className="text-sm font-medium">{user.username}</span>
              </div>

              {/* Logout button */}
              <button
                onClick={logout}
                className="px-3 py-1.5 bg-white/20 hover:bg-white/30 rounded-lg text-sm font-medium transition-colors"
              >
                Logout
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <Link
                href="/login"
                className="px-3 py-1.5 bg-white/20 hover:bg-white/30 rounded-lg text-sm font-medium transition-colors"
              >
                Login
              </Link>
              <Link
                href="/signup"
                className="px-3 py-1.5 bg-white hover:bg-white/90 text-[#533F67] rounded-lg text-sm font-medium transition-colors"
              >
                Sign Up
              </Link>
            </div>
          )}

          <ThemeSwitcher />
        </div>
      </div>
    </header>
  )
}
