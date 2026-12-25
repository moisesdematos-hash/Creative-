import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  transpilePackages: [
    "@creative/core-schema",
    "@creative/design-system",
    "@creative/card-engine",
    "@creative/renderer",
  ],
};

export default nextConfig;
