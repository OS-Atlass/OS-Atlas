"use client"

import { motion } from "framer-motion"
import Link from "next/link"
import { Github, Twitter, MessageCircle } from "lucide-react"

export default function Footer() {
  const currentYear = new Date().getFullYear()

  return (
    <footer className="relative border-t border-[#0055AA]/30">
      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8 mb-8">
          {/* Brand */}
          <div className="col-span-1 md:col-span-2">
            <div className="flex items-center space-x-2 mb-4">
              <div className="w-10 h-10 bg-gradient-to-br from-[#002244] to-[#0055AA] rounded-xl flex items-center justify-center shadow-lg border border-[#0055AA]/50">
                <span className="text-white font-bold text-lg">OS</span>
              </div>
              <span className="text-xl font-bold bg-gradient-to-r from-white via-[#0077DD] to-[#0055AA] bg-clip-text text-transparent">
                Open Source Tracker
              </span>
            </div>
            <p className="text-white/70 max-w-md leading-relaxed">
              Your comprehensive platform for exploring and tracking open-source
              mentorship programs. Discover organizations, track deadlines, and
              prepare smarter.
            </p>
          </div>

          {/* Quick Links */}
          <div>
            <h3 className="font-bold text-white mb-4">Quick Links</h3>
            <ul className="space-y-3">
              <li>
                <Link
                  href="/"
                  className="text-white/70 hover:text-[#0077DD] transition-colors font-medium inline-block hover:translate-x-1 transform duration-300"
                >
                  Home
                </Link>
              </li>
              <li>
                <Link
                  href="/programs"
                  className="text-white/70 hover:text-[#0077DD] transition-colors font-medium inline-block hover:translate-x-1 transform duration-300"
                >
                  Programs
                </Link>
              </li>
              <li>
                <Link
                  href="/organizations"
                  className="text-white/70 hover:text-[#0077DD] transition-colors font-medium inline-block hover:translate-x-1 transform duration-300"
                >
                  Organizations
                </Link>
              </li>
              <li>
                <Link
                  href="/docs"
                  className="text-white/70 hover:text-[#0077DD] transition-colors font-medium inline-block hover:translate-x-1 transform duration-300"
                >
                  Docs
                </Link>
              </li>
            </ul>
          </div>

          {/* Social Links */}
          <div>
            <h3 className="font-bold text-white mb-4">Connect</h3>
            <ul className="space-y-3">
              <li>
                <a
                  href="https://github.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group flex items-center space-x-2 text-white/70 hover:text-[#0077DD] transition-colors font-medium"
                >
                  <div className="w-8 h-8 bg-[#000000]/40 backdrop-blur-sm border border-[#0055AA]/30 rounded-lg flex items-center justify-center group-hover:bg-[#0055AA]/20 group-hover:border-[#0077DD] transition-all">
                    <Github className="w-4 h-4 group-hover:text-[#0077DD]" />
                  </div>
                  <span>GitHub</span>
                </a>
              </li>
              <li>
                <a
                  href="https://twitter.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group flex items-center space-x-2 text-white/70 hover:text-[#0077DD] transition-colors font-medium"
                >
                  <div className="w-8 h-8 bg-[#000000]/40 backdrop-blur-sm border border-[#0055AA]/30 rounded-lg flex items-center justify-center group-hover:bg-[#0055AA]/20 group-hover:border-[#0077DD] transition-all">
                    <Twitter className="w-4 h-4 group-hover:text-[#0077DD]" />
                  </div>
                  <span>Twitter</span>
                </a>
              </li>
              <li>
                <a
                  href="https://discord.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group flex items-center space-x-2 text-white/70 hover:text-[#0077DD] transition-colors font-medium"
                >
                  <div className="w-8 h-8 bg-[#000000]/40 backdrop-blur-sm border border-[#0055AA]/30 rounded-lg flex items-center justify-center group-hover:bg-[#0055AA]/20 group-hover:border-[#0077DD] transition-all">
                    <MessageCircle className="w-4 h-4 group-hover:text-[#0077DD]" />
                  </div>
                  <span>Discord</span>
                </a>
              </li>
            </ul>
          </div>
        </div>

        {/* Copyright */}
        <div className="pt-8 border-t border-[#0055AA]/30 text-center">
          <p className="text-white/60 font-medium">© {currentYear} Open Source Tracker. All rights reserved.</p>
        </div>
      </div>
    </footer>
  )
}

