import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Page photos are shrunk in the browser first; this leaves room for up to 4 pages per scan.
  experimental: { serverActions: { bodySizeLimit: "4mb" } },
};

export default nextConfig;
