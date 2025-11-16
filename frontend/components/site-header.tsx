"use client"

import Link from "next/link"
import Image from "next/image"
import { useAuth } from "@/contexts/AuthContext"
import { ThemeSwitcher } from "@/components/theme-switcher"
import { SidebarTrigger } from "@/components/ui/sidebar"

const programFilters = [
  {
    name: "GSoC",
    href: "/dashboard/organizations?program=GSoC",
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
    href: "/dashboard/organizations?program=LFX",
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
    href: "/dashboard/organizations?program=SoB",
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
    href: "/dashboard/organizations?program=ESoC",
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

export function SiteHeader() {
  const { user, isAuthenticated, logout, loading } = useAuth()

  return (
    <header className="flex shrink-0 items-center gap-2 border-b text-white py-3">
      <div className="flex w-full items-center gap-4 px-4 lg:gap-6 lg:px-8">
        <SidebarTrigger className="text-white" />
        
        {/* Center - Program Filters */}
        <div className="hidden lg:flex items-center justify-center flex-1 px-6">
          <div className="flex items-center gap-3">
            {programFilters.map((program) => (
              <Link
                key={program.name}
                href={program.href}
                className="group relative px-4 py-2.5 bg-transparent backdrop-blur-sm border border-[#8A6FA0]/40 hover:border-[#8A6FA0]/60 rounded-lg text-xs font-bold text-white transition-all duration-300 hover:scale-105 flex items-center gap-2.5 overflow-hidden"
                style={{
                  borderColor: `rgba(138, 111, 160, 0.4)`,
                  backgroundColor: "transparent",
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.borderColor = program.accentColor + "80"
                  e.currentTarget.style.boxShadow = `0 10px 25px -5px ${program.accentColor}40`
                  e.currentTarget.style.backgroundColor = `${program.accentColor}15`
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.borderColor = "rgba(138, 111, 160, 0.4)"
                  e.currentTarget.style.boxShadow = ""
                  e.currentTarget.style.backgroundColor = "transparent"
                }}
              >
                <div
                  className="absolute inset-0 rounded-lg blur-sm opacity-0 group-hover:opacity-20 transition-opacity duration-300"
                  style={{
                    background: `linear-gradient(135deg, ${program.accentColor}, ${program.accentColorHover})`,
                  }}
                />
                <div className="relative z-10 flex-shrink-0">
                  {program.logo}
                </div>
                <span className="relative z-10">{program.name}</span>
              </Link>
            ))}
          </div>
        </div>

        {/* Right side - User info and actions */}
        <div className="flex items-center gap-3 md:gap-4">
          {loading ? (
            <div className="text-xs opacity-75">Loading...</div>
          ) : isAuthenticated && user ? (
            <div className="flex items-center gap-3 md:gap-4">
              <div className="hidden md:flex items-center gap-2.5 bg-white/10 backdrop-blur-sm rounded-full px-4 py-2 border border-white/20">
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
              <button
                onClick={logout}
                className="px-4 py-2 bg-white/20 hover:bg-white/30 backdrop-blur-sm rounded-lg text-sm font-medium transition-colors border border-white/20"
              >
                Logout
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-3">
              <Link
                href="/login"
                className="px-4 py-2 bg-white/20 hover:bg-white/30 backdrop-blur-sm rounded-lg text-sm font-medium transition-colors border border-white/20"
              >
                Login
              </Link>
              <Link
                href="/signup"
                className="px-4 py-2 bg-white hover:bg-white/90 text-[#533F67] rounded-lg text-sm font-medium transition-colors shadow-md"
              >
                Sign Up
              </Link>
            </div>
          )}

          <div className="ml-1">
            <ThemeSwitcher />
          </div>
        </div>
      </div>
    </header>
  )
}

