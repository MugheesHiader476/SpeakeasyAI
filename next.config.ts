import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  allowedDevOrigins: ["192.168.18.17"],
  experimental: {
    // Next's spawned TypeScript CLI can lose --showConfig output on Node 24.
    // The compiler API path keeps production builds deterministic.
    useTypeScriptCli: false,
  },
};

export default nextConfig;
