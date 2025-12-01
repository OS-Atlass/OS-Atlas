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
    // Enable image optimization with modern formats (WebP/AVIF)
    formats: ["image/avif", "image/webp"],
    // Optimize images for better performance
    minimumCacheTTL: 60 * 60 * 24 * 7, // 7 days
    // Device sizes for responsive images
    deviceSizes: [640, 750, 828, 1080, 1200, 1920, 2048, 3840],
    imageSizes: [16, 32, 48, 64, 96, 128, 256, 384],
    // Enable image optimization
    dangerouslyAllowSVG: true,
    contentDispositionType: "attachment",
    contentSecurityPolicy: "default-src 'self'; script-src 'none'; sandbox;",
  },
  // Compress output (gzip/brotli)
  compress: true,
  // Enable SWC minification (faster than Terser)
  swcMinify: true,
  // Optimize production builds
  productionBrowserSourceMaps: false,
  // Optimize fonts (preload critical fonts)
  optimizeFonts: true,
  // Remove X-Powered-By header
  poweredByHeader: false,
  // Experimental optimizations
  experimental: {
    optimizePackageImports: [
      "lucide-react",
      "@radix-ui/react-icons",
      "framer-motion",
    ],
  },
  // Note: To disable Turbopack, use the --webpack flag:
  // npm run dev -- --webpack
  // Or configure Turbopack with: turbopack: { ... }
}

export default nextConfig
