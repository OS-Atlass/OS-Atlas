"use client"

import Link from "next/link"
import { Mail, Instagram } from "lucide-react"

export default function ComingSoonFooter() {
    const currentYear = new Date().getFullYear()

    const socialLinks = [
        { icon: Instagram, href: "https://www.instagram.com/osatlas.tech?igsh=MXhpdmM3dXh5MmZ0", label: "Instagram" },
        { icon: Mail, href: "mailto:osatlasdev@gmail.com", label: "Email" },
    ]

    return (
        <footer className="relative z-20 w-full border-t border-white/10 bg-black/20 backdrop-blur-sm mt-auto snap-start shrink-0">
            <div className="max-w-7xl mx-auto px-4 py-12">
                <div className="flex flex-col md:flex-row justify-between items-center gap-8">
                    {/* Brand & Copyright */}
                    <div className="text-center md:text-left">
                        <h3 className="text-xl font-light tracking-widest text-white mb-2">OS ATLAS</h3>
                        <p className="text-gray-400 text-sm">
                            © {currentYear} OS Atlas. All rights reserved.
                        </p>
                    </div>

                    {/* Social Links */}
                    <div className="flex items-center gap-6">
                        {socialLinks.map((social, index) => (
                            <Link
                                key={index}
                                href={social.href}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-gray-400 hover:text-white transition-colors duration-300 transform hover:scale-110"
                                aria-label={social.label}
                            >
                                <social.icon className="w-5 h-5" />
                            </Link>
                        ))}
                    </div>

                    {/* Legal Links */}
                    <div className="flex items-center gap-6 text-sm text-gray-400">
                        <Link href="/privacy-policy" className="hover:text-white transition-colors duration-300">
                            Privacy Policy
                        </Link>
                        <Link href="/terms-and-conditions" className="hover:text-white transition-colors duration-300">
                            Terms of Service
                        </Link>
                    </div>
                </div>
            </div>
        </footer>
    )
}
