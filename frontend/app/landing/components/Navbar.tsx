"use client"

import * as React from "react"
import Link from "next/link"
import Image from "next/image"
import { Button } from "@/components/ui/button"
import {
  Menu,
  X,
  LogOut,
  ChevronDown,
  LayoutDashboard,
  User as UserIcon,
} from "lucide-react"
import { useAuth } from "@/contexts/AuthContext"

export function Navbar() {
  const [isMenuOpen, setIsMenuOpen] = React.useState(false)
  const [isScrolled, setIsScrolled] = React.useState(false)
  const { user, logout } = useAuth()
  const [isProfileOpen, setIsProfileOpen] = React.useState(false)
  const profileRef = React.useRef<HTMLDivElement>(null)

  // Close profile dropdown when clicking outside
  React.useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        profileRef.current &&
        !profileRef.current.contains(event.target as Node)
      ) {
        setIsProfileOpen(false)
      }
    }
    document.addEventListener("mousedown", handleClickOutside)
    return () => document.removeEventListener("mousedown", handleClickOutside)
  }, [])

  // Handle scroll effect
  React.useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 10)
    }
    window.addEventListener("scroll", handleScroll)
    return () => window.removeEventListener("scroll", handleScroll)
  }, [])

  const navLinks = [
    { href: "/landing/organizations", label: "Organizations" },
    { href: "/landing/pricing", label: "Pricing" },
    { href: "/landing/blog", label: "Blog" },
  ]

  return (
    <>
      <nav
        className={`fixed top-4 left-4 right-4 z-50 transition-all duration-500 ease-out ${
          isScrolled ? "top-3" : "top-4"
        }`}
      >
        <div className="max-w-6xl mx-auto">
          <div
            className={`relative backdrop-blur-xl bg-zinc-900/70 border border-zinc-800/50 rounded-2xl shadow-2xl shadow-black/20 transition-all duration-500 ${
              isScrolled
                ? "shadow-xl shadow-black/30"
                : "shadow-2xl shadow-black/20"
            }`}
          >
            <div className="flex items-center justify-between px-6 h-16">
              {/* Logo and Brand */}
              <Link
                href="/"
                className="flex items-center gap-2 group transition-all duration-200 hover:opacity-80 z-10"
              >
                <div className="relative w-14 h-14">
                  <Image
                    src="/Logo_Light.png"
                    alt="OS Atlas Logo"
                    fill
                    className="object-contain"
                    priority
                  />
                </div>
                <span className="text-lg font-black tracking-tighter text-white uppercase group-hover:text-cyan-400 transition-colors">
                  OS Atlas
                </span>
              </Link>

              {/* Desktop Navigation - Centered */}
              <div className="hidden md:flex items-center gap-1 absolute left-1/2 -translate-x-1/2">
                {navLinks.map((link) => (
                  <Link
                    key={link.href}
                    href={link.href}
                    className="px-4 py-2 text-base font-medium text-gray-400 hover:text-white hover:bg-zinc-800/80 rounded-full transition-all duration-300"
                  >
                    {link.label}
                  </Link>
                ))}
              </div>

              {/* Desktop Actions */}
              <div className="hidden md:flex items-center gap-3 z-10">
                {user ? (
                  <div className="relative" ref={profileRef}>
                    <button
                      onClick={() => setIsProfileOpen(!isProfileOpen)}
                      className="flex items-center gap-2 px-3 py-1.5 rounded-xl border border-zinc-800 bg-zinc-900/50 hover:bg-zinc-800 hover:border-zinc-700 transition-all duration-200 group"
                    >
                      <div className="relative w-8 h-8 rounded-full overflow-hidden border border-zinc-700 group-hover:border-cyan-500/50 transition-colors flex items-center justify-center bg-zinc-800">
                        {user.avatar ? (
                          <Image
                            src={user.avatar}
                            alt={user.username}
                            fill
                            className="object-cover"
                          />
                        ) : (
                          <UserIcon className="w-4 h-4 text-zinc-400" />
                        )}
                      </div>
                      <div className="flex flex-col items-start">
                        <span className="text-sm font-bold text-white group-hover:text-cyan-400 transition-colors max-w-[100px] truncate">
                          {user.username}
                        </span>
                      </div>
                      <ChevronDown
                        className={`w-4 h-4 text-zinc-500 group-hover:text-cyan-400 transition-all duration-300 ${isProfileOpen ? "rotate-180" : ""}`}
                      />
                    </button>

                    {/* Desktop Dropdown */}
                    {isProfileOpen && (
                      <div className="absolute right-0 mt-2 w-56 p-2 bg-zinc-900 border border-zinc-800 rounded-2xl shadow-2xl animate-in fade-in zoom-in-95 duration-200 z-50">
                        <Link
                          href={user.isMentor ? "/mentor-portal" : "/dashboard"}
                          onClick={() => setIsProfileOpen(false)}
                          className="flex items-center gap-3 w-full px-4 py-3 text-sm font-medium text-zinc-400 hover:text-white hover:bg-zinc-800 rounded-xl transition-all"
                        >
                          <LayoutDashboard className="w-4 h-4" />
                          Dashboard
                        </Link>
                        <hr className="my-1 border-zinc-800" />
                        <button
                          onClick={() => {
                            setIsProfileOpen(false)
                            logout()
                          }}
                          className="flex items-center gap-3 w-full px-4 py-3 text-sm font-medium text-red-400 hover:text-red-300 hover:bg-red-400/10 rounded-xl transition-all"
                        >
                          <LogOut className="w-4 h-4" />
                          Log Out
                        </button>
                      </div>
                    )}
                  </div>
                ) : (
                  <>
                    <Link href="/login">
                      <Button className="rounded-md bg-zinc-900 border border-zinc-800 text-white hover:bg-zinc-800 hover:border-cyan-500/50 hover:text-cyan-400 transition-all duration-300 font-bold">
                        Sign In
                      </Button>
                    </Link>
                    <Link href="/signup">
                      <Button className="bg-white text-black border border-transparent hover:bg-zinc-900 hover:text-white hover:border-white transition-all duration-300 rounded-md font-bold">
                        Get Started
                      </Button>
                    </Link>
                  </>
                )}
              </div>

              {/* Mobile Menu Button */}
              <div className="flex md:hidden items-center gap-2 z-10">
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => setIsMenuOpen(!isMenuOpen)}
                  className="size-9 hover:bg-zinc-800/50 rounded-lg transition-colors duration-200"
                  aria-label="Toggle menu"
                >
                  {isMenuOpen ? (
                    <X className="size-5 text-white" />
                  ) : (
                    <Menu className="size-5 text-gray-400" />
                  )}
                </Button>
              </div>
            </div>

            {/* Mobile Menu */}
            <div
              className={`md:hidden overflow-hidden transition-all duration-300 ease-in-out ${
                isMenuOpen ? "max-h-96 opacity-100" : "max-h-0 opacity-0"
              }`}
            >
              <div className="px-6 pt-2 pb-6 space-y-2 border-t border-zinc-800/50 mt-2">
                {navLinks.map((link) => (
                  <Link
                    key={link.href}
                    href={link.href}
                    onClick={() => setIsMenuOpen(false)}
                    className="block px-4 py-3 text-base font-medium text-gray-400 hover:text-white hover:bg-zinc-800/50 rounded-lg transition-all duration-200"
                  >
                    {link.label}
                  </Link>
                ))}
                {user ? (
                  <div className="space-y-4">
                    <div className="flex items-center gap-3 px-4 py-3 bg-zinc-800/50 rounded-xl border border-zinc-700/50">
                      <div className="relative w-10 h-10 rounded-full overflow-hidden border border-zinc-600 flex items-center justify-center bg-zinc-800">
                        {user.avatar ? (
                          <Image
                            src={user.avatar}
                            alt={user.username}
                            fill
                            className="object-cover"
                          />
                        ) : (
                          <UserIcon className="w-5 h-5 text-zinc-400" />
                        )}
                      </div>
                      <div className="flex flex-col">
                        <span className="text-sm font-bold text-white">
                          {user.username}
                        </span>
                        <span className="text-xs text-zinc-400 truncate max-w-[150px]">
                          {user.email}
                        </span>
                      </div>
                    </div>
                    <Link
                      href={user.isMentor ? "/mentor-portal" : "/dashboard"}
                      onClick={() => setIsMenuOpen(false)}
                      className="flex items-center gap-3 w-full px-4 py-3 text-base font-bold rounded-md bg-zinc-900 border border-zinc-800 text-white hover:bg-zinc-800 hover:border-cyan-500/50 hover:text-cyan-400 transition-all duration-300"
                    >
                      <LayoutDashboard className="w-5 h-5" />
                      Dashboard
                    </Link>
                    <button
                      onClick={() => {
                        setIsMenuOpen(false)
                        logout()
                      }}
                      className="flex items-center gap-3 w-full px-4 py-3 text-base font-bold text-red-400 hover:text-red-300 hover:bg-red-400/10 border border-red-400/20 rounded-md transition-all duration-300"
                    >
                      <LogOut className="w-5 h-5" />
                      Log Out
                    </button>
                  </div>
                ) : (
                  <>
                    <Link
                      href="/login"
                      onClick={() => setIsMenuOpen(false)}
                      className="block w-full px-4 py-3 text-base font-bold text-center rounded-md bg-zinc-900 border border-zinc-800 text-white hover:bg-zinc-800 hover:border-cyan-500/50 hover:text-cyan-400 transition-all duration-300"
                    >
                      Sign In
                    </Link>
                    <Link
                      href="/signup"
                      onClick={() => setIsMenuOpen(false)}
                      className="block w-full px-4 py-3 mt-2 text-base font-bold text-center bg-white text-black border border-transparent hover:bg-zinc-900 hover:text-white hover:border-white rounded-md transition-all duration-300"
                    >
                      Get Started
                    </Link>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      </nav>
    </>
  )
}
