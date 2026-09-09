import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  transpilePackages: [
    "@understudy/domain",
    "@understudy/shared",
    "@understudy/ui",
    "@understudy/automation-core",
  ],
  allowedDevOrigins: ["127.0.0.1", "localhost"],
};

export default nextConfig;
