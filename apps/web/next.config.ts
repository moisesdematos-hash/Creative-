import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  transpilePackages: [
    "@creative/core-schema",
    "@creative/design-system",
    "@creative/card-engine",
    "@creative/renderer",
    "@creative/ai-orchestrator",
    "@creative/ai-gateway",
    "@creative/billing-core",
    "@creative/security",
    "@creative/import-engine",
  ],
};

export default nextConfig;
