import type { Metadata, Viewport } from "next"
import { Geist, Geist_Mono } from "next/font/google"
import "./globals.css"
import { ThemeProvider } from "@/components/theme-provider"
import { AuthProvider } from "@/contexts/AuthContext"
import { ActivityTracker } from "@/components/ActivityTracker"
import { Toaster } from "@/components/ui/sonner"
import "@/lib/console-override" // Disable console logging in production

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
    icon: [
      { url: "/favicon-512x512.png", sizes: "512x512", type: "image/png" },
      { url: "/favicon-192x192.png", sizes: "192x192", type: "image/png" },
      { url: "/favicon-96x96.png", sizes: "96x96", type: "image/png" },
      { url: "/favicon-32x32.png", sizes: "32x32", type: "image/png" },
      { url: "/favicon-16x16.png", sizes: "16x16", type: "image/png" },
    ],
    shortcut: "/favicon-96x96.png",
    apple: [
      { url: "/favicon-192x192.png", sizes: "180x180", type: "image/png" },
    ],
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
        url: "/logo.png",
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
    images: ["/logo.png"],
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
        {/* Preload critical resources for landing page */}
        <link
          rel="preload"
          href="/logo.png"
          as="image"
          type="image/png"
          fetchPriority="high"
        />
        {/* Preconnect to external image domains */}
        <link rel="preconnect" href="https://upload.wikimedia.org" />
        <link rel="preconnect" href="https://assets.softr-files.com" />
        <link rel="preconnect" href="https://www.esoc.dev" />
        <link rel="dns-prefetch" href="https://upload.wikimedia.org" />
        <link rel="dns-prefetch" href="https://assets.softr-files.com" />
        <link rel="dns-prefetch" href="https://www.esoc.dev" />
      </head>
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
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
            <Toaster />
            {children}
          </AuthProvider>
        </ThemeProvider>
      </body>
    </html>
  )
}
