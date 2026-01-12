"use client"

import * as React from "react"
import Link from "next/link"
import Image from "next/image"
import { Button } from "@/components/ui/button"
import { ThemeSwitcher } from "@/components/theme-switcher"
import { Menu, X } from "lucide-react"
import { useAuth } from "@/contexts/AuthContext"

export function Navbar() {
  const [isMenuOpen, setIsMenuOpen] = React.useState(false)
  const [isScrolled, setIsScrolled] = React.useState(false)
  const { user } = useAuth()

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
                <ThemeSwitcher />
                {user ? (
                  <Link href={user.isMentor ? "/mentor-portal" : "/dashboard"}>
                    <Button className="rounded-md bg-zinc-900 border border-zinc-800 text-white hover:bg-zinc-800 hover:border-cyan-500/50 hover:text-cyan-400 transition-all duration-300 font-bold">
                      Dashboard
                    </Button>
                  </Link>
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
                <ThemeSwitcher />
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
                  <Link
                    href={user.isMentor ? "/mentor-portal" : "/dashboard"}
                    onClick={() => setIsMenuOpen(false)}
                    className="block w-full px-4 py-3 text-base font-bold text-center rounded-md bg-zinc-900 border border-zinc-800 text-white hover:bg-zinc-800 hover:border-cyan-500/50 hover:text-cyan-400 transition-all duration-300"
                  >
                    Dashboard
                  </Link>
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
