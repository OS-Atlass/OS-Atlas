"use client"

import Link from "next/link"
import Image from "next/image"
import { Github, Twitter, MessageCircle } from "lucide-react"

export default function GlobalFooter() {
  const currentYear = new Date().getFullYear()

  return (
    <footer className="relative border-t border-border dark:border-[#8A6FA0]/30 mt-auto">
      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 lg:gap-12">
          {/* Brand Section with Connect */}
          <div className="col-span-1">
            <div className="flex items-center space-x-2 mb-4">
              <div className="w-10 h-10 rounded-xl flex items-center justify-center shadow-lg border border-[#8A6FA0]/50 overflow-hidden">
                <Image
                  src="/logo.png"
                  alt="OS Atlas Logo"
                  width={40}
                  height={40}
                  className="w-full h-full object-contain logo-purple-theme"
                  unoptimized
                />
              </div>
              <span className="text-xl font-bold bg-gradient-to-r from-foreground via-[#8A6FA0] to-[#8A6FA0] dark:from-white dark:via-[#B899D6] dark:to-[#8A6FA0] bg-clip-text text-transparent">
                OS Atlas
              </span>
            </div>
            <p className="text-muted-foreground dark:text-white/70 mb-6 leading-relaxed text-sm">
              Open Source Atlas — Your comprehensive platform for exploring and
              tracking open-source mentorship programs. Discover organizations,
              track deadlines, and prepare smarter.
            </p>

            {/* Connect Section */}
            <div className="mt-6">
              <h3 className="font-bold text-foreground dark:text-white mb-4 text-sm">
                Connect
              </h3>
              <ul className="flex flex-wrap gap-3">
                <li>
                  <a
                    href="https://github.com"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group flex items-center space-x-2 text-muted-foreground dark:text-white/70 hover:text-[#8A6FA0] dark:hover:text-[#B899D6] transition-colors font-medium"
                  >
                    <div className="w-8 h-8 bg-muted/50 dark:bg-[#271E37]/40 backdrop-blur-sm border border-border dark:border-[#8A6FA0]/30 rounded-lg flex items-center justify-center group-hover:bg-[#8A6FA0]/10 dark:group-hover:bg-[#8A6FA0]/20 group-hover:border-[#8A6FA0] dark:group-hover:border-[#B899D6] transition-all">
                      <Github className="w-4 h-4 group-hover:text-[#8A6FA0] dark:group-hover:text-[#B899D6]" />
                    </div>
                    <span className="text-sm">GitHub</span>
                  </a>
                </li>
                <li>
                  <a
                    href="https://twitter.com"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group flex items-center space-x-2 text-muted-foreground dark:text-white/70 hover:text-[#8A6FA0] dark:hover:text-[#B899D6] transition-colors font-medium"
                  >
                    <div className="w-8 h-8 bg-muted/50 dark:bg-[#271E37]/40 backdrop-blur-sm border border-border dark:border-[#8A6FA0]/30 rounded-lg flex items-center justify-center group-hover:bg-[#8A6FA0]/10 dark:group-hover:bg-[#8A6FA0]/20 group-hover:border-[#8A6FA0] dark:group-hover:border-[#B899D6] transition-all">
                      <Twitter className="w-4 h-4 group-hover:text-[#8A6FA0] dark:group-hover:text-[#B899D6]" />
                    </div>
                    <span className="text-sm">Twitter</span>
                  </a>
                </li>
                <li>
                  <a
                    href="https://discord.com"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group flex items-center space-x-2 text-muted-foreground dark:text-white/70 hover:text-[#8A6FA0] dark:hover:text-[#B899D6] transition-colors font-medium"
                  >
                    <div className="w-8 h-8 bg-muted/50 dark:bg-[#271E37]/40 backdrop-blur-sm border border-border dark:border-[#8A6FA0]/30 rounded-lg flex items-center justify-center group-hover:bg-[#8A6FA0]/10 dark:group-hover:bg-[#8A6FA0]/20 group-hover:border-[#8A6FA0] dark:group-hover:border-[#B899D6] transition-all">
                      <MessageCircle className="w-4 h-4 group-hover:text-[#8A6FA0] dark:group-hover:text-[#B899D6]" />
                    </div>
                    <span className="text-sm">Discord</span>
                  </a>
                </li>
              </ul>
            </div>
          </div>

          {/* Quick Links */}
          <div>
            <h3 className="font-bold text-foreground dark:text-white mb-4 text-sm">
              Quick Links
            </h3>
            <ul className="space-y-3">
              <li>
                <Link
                  href="/"
                  className="text-muted-foreground dark:text-white/70 hover:text-[#8A6FA0] dark:hover:text-[#B899D6] transition-colors font-medium inline-block hover:translate-x-1 transform duration-300 text-sm"
                >
                  Home
                </Link>
              </li>
              <li>
                <Link
                  href="/programs"
                  className="text-muted-foreground dark:text-white/70 hover:text-[#8A6FA0] dark:hover:text-[#B899D6] transition-colors font-medium inline-block hover:translate-x-1 transform duration-300 text-sm"
                >
                  Programs
                </Link>
              </li>
              <li>
                <Link
                  href="/organizations"
                  className="text-muted-foreground dark:text-white/70 hover:text-[#8A6FA0] dark:hover:text-[#B899D6] transition-colors font-medium inline-block hover:translate-x-1 transform duration-300 text-sm"
                >
                  Organizations
                </Link>
              </li>
              <li>
                <Link
                  href="/docs"
                  className="text-muted-foreground dark:text-white/70 hover:text-[#8A6FA0] dark:hover:text-[#B899D6] transition-colors font-medium inline-block hover:translate-x-1 transform duration-300 text-sm"
                >
                  Docs
                </Link>
              </li>
              <li>
                <Link
                  href="/about-us"
                  className="text-muted-foreground dark:text-white/70 hover:text-[#8A6FA0] dark:hover:text-[#B899D6] transition-colors font-medium inline-block hover:translate-x-1 transform duration-300 text-sm"
                >
                  About Us
                </Link>
              </li>
            </ul>
          </div>

          {/* Policies & Legal */}
          <div>
            <h3 className="font-bold text-foreground dark:text-white mb-4 text-sm">
              Policies & Legal
            </h3>
            <ul className="space-y-3">
              <li>
                <Link
                  href="/privacy-policy"
                  className="text-muted-foreground dark:text-white/70 hover:text-[#8A6FA0] dark:hover:text-[#B899D6] transition-colors font-medium inline-block hover:translate-x-1 transform duration-300 text-sm"
                >
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link
                  href="/terms-and-conditions"
                  className="text-muted-foreground dark:text-white/70 hover:text-[#8A6FA0] dark:hover:text-[#B899D6] transition-colors font-medium inline-block hover:translate-x-1 transform duration-300 text-sm"
                >
                  Terms & Conditions
                </Link>
              </li>
              <li>
                <Link
                  href="/refund-policy"
                  className="text-muted-foreground dark:text-white/70 hover:text-[#8A6FA0] dark:hover:text-[#B899D6] transition-colors font-medium inline-block hover:translate-x-1 transform duration-300 text-sm"
                >
                  Cancellation & Refund Policy
                </Link>
              </li>
              <li>
                <Link
                  href="/shipping-delivery"
                  className="text-muted-foreground dark:text-white/70 hover:text-[#8A6FA0] dark:hover:text-[#B899D6] transition-colors font-medium inline-block hover:translate-x-1 transform duration-300 text-sm"
                >
                  Shipping & Delivery
                </Link>
              </li>
              <li>
                <Link
                  href="/contact-us"
                  className="text-muted-foreground dark:text-white/70 hover:text-[#8A6FA0] dark:hover:text-[#B899D6] transition-colors font-medium inline-block hover:translate-x-1 transform duration-300 text-sm"
                >
                  Contact Us
                </Link>
              </li>
            </ul>
          </div>
        </div>

        {/* Separators */}
        <div className="mt-8 pt-8 border-t border-border dark:border-[#8A6FA0]/30"></div>

        {/* Copyright */}
        <div className="mt-6 text-center">
          <p className="text-muted-foreground dark:text-white/60 font-medium text-sm">
            © {currentYear} OS Atlas. All rights reserved.
          </p>
        </div>
      </div>
    </footer>
  )
}

