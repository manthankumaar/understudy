import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  transpilePackages: [
    "@understudy/domain",
    "@understudy/shared",
    "@understudy/ui",
    "@understudy/automation-core",
  ],
};

export default nextConfig;
