"use client"

import { useAuth } from "@/contexts/AuthContext"
import { ThemeSwitcher } from "./theme-switcher"
import Link from "next/link"
import Image from "next/image"

export default function Header() {
  const { user, isAuthenticated, logout, loading } = useAuth()

  return (
    <header className="bg-gradient-to-r from-[#271E37] to-[#8A6FA0] dark:from-[#271E37] dark:to-[#533F67] text-white py-3 px-4 fixed top-0 left-0 right-0 z-50 shadow-md">
      <div className="max-w-7xl mx-auto flex items-center justify-between gap-4">
        {/* Left side - Logo and title */}
        <Link
          href="/"
          className="flex items-center gap-3 hover:opacity-80 transition-opacity"
        >
          <div className="flex items-center justify-center w-10 h-10 bg-white/10 rounded-lg">
            <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 20 20">
              <path d="M10.394 2.08a1 1 0 00-.788 0l-7 3a1 1 0 000 1.84L5.25 8.051a.999.999 0 01.356-.257l4-1.714a1 1 0 11.788 1.838L7.667 9.088l1.94.831a1 1 0 00.787 0l7-3a1 1 0 000-1.838l-7-3zM3.31 9.397L5 10.12v4.102a8.969 8.969 0 00-1.05-.174 1 1 0 01-.89-.89 11.115 11.115 0 01.25-3.762zM9.3 16.573A9.026 9.026 0 007 14.935v-3.957l1.818.78a3 3 0 002.364 0l5.508-2.361a11.026 11.026 0 01.25 3.762 1 1 0 01-.89.89 8.968 8.968 0 00-5.35 2.524 1 1 0 01-1.4 0zM6 18a1 1 0 001-1v-2.065a8.935 8.935 0 00-2-.712V17a1 1 0 001 1z" />
            </svg>
          </div>
          <div className="flex flex-col">
            <span className="font-bold text-lg leading-tight">
              Open Source Tracker
            </span>
            <span className="text-xs text-white/70 hidden md:block leading-tight">
              Find your perfect mentorship program
            </span>
          </div>
        </Link>

        {/* Center - Program Filters */}
        <div className="hidden lg:flex items-center justify-center flex-1 px-4">
          <div className="flex items-center gap-2 bg-white/10 backdrop-blur-sm rounded-full px-3 py-1.5 border border-white/20 shadow-lg sticky top-0 z-50">
            <span className="text-xs text-white/80 font-medium mr-1">Filter:</span>
            <div className="flex items-center gap-1.5">
              <Link
                href="/organizations?program=GSoC"
                className="px-2.5 py-1 bg-blue-500/30 hover:bg-blue-500/40 text-blue-100 rounded-md text-xs font-semibold border border-blue-400/40 transition-all hover:scale-105 hover:shadow-md"
              >
                GSoC
              </Link>
              <Link
                href="/organizations?program=LFX"
                className="px-2.5 py-1 bg-[#8A6FA0]/40 hover:bg-[#8A6FA0]/50 text-[#B899D6] rounded-md text-xs font-semibold border border-[#B899D6]/40 transition-all hover:scale-105 hover:shadow-md"
              >
                LFX
              </Link>
              <Link
                href="/organizations?program=SoB"
                className="px-2.5 py-1 bg-orange-500/30 hover:bg-orange-500/40 text-orange-100 rounded-md text-xs font-semibold border border-orange-400/40 transition-all hover:scale-105 hover:shadow-md"
              >
                SoB
              </Link>
              <Link
                href="/organizations?program=ESoC"
                className="px-2.5 py-1 bg-green-500/30 hover:bg-green-500/40 text-green-100 rounded-md text-xs font-semibold border border-green-400/40 transition-all hover:scale-105 hover:shadow-md"
              >
                ESoC
              </Link>
            </div>
          </div>
        </div>

        {/* Right side - User info and actions */}
        <div className="flex items-center gap-2 md:gap-3">
          {loading ? (
            <div className="text-xs opacity-75">Loading...</div>
          ) : isAuthenticated && user ? (
            <div className="flex items-center gap-2 md:gap-3">
              {/* User info */}
              <div className="hidden md:flex items-center gap-2 bg-white/10 backdrop-blur-sm rounded-full px-3 py-1.5 border border-white/20">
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
                className="px-3 py-1.5 bg-white/20 hover:bg-white/30 backdrop-blur-sm rounded-lg text-sm font-medium transition-colors border border-white/20"
              >
                Logout
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <Link
                href="/login"
                className="px-3 py-1.5 bg-white/20 hover:bg-white/30 backdrop-blur-sm rounded-lg text-sm font-medium transition-colors border border-white/20"
              >
                Login
              </Link>
              <Link
                href="/signup"
                className="px-3 py-1.5 bg-white hover:bg-white/90 text-[#533F67] rounded-lg text-sm font-medium transition-colors shadow-md"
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
