import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  images: {
    unoptimized: true,
  },
  outputFileTracingIncludes: {
    "/api/extension/download": ["./extension/**/*"],
  },
  experimental: {
    ...(process.env.VERCEL
      ? {}
      : { turbopackPluginRuntimeStrategy: "workerThreads" as const }),
    optimizePackageImports: ["lucide-react", "recharts"],
  },
};

export default nextConfig;
