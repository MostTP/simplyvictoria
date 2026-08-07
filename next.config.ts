import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  async rewrites() {
    return [
      {
        source: "/api/graphql",
        destination: "https://simplyvictoria1.com/graphql",
      },
    ];
  },
};

export default nextConfig;