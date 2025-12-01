import type { Metadata } from "next"
import PublicLayout from "@/components/PublicLayout"

export const metadata: Metadata = {
  title: "Organizations | OS Atlas",
  description:
    "Explore open source organizations participating in GSoC, LFX, SoB, ESoC and more. Filter by program, technology, category and find the perfect organization for your mentorship journey.",
  openGraph: {
    title: "Organizations | OS Atlas",
    description:
      "Explore open source organizations participating in GSoC, LFX, SoB, ESoC and more.",
    type: "website",
  },
  robots: {
    index: true,
    follow: true,
  },
}

export default function OrganizationsLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <>
      {/* Preload program logos for instant display - Critical for LCP */}
      <link
        rel="preload"
        href="https://upload.wikimedia.org/wikipedia/commons/thumb/7/7c/Google_Summer_of_Code_sun_logo_2022.svg/1200px-Google_Summer_of_Code_sun_logo_2022.svg.png"
        as="image"
        type="image/png"
        fetchPriority="high"
        crossOrigin="anonymous"
      />
      <link
        rel="preload"
        href="https://upload.wikimedia.org/wikipedia/commons/thumb/f/fd/Linux_Foundation_logo_2013.svg/1200px-Linux_Foundation_logo_2013.svg.png"
        as="image"
        type="image/png"
        fetchPriority="high"
        crossOrigin="anonymous"
      />
      <link
        rel="preload"
        href="https://assets.softr-files.com/applications/5abf9a13-d06f-44d6-b50c-187328a34a81/assets/c44fe3ae-957b-45e6-b30f-37986cc291f3.png"
        as="image"
        type="image/png"
        fetchPriority="high"
        crossOrigin="anonymous"
      />
      <link
        rel="preload"
        href="https://www.esoc.dev/logo.png"
        as="image"
        type="image/png"
        fetchPriority="high"
        crossOrigin="anonymous"
      />
      {/* DNS prefetch for external image domains */}
      <link rel="dns-prefetch" href="https://upload.wikimedia.org" />
      <link rel="dns-prefetch" href="https://assets.softr-files.com" />
      <link rel="dns-prefetch" href="https://www.esoc.dev" />
      <PublicLayout>{children}</PublicLayout>
    </>
  )
}
