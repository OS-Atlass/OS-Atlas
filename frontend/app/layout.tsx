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
  title: "Open Source Tracker — Explore GSoC, LFX, C4GT & More",
  description:
    "Personalized dashboard powered by GitHub — discover organizations, track deadlines, and prepare smarter for GSoC, LFX, C4GT, MLH Fellowship, and Outreachy. Join 1,000+ developers tracking open-source opportunities!",
  keywords: [
    "GSoC",
    "Google Summer of Code",
    "LFX",
    "C4GT",
    "MLH Fellowship",
    "Outreachy",
    "open source",
    "mentorship programs",
    "GitHub",
    "open source tracker",
    "GSoCOrganizations.dev",
  ],
  authors: [{ name: "Open Source Tracker" }],
  creator: "Open Source Tracker",
  openGraph: {
    type: "website",
    locale: "en_US",
    url: "https://opensourcetracker.dev",
    title: "Open Source Tracker — Explore GSoC, LFX, C4GT & More",
    description:
      "Personalized dashboard powered by GitHub — discover organizations, track deadlines, and prepare smarter for open-source programs.",
    siteName: "Open Source Tracker",
  },
  twitter: {
    card: "summary_large_image",
    title: "Open Source Tracker — Explore GSoC, LFX, C4GT & More",
    description:
      "Personalized dashboard powered by GitHub — discover organizations, track deadlines, and prepare smarter for open-source programs.",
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
