"use client"

import { ReactNode } from "react"

interface AdminLayoutProps {
    children: ReactNode
}

export default function AdminLayout({ children }: AdminLayoutProps) {
    return (
        <div className="relative min-h-screen font-sans">
            {/* Background matching landing page with enhanced depth */}
            <div className="fixed inset-0 bg-[#0F0B18] -z-10" />

            {/* Animated Gradient Orbs */}
            <div className="fixed top-[-10%] left-[-10%] w-[40%] h-[40%] rounded-full bg-[#b026ff]/10 blur-[120px] animate-pulse -z-10" />
            <div className="fixed bottom-[-10%] right-[-10%] w-[40%] h-[40%] rounded-full bg-[#26efff]/10 blur-[120px] animate-pulse delay-1000 -z-10" />
            <div className="fixed top-[40%] left-[40%] w-[30%] h-[30%] rounded-full bg-[#ff26b9]/5 blur-[100px] animate-pulse delay-2000 -z-10" />

            {/* Grid Pattern Overlay */}
            <div
                className="fixed inset-0 bg-[url('/grid.svg')] bg-center [mask-image:linear-gradient(180deg,white,rgba(255,255,255,0))] opacity-10 -z-10"
                style={{ backgroundSize: '50px 50px' }}
            />

            <div className="relative z-0">{children}</div>
        </div>
    )
}
