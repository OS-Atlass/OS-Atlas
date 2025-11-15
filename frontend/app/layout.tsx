import type { Metadata, Viewport } from "next"
import { Geist, Geist_Mono } from "next/font/google"
import "./globals.css"
import { ThemeProvider } from "@/components/theme-provider"
import { AuthProvider } from "@/contexts/AuthContext"

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
})

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
})

export const metadata: Metadata = {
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
  openGraph: {
    type: "website",
    locale: "en_US",
    url: "https://osatlas.dev",
    title: "OS Atlas — Open Source Atlas | Explore GSoC, LFX, SoB, ESoC & More",
    description:
      "OS Atlas (Open Source Atlas) — Your comprehensive guide to open-source mentorship programs. Discover organizations, track deadlines, and prepare smarter.",
    siteName: "OS Atlas",
  },
  twitter: {
    card: "summary_large_image",
    title: "OS Atlas — Open Source Atlas | Explore GSoC, LFX, SoB, ESoC & More",
    description:
      "OS Atlas (Open Source Atlas) — Your comprehensive guide to open-source mentorship programs. Discover organizations, track deadlines, and prepare smarter.",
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
    <html lang="en" suppressHydrationWarning className="dark">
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
          <AuthProvider>{children}</AuthProvider>
        </ThemeProvider>
      </body>
    </html>
  )
}
