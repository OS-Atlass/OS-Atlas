import type { Metadata, Viewport } from "next"
import { Geist, Geist_Mono, Montserrat } from "next/font/google"
import "./globals.css"
import { ThemeProvider } from "@/components/theme-provider"
import { AuthProvider } from "@/contexts/AuthContext"
import { ActivityTracker } from "@/components/ActivityTracker"
import { Toaster } from "@/components/ui/sonner"
import "@/lib/console-override" // Disable console logging in production

import SessionFeedbackModal from "@/components/shared/SessionFeedbackModal"

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
  display: "swap", // Optimize font loading
  preload: true,
})

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
  display: "swap", // Optimize font loading
  preload: true,
})

const montserrat = Montserrat({
  variable: "--font-montserrat",
  subsets: ["latin"],
  display: "swap",
  preload: true,
})

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_URL || "https://osatlas.tech"),
  title: "OS Atlas — Open Source Atlas | Explore GSoC, LFX, SoB, ESoC & More",
  description:
    "OS Atlas (Open Source Atlas) — Your comprehensive guide to open-source mentorship programs. Discover organizations, track deadlines, and prepare smarter for GSoC, LFX, Summer of Bitcoin, ESoC, and more. Join developers tracking open-source opportunities!",
  keywords: [
    "GSoC",
    "Google Summer of Code",
    "LFX",
    "SoB",
    "Summer of Bitcoin",
    "ESoC",
    "open source",
    "mentorship programs",
    "OS Atlas",
    "Open Source Atlas",
    "open source tracker",
  ],
  authors: [{ name: "OS Atlas" }],
  creator: "OS Atlas",
  icons: {
    icon: "/Logo_Light.png",
    shortcut: "/Logo_Light.png",
    apple: "/Logo_Light.png",
  },
  manifest: "/site.webmanifest",
  openGraph: {
    type: "website",
    locale: "en_US",
    url: "https://osatlas.dev",
    title: "OS Atlas — Open Source Atlas | Explore GSoC, LFX, SoB, ESoC & More",
    description:
      "OS Atlas (Open Source Atlas) — Your comprehensive guide to open-source mentorship programs. Discover organizations, track deadlines, and prepare smarter.",
    siteName: "OS Atlas",
    images: [
      {
        url: "/Logo_Light.png",
        width: 512,
        height: 512,
        alt: "OS Atlas Logo",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "OS Atlas — Open Source Atlas | Explore GSoC, LFX, SoB, ESoC & More",
    description:
      "OS Atlas (Open Source Atlas) — Your comprehensive guide to open-source mentorship programs. Discover organizations, track deadlines, and prepare smarter.",
    images: ["/Logo_Light.png"],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
}

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        {/* Preconnect to external image domains */}
        <link rel="preconnect" href="https://upload.wikimedia.org" />
        <link rel="preconnect" href="https://assets.softr-files.com" />
        <link rel="preconnect" href="https://www.esoc.dev" />
        <link rel="dns-prefetch" href="https://upload.wikimedia.org" />
        <link rel="dns-prefetch" href="https://assets.softr-files.com" />
        <link rel="dns-prefetch" href="https://www.esoc.dev" />
      </head>
      <body
        className={`${geistSans.variable} ${geistMono.variable} ${montserrat.variable} font-sans antialiased`}
        suppressHydrationWarning
      >
        <ThemeProvider
          attribute="class"
          defaultTheme="dark"
          enableSystem={false}
          disableTransitionOnChange
          storageKey="theme-preference"
        >
          <AuthProvider>
            <ActivityTracker />
            <SessionFeedbackModal />
            <Toaster />
            {children}
          </AuthProvider>
        </ThemeProvider>
      </body>
    </html>
  )
}
