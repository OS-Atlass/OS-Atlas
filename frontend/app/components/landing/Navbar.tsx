"use client"

import { useState, useEffect } from "react"
import { motion } from "framer-motion"
import { Menu, X, LogOut } from "lucide-react"
import Link from "next/link"
import Image from "next/image"
import { useAuth } from "@/contexts/AuthContext"

export default function Navbar() {
  const { user, isAuthenticated, logout, loading } = useAuth()
  const [isScrolled, setIsScrolled] = useState(false)
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false)

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 20)
    }
    window.addEventListener("scroll", handleScroll)
    return () => window.removeEventListener("scroll", handleScroll)
  }, [])

  return (
    <motion.nav
      initial={{ y: -100 }}
      animate={{ y: 0 }}
      className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
        isScrolled
          ? "bg-[#271E37]/40 backdrop-blur-xl shadow-xl border-b border-[#8A6FA0]/30"
          : "bg-transparent"
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo */}
          <Link href="/" className="flex items-center space-x-2 group">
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
                unoptimized
              />
            </motion.div>
            <span className="text-xl font-bold bg-gradient-to-r from-white via-[#B899D6] to-[#8A6FA0] bg-clip-text text-transparent group-hover:from-[#B899D6] group-hover:via-white group-hover:to-[#B899D6] transition-all duration-300">
              OS Atlas
            </span>
          </Link>

          {/* Desktop Menu */}
          <div className="hidden md:flex items-center space-x-6">
            <Link
              href="/"
              className="text-white/80 hover:text-[#B899D6] transition-colors font-medium relative group"
            >
              Home
              <span className="absolute bottom-0 left-0 w-0 h-0.5 bg-gradient-to-r from-[#8A6FA0] to-[#B899D6] group-hover:w-full transition-all duration-300" />
            </Link>
            <Link
              href="/organizations"
              className="text-white/80 hover:text-[#B899D6] transition-colors font-medium relative group"
            >
              Organizations
              <span className="absolute bottom-0 left-0 w-0 h-0.5 bg-gradient-to-r from-[#8A6FA0] to-[#B899D6] group-hover:w-full transition-all duration-300" />
            </Link>
            <Link
              href="/timeline"
              className="text-white/80 hover:text-[#B899D6] transition-colors font-medium relative group"
            >
              Timeline
              <span className="absolute bottom-0 left-0 w-0 h-0.5 bg-gradient-to-r from-[#8A6FA0] to-[#B899D6] group-hover:w-full transition-all duration-300" />
            </Link>
            <Link
              href="/programs/compare"
              className="text-white/80 hover:text-[#B899D6] transition-colors font-medium relative group"
            >
              Programs
              <span className="absolute bottom-0 left-0 w-0 h-0.5 bg-gradient-to-r from-[#8A6FA0] to-[#B899D6] group-hover:w-full transition-all duration-300" />
            </Link>
            <Link
              href="/statistics"
              className="text-white/80 hover:text-[#B899D6] transition-colors font-medium relative group"
            >
              Statistics
              <span className="absolute bottom-0 left-0 w-0 h-0.5 bg-gradient-to-r from-[#8A6FA0] to-[#B899D6] group-hover:w-full transition-all duration-300" />
            </Link>
            <Link
              href="/showcase"
              className="text-white/80 hover:text-[#B899D6] transition-colors font-medium relative group"
            >
              Showcase
              <span className="absolute bottom-0 left-0 w-0 h-0.5 bg-gradient-to-r from-[#8A6FA0] to-[#B899D6] group-hover:w-full transition-all duration-300" />
            </Link>
            <Link
              href="/wishlist"
              className="text-white/80 hover:text-[#B899D6] transition-colors font-medium relative group"
            >
              Wishlist
              <span className="absolute bottom-0 left-0 w-0 h-0.5 bg-gradient-to-r from-[#8A6FA0] to-[#B899D6] group-hover:w-full transition-all duration-300" />
            </Link>
            <Link
              href="/settings/alerts"
              className="text-white/80 hover:text-[#B899D6] transition-colors font-medium relative group"
            >
              Alerts
              <span className="absolute bottom-0 left-0 w-0 h-0.5 bg-gradient-to-r from-[#8A6FA0] to-[#B899D6] group-hover:w-full transition-all duration-300" />
            </Link>
            {loading ? (
              <div className="px-4 py-2 text-white/60 text-sm">Loading...</div>
            ) : isAuthenticated && user ? (
              <div className="flex items-center gap-3">
                {/* User info */}
                <div className="flex items-center gap-2 bg-white/10 rounded-full px-3 py-1.5 backdrop-blur-sm border border-[#8A6FA0]/30">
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
                  <span className="text-sm font-medium text-white">
                    {user.username}
                  </span>
                </div>
                {/* Logout button */}
                <motion.div
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                >
                  <button
                    onClick={logout}
                    className="px-4 py-2 bg-gradient-to-r from-[#533F67] via-[#8A6FA0] to-[#533F67] bg-[length:200%_auto] text-white rounded-xl hover:bg-[position:100%_0] transition-all duration-500 shadow-lg hover:shadow-xl font-semibold border border-[#8A6FA0]/50 backdrop-blur-sm flex items-center gap-2"
                  >
                    <LogOut className="w-4 h-4" />
                    Logout
                  </button>
                </motion.div>
              </div>
            ) : (
              <>
                <Link
                  href="/login"
                  className="px-4 py-2 text-white/80 hover:text-[#B899D6] transition-colors font-semibold"
                >
                  Login
                </Link>
                <motion.div
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                >
                  <Link
                    href="/signup"
                    className="px-6 py-2.5 bg-gradient-to-r from-[#533F67] via-[#8A6FA0] to-[#533F67] bg-[length:200%_auto] text-white rounded-xl hover:bg-[position:100%_0] transition-all duration-500 shadow-lg hover:shadow-xl font-semibold border border-[#8A6FA0]/50 backdrop-blur-sm"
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
            className="md:hidden p-2 text-white"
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
            className="md:hidden py-4 space-y-4 border-t border-[#8A6FA0]/30"
          >
            <Link
              href="/"
              className="block text-white/80 hover:text-[#B899D6] transition-colors"
              onClick={() => setIsMobileMenuOpen(false)}
            >
              Home
            </Link>
            <Link
              href="/organizations"
              className="block text-white/80 hover:text-[#B899D6] transition-colors"
              onClick={() => setIsMobileMenuOpen(false)}
            >
              Organizations
            </Link>
            <Link
              href="/timeline"
              className="block text-white/80 hover:text-[#B899D6] transition-colors"
              onClick={() => setIsMobileMenuOpen(false)}
            >
              Timeline
            </Link>
            <Link
              href="/programs/compare"
              className="block text-white/80 hover:text-[#B899D6] transition-colors"
              onClick={() => setIsMobileMenuOpen(false)}
            >
              Programs
            </Link>
            <Link
              href="/statistics"
              className="block text-white/80 hover:text-[#B899D6] transition-colors"
              onClick={() => setIsMobileMenuOpen(false)}
            >
              Statistics
            </Link>
            <Link
              href="/showcase"
              className="block text-white/80 hover:text-[#B899D6] transition-colors"
              onClick={() => setIsMobileMenuOpen(false)}
            >
              Showcase
            </Link>
            <Link
              href="/wishlist"
              className="block text-white/80 hover:text-[#B899D6] transition-colors"
              onClick={() => setIsMobileMenuOpen(false)}
            >
              Wishlist
            </Link>
            <Link
              href="/settings/alerts"
              className="block text-white/80 hover:text-[#B899D6] transition-colors"
              onClick={() => setIsMobileMenuOpen(false)}
            >
              Alerts
            </Link>
            {loading ? (
              <div className="px-4 py-2 text-white/60 text-sm text-center">
                Loading...
              </div>
            ) : isAuthenticated && user ? (
              <>
                <div className="flex items-center gap-2 bg-white/10 rounded-lg px-4 py-2 backdrop-blur-sm border border-[#8A6FA0]/30">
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
                  <span className="text-sm font-medium text-white">
                    {user.username}
                  </span>
                </div>
                <button
                  onClick={() => {
                    logout()
                    setIsMobileMenuOpen(false)
                  }}
                  className="block w-full text-center px-4 py-2 bg-gradient-to-r from-[#533F67] to-[#8A6FA0] text-white rounded-lg hover:from-[#8A6FA0] hover:to-[#533F67] transition-all font-medium border border-[#8A6FA0]/50 backdrop-blur-sm flex items-center justify-center gap-2"
                >
                  <LogOut className="w-4 h-4" />
                  Logout
                </button>
              </>
            ) : (
              <>
                <Link
                  href="/login"
                  className="block px-4 py-2 text-white/80 hover:text-blue-300 transition-colors font-medium text-center"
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
