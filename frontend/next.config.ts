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
  // Note: To disable Turbopack, use the --webpack flag:
  // npm run dev -- --webpack
  // Or configure Turbopack with: turbopack: { ... }
}

export default nextConfig
