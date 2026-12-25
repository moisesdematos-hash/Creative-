import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  transpilePackages: ["@creative/core-schema", "@creative/design-system"],
};

export default nextConfig;
