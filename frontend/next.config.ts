import type { NextConfig } from "next"

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "**",
      },
      {
        protocol: "http",
        hostname: "**",
      },
    ],
  },
  // Disable Turbopack temporarily to fix Tailwind CSS v4 import issue
  experimental: {
    turbo: false,
  },
}

export default nextConfig
