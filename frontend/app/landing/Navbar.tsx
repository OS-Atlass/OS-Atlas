"use client"

import { useState, useEffect } from "react"
import { motion } from "framer-motion"
import { Menu, X, LogOut } from "lucide-react"
import Link from "next/link"
import Image from "next/image"
import { useAuth } from "@/contexts/AuthContext"

export default function Navbar() {
  const { user, isAuthenticated, loading, logout } = useAuth()
  const [isScrolled, setIsScrolled] = useState(false)
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false)

  useEffect(() => {
    let ticking = false
    const handleScroll = () => {
      if (!ticking) {
        window.requestAnimationFrame(() => {
          setIsScrolled(window.scrollY > 20)
          ticking = false
        })
        ticking = true
      }
    }
    window.addEventListener("scroll", handleScroll, { passive: true })
    return () => window.removeEventListener("scroll", handleScroll)
  }, [])

  return (
    <motion.nav
      initial={{ y: -100 }}
      animate={{ y: 0 }}
      className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
        isScrolled
          ? "bg-background/80 dark:bg-[#271E37]/40 backdrop-blur-xl shadow-xl border-b border-border dark:border-[#8A6FA0]/30"
          : "bg-transparent"
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="relative flex items-center justify-between h-16">
          {/* Logo */}
          <Link href="/" className="flex items-center space-x-2 group z-10">
            <motion.div
              whileHover={{ scale: 1.1, rotate: 5 }}
              className="w-10 h-10 rounded-xl flex items-center justify-center shadow-lg group-hover:shadow-xl transition-shadow overflow-hidden"
            >
              <Image
                src="/logo.png"
                alt="OS Atlas Logo"
                width={40}
                height={40}
                className="w-full h-full object-contain logo-purple-theme"
                priority
                fetchPriority="high"
                quality={90}
              />
            </motion.div>
            <span className="text-lg sm:text-xl font-bold bg-gradient-to-r from-foreground via-[#B899D6] to-[#8A6FA0] dark:from-white dark:via-[#B899D6] dark:to-[#8A6FA0] bg-clip-text text-transparent group-hover:from-[#B899D6] group-hover:via-foreground group-hover:to-[#B899D6] dark:group-hover:from-[#B899D6] dark:group-hover:via-white dark:group-hover:to-[#B899D6] transition-all duration-300">
              OS Atlas
            </span>
          </Link>

          {/* Desktop Navigation - Centered */}
          <div className="hidden md:flex items-center space-x-6 absolute left-1/2 transform -translate-x-1/2">
            <Link
              href="/landing"
              className="text-foreground/80 dark:text-white/80 hover:text-[#8A6FA0] dark:hover:text-[#B899D6] transition-colors font-medium relative group"
            >
              Home
              <span className="absolute bottom-0 left-0 w-0 h-0.5 bg-gradient-to-r from-[#8A6FA0] to-[#B899D6] group-hover:w-full transition-all duration-300" />
            </Link>
            <Link
              href="/organizations"
              className="text-foreground/80 dark:text-white/80 hover:text-[#8A6FA0] dark:hover:text-[#B899D6] transition-colors font-medium relative group"
            >
              Organizations
              <span className="absolute bottom-0 left-0 w-0 h-0.5 bg-gradient-to-r from-[#8A6FA0] to-[#B899D6] group-hover:w-full transition-all duration-300" />
            </Link>
            <Link
              href="/timeline"
              className="text-foreground/80 dark:text-white/80 hover:text-[#8A6FA0] dark:hover:text-[#B899D6] transition-colors font-medium relative group"
            >
              Timeline
              <span className="absolute bottom-0 left-0 w-0 h-0.5 bg-gradient-to-r from-[#8A6FA0] to-[#B899D6] group-hover:w-full transition-all duration-300" />
            </Link>
            <Link
              href="/programs"
              className="text-foreground/80 dark:text-white/80 hover:text-[#8A6FA0] dark:hover:text-[#B899D6] transition-colors font-medium relative group"
            >
              Programs
              <span className="absolute bottom-0 left-0 w-0 h-0.5 bg-gradient-to-r from-[#8A6FA0] to-[#B899D6] group-hover:w-full transition-all duration-300" />
            </Link>
          </div>

          {/* Desktop Auth Section */}
          <div className="hidden md:flex items-center gap-3 z-10">
            {loading ? (
              <div className="px-4 py-2 text-foreground/60 dark:text-white/60 text-sm">
                Loading...
              </div>
            ) : isAuthenticated && user ? (
              <div className="flex items-center gap-3">
                {/* User info */}
                <div className="flex items-center gap-2 bg-muted/50 dark:bg-white/10 rounded-full px-3 py-1.5 backdrop-blur-sm border border-border dark:border-[#8A6FA0]/30">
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
                  <span className="text-sm font-medium text-foreground dark:text-white">
                    {user.username}
                  </span>
                </div>
                {/* Dashboard link */}
                <motion.div
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                >
                  <Link
                    href="/dashboard"
                    className="px-3 sm:px-4 py-1.5 sm:py-2 bg-gradient-to-r from-[#533F67] via-[#8A6FA0] to-[#533F67] bg-[length:200%_auto] text-white rounded-lg sm:rounded-xl hover:bg-[position:100%_0] transition-all duration-500 shadow-lg hover:shadow-xl text-xs sm:text-sm font-semibold border border-[#8A6FA0]/50 backdrop-blur-sm"
                  >
                    Dashboard
                  </Link>
                </motion.div>
                {/* Logout button */}
                <motion.div
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                >
                  <button
                    onClick={logout}
                    className="p-2.5 bg-white/10 hover:bg-white/20 backdrop-blur-sm rounded-xl text-white transition-all duration-300 shadow-lg hover:shadow-xl border border-white/20 hover:border-white/30"
                    aria-label="Logout"
                  >
                    <LogOut className="w-5 h-5" />
                  </button>
                </motion.div>
              </div>
            ) : (
              <>
                <Link
                  href="/login"
                  className="px-4 py-2 text-foreground/80 dark:text-white/80 hover:text-[#8A6FA0] dark:hover:text-[#B899D6] transition-colors font-semibold"
                >
                  Login
                </Link>
                <motion.div
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                >
                  <Link
                    href="/signup"
                    className="px-4 sm:px-6 py-2 sm:py-2.5 bg-gradient-to-r from-[#533F67] via-[#8A6FA0] to-[#533F67] bg-[length:200%_auto] text-white rounded-lg sm:rounded-xl hover:bg-[position:100%_0] transition-all duration-500 shadow-lg hover:shadow-xl text-xs sm:text-sm font-semibold border border-[#8A6FA0]/50 backdrop-blur-sm"
                  >
                    Sign Up
                  </Link>
                </motion.div>
              </>
            )}
          </div>

          {/* Mobile Menu Button */}
          <button
            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
            className="md:hidden p-2 text-foreground dark:text-white z-10"
          >
            {isMobileMenuOpen ? (
              <X className="w-6 h-6" />
            ) : (
              <Menu className="w-6 h-6" />
            )}
          </button>
        </div>

        {/* Mobile Menu */}
        {isMobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="md:hidden py-4 space-y-4 border-t border-border dark:border-[#8A6FA0]/30"
          >
            <Link
              href="/landing"
              className="block text-foreground/80 dark:text-white/80 hover:text-[#8A6FA0] dark:hover:text-[#B899D6] transition-colors"
              onClick={() => setIsMobileMenuOpen(false)}
            >
              Home
            </Link>
            <Link
              href="/organizations"
              className="block text-foreground/80 dark:text-white/80 hover:text-[#8A6FA0] dark:hover:text-[#B899D6] transition-colors"
              onClick={() => setIsMobileMenuOpen(false)}
            >
              Organizations
            </Link>
            <Link
              href="/timeline"
              className="block text-foreground/80 dark:text-white/80 hover:text-[#8A6FA0] dark:hover:text-[#B899D6] transition-colors"
              onClick={() => setIsMobileMenuOpen(false)}
            >
              Timeline
            </Link>
            <Link
              href="/programs"
              className="block text-foreground/80 dark:text-white/80 hover:text-[#8A6FA0] dark:hover:text-[#B899D6] transition-colors"
              onClick={() => setIsMobileMenuOpen(false)}
            >
              Programs
            </Link>
            {loading ? (
              <div className="px-4 py-2 text-foreground/60 dark:text-white/60 text-sm text-center">
                Loading...
              </div>
            ) : isAuthenticated && user ? (
              <>
                <div className="flex items-center gap-2 bg-muted/50 dark:bg-white/10 rounded-lg px-4 py-2 backdrop-blur-sm border border-border dark:border-[#8A6FA0]/30">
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
                  <span className="text-sm font-medium text-foreground dark:text-white">
                    {user.username}
                  </span>
                </div>
                <Link
                  href="/dashboard"
                  className="block w-full text-center px-4 py-2 bg-gradient-to-r from-[#533F67] to-[#8A6FA0] text-white rounded-lg hover:from-[#8A6FA0] hover:to-[#533F67] transition-all font-medium border border-[#8A6FA0]/50 backdrop-blur-sm"
                  onClick={() => setIsMobileMenuOpen(false)}
                >
                  Dashboard
                </Link>
                <button
                  onClick={() => {
                    setIsMobileMenuOpen(false)
                    logout()
                  }}
                  className="flex items-center justify-center gap-2 w-full px-4 py-2 bg-white/10 hover:bg-white/20 backdrop-blur-sm rounded-lg text-white transition-all font-medium border border-white/20 hover:border-white/30"
                  aria-label="Logout"
                >
                  <LogOut className="w-5 h-5" />
                  <span>Logout</span>
                </button>
              </>
            ) : (
              <>
                <Link
                  href="/login"
                  className="block px-4 py-2 text-foreground/80 dark:text-white/80 hover:text-[#8A6FA0] dark:hover:text-[#B899D6] transition-colors font-medium text-center"
                  onClick={() => setIsMobileMenuOpen(false)}
                >
                  Login
                </Link>
                <Link
                  href="/signup"
                  className="block w-full text-center px-4 py-2 bg-gradient-to-r from-[#533F67] to-[#8A6FA0] text-white rounded-lg hover:from-[#8A6FA0] hover:to-[#533F67] transition-all font-medium border border-[#8A6FA0]/50 backdrop-blur-sm"
                  onClick={() => setIsMobileMenuOpen(false)}
                >
                  Sign Up
                </Link>
              </>
            )}
          </motion.div>
        )}
      </div>
    </motion.nav>
  )
}
