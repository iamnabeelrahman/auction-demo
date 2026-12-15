import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  images: {
    // All artwork ships with the app (locally generated SVG artifacts), so no remote hosts are needed.
    unoptimized: true,
  },
};

export default nextConfig;
