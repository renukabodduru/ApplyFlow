import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  images: {
    unoptimized: true,
  },
  outputFileTracingIncludes: {
    "/api/extension/download": ["./extension/**/*"],
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=()",
          },
        ],
      },
    ];
  },
  experimental: {
    ...(process.env.VERCEL
      ? {}
      : { turbopackPluginRuntimeStrategy: "workerThreads" as const }),
    optimizePackageImports: ["lucide-react", "recharts"],
  },
};

export default nextConfig;
