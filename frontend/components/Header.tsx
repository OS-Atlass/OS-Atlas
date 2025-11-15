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
          <div className="flex items-center justify-center w-10 h-10 rounded-lg relative overflow-hidden">
            <Image
              src="/logo.png"
              alt="OS Atlas Logo"
              width={40}
              height={40}
              className="w-full h-full object-contain logo-purple-theme"
              priority
              unoptimized
            />
          </div>
          <span className="font-bold text-lg leading-tight bg-gradient-to-r from-[#B899D6] to-[#8A6FA0] bg-clip-text text-transparent">
            OS Atlas
          </span>
        </Link>

        {/* Center - Program Filters */}
        <div className="hidden lg:flex items-center justify-center flex-1 px-4">
          <div className="flex items-center gap-2">
            <Link
              href="/organizations?program=GSoC"
              className="px-3 py-1.5 bg-[#8A6FA0]/30 backdrop-blur-md hover:bg-[#8A6FA0]/50 text-white rounded-lg text-xs font-bold border border-[#8A6FA0]/60 transition-all duration-300 hover:scale-105 hover:shadow-lg hover:shadow-[#8A6FA0]/30"
            >
              GSoC
            </Link>
            <Link
              href="/organizations?program=LFX"
              className="px-3 py-1.5 bg-[#8A6FA0]/30 backdrop-blur-md hover:bg-[#8A6FA0]/50 text-white rounded-lg text-xs font-bold border border-[#8A6FA0]/60 transition-all duration-300 hover:scale-105 hover:shadow-lg hover:shadow-[#8A6FA0]/30"
            >
              LFX
            </Link>
            <Link
              href="/organizations?program=SoB"
              className="px-3 py-1.5 bg-[#8A6FA0]/30 backdrop-blur-md hover:bg-[#8A6FA0]/50 text-white rounded-lg text-xs font-bold border border-[#8A6FA0]/60 transition-all duration-300 hover:scale-105 hover:shadow-lg hover:shadow-[#8A6FA0]/30"
            >
              SoB
            </Link>
            <Link
              href="/organizations?program=ESoC"
              className="px-3 py-1.5 bg-[#8A6FA0]/30 backdrop-blur-md hover:bg-[#8A6FA0]/50 text-white rounded-lg text-xs font-bold border border-[#8A6FA0]/60 transition-all duration-300 hover:scale-105 hover:shadow-lg hover:shadow-[#8A6FA0]/30"
            >
              ESoC
            </Link>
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
