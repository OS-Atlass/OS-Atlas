"use client"

import * as React from "react"
import Link from "next/link"
import Image from "next/image"
import { Button } from "@/components/ui/button"
import { ThemeSwitcher } from "@/components/theme-switcher"
import { Menu, X } from "lucide-react"
import StarBorder from "@/components/StarBorder"

export function Navbar({ hideSpacer = false }: { hideSpacer?: boolean }) {
    const [isMenuOpen, setIsMenuOpen] = React.useState(false)
    const [isScrolled, setIsScrolled] = React.useState(false)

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
                className={`fixed top-4 left-4 right-4 z-50 transition-all duration-500 ease-out ${isScrolled
                    ? "top-3"
                    : "top-4"
                    }`}
            >
                <div className="max-w-6xl mx-auto">
                    <div
                        className={`relative backdrop-blur-xl bg-zinc-900/70 border border-zinc-800/50 rounded-2xl shadow-2xl shadow-black/20 transition-all duration-500 ${isScrolled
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
                                <Link href="/signup">
                                    <StarBorder
                                        color="#26efff"
                                        speed="3s"
                                        className="rounded-lg"
                                        thickness={2.5}
                                        innerClassName="px-6 py-2 text-sm font-bold rounded-lg bg-white text-black hover:bg-gray-100 transition-colors"
                                    >
                                        Start Free Trial
                                    </StarBorder>
                                </Link>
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
                            className={`md:hidden overflow-hidden transition-all duration-300 ease-in-out ${isMenuOpen ? "max-h-96 opacity-100" : "max-h-0 opacity-0"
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
                                <Link href="/signup" onClick={() => setIsMenuOpen(false)} className="block w-full">
                                    <StarBorder
                                        color="#26efff"
                                        speed="3s"
                                        className="w-full mt-4 rounded-lg"
                                        thickness={2.5}
                                        innerClassName="w-full py-3 text-base font-bold rounded-lg justify-center bg-white text-black"
                                    >
                                        Start Free Trial
                                    </StarBorder>
                                </Link>
                            </div>
                        </div>
                    </div>
                </div>
            </nav>
        </>
    )
}
