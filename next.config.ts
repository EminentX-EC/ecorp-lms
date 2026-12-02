import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  experimental: {
    // Bound fully prefetched personal snapshots; ordinary dynamic reads stay fresh.
    staleTimes: { dynamic: 0, static: 30 },
  },
};
export default nextConfig;
