import type { NextConfig } from "next";

const demoMode = process.env.NEXT_PUBLIC_DEMO_MODE === "true";
const apiOrigin = (process.env.API_PROXY_URL?.trim()
  || (demoMode ? "http://127.0.0.1:8200" : "http://127.0.0.1:8000")).replace(/\/+$/, "");

const nextConfig: NextConfig = {
  output: process.env.BUILD_STANDALONE === "true" ? "standalone" : undefined,
  distDir: demoMode ? ".next-demo" : ".next",
  devIndicators: false,
  async rewrites() {
    return [{ source: "/api/:path*", destination: `${apiOrigin}/:path*` }];
  },
};
export default nextConfig;
