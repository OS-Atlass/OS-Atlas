"use client"

import { useAuth } from "@/contexts/AuthContext"
import { ThemeSwitcher } from "./theme-switcher"
import { NotificationBell } from "./NotificationBell"
import Link from "next/link"
import Image from "next/image"
import { usePathname } from "next/navigation"

const programFilters = [
  {
    name: "GSoC",
    href: "/organizations?program=GSoC",
    // Base purple theme with subtle yellow accent
    accentColor: "#FBBC05",
    accentColorHover: "#34A853",
    logo: (
      <Image
        src="https://upload.wikimedia.org/wikipedia/commons/thumb/7/7c/Google_Summer_of_Code_sun_logo_2022.svg/1200px-Google_Summer_of_Code_sun_logo_2022.svg.png"
        alt="GSoC"
        width={20}
        height={20}
        className="w-5 h-5 object-contain brightness-110"
        unoptimized
      />
    ),
  },
  {
    name: "LFX",
    href: "/organizations?program=LFX",
    // Base purple theme with subtle blue accent
    accentColor: "#1793D1",
    accentColorHover: "#0E6BA8",
    logo: (
      <Image
        src="https://upload.wikimedia.org/wikipedia/commons/thumb/f/fd/Linux_Foundation_logo_2013.svg/1200px-Linux_Foundation_logo_2013.svg.png"
        alt="LFX"
        width={20}
        height={20}
        className="w-5 h-5 object-contain brightness-110"
        unoptimized
      />
    ),
  },
  {
    name: "SoB",
    href: "/organizations?program=SoB",
    // Base purple theme with subtle orange accent
    accentColor: "#F7931A",
    accentColorHover: "#E8821E",
    logo: (
      <Image
        src="https://assets.softr-files.com/applications/5abf9a13-d06f-44d6-b50c-187328a34a81/assets/c44fe3ae-957b-45e6-b30f-37986cc291f3.png"
        alt="SoB"
        width={20}
        height={20}
        className="w-5 h-5 object-contain brightness-110"
        unoptimized
      />
    ),
  },
  {
    name: "ESoC",
    href: "/organizations?program=ESoC",
    // Base purple theme with subtle purple-blue accent
    accentColor: "#627EEA",
    accentColorHover: "#4E5D94",
    logo: (
      <Image
        src="https://www.esoc.dev/logo.png"
        alt="ESoC"
        width={20}
        height={20}
        className="w-5 h-5 object-contain brightness-110"
        unoptimized
      />
    ),
  },
]

export default function Header() {
  const { user, isAuthenticated, logout, loading } = useAuth()
  const pathname = usePathname()

  // Check if we're on a dashboard route
  const isDashboardRoute = pathname?.startsWith("/dashboard") ?? false

  // Get the correct href based on current route
  const getProgramHref = (program: string) => {
    if (isDashboardRoute) {
      return `/dashboard/organizations?program=${program}`
    }
    return `/organizations?program=${program}`
  }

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
            {programFilters.map((program) => (
              <Link
                key={program.name}
                href={getProgramHref(program.name)}
                className="group relative px-3 py-2 bg-transparent backdrop-blur-sm border border-[#8A6FA0]/40 hover:border-[#8A6FA0]/60 rounded-lg text-xs font-bold text-white transition-all duration-300 hover:scale-105 flex items-center gap-2 overflow-hidden"
                style={{
                  borderColor: `rgba(138, 111, 160, 0.4)`,
                  backgroundColor: "transparent",
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.borderColor = program.accentColor + "80"
                  e.currentTarget.style.boxShadow = `0 10px 25px -5px ${program.accentColor}40`
                  e.currentTarget.style.backgroundColor = `${program.accentColor}15`
                  // Prefetch on hover
                  if (
                    typeof window !== "undefined" &&
                    "requestIdleCallback" in window
                  ) {
                    window.requestIdleCallback(() => {
                      const link = document.createElement("link")
                      link.rel = "prefetch"
                      link.href = getProgramHref(program.name)
                      document.head.appendChild(link)
                    })
                  }
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.borderColor = "rgba(138, 111, 160, 0.4)"
                  e.currentTarget.style.boxShadow = ""
                  e.currentTarget.style.backgroundColor = "transparent"
                }}
              >
                {/* Subtle accent glow on hover */}
                <div
                  className="absolute inset-0 rounded-lg blur-sm opacity-0 group-hover:opacity-20 transition-opacity duration-300"
                  style={{
                    background: `linear-gradient(135deg, ${program.accentColor}, ${program.accentColorHover})`,
                  }}
                />

                {/* Logo */}
                <div className="relative z-10 flex-shrink-0">
                  {program.logo}
                </div>

                {/* Program name */}
                <span className="relative z-10">{program.name}</span>
              </Link>
            ))}
          </div>
        </div>

        {/* Right side - User info and actions (hidden on dashboard routes) */}
        {!isDashboardRoute && (
          <div className="flex items-center gap-2 md:gap-3">
            {loading ? (
              <div className="text-xs opacity-75">Loading...</div>
            ) : isAuthenticated && user ? (
              <div className="flex items-center gap-2 md:gap-3">
                {/* Notification Bell */}
                <NotificationBell />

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
        )}
      </div>
    </header>
  )
}
