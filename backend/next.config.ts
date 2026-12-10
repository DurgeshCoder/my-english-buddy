import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Data here is per-learner and changes constantly, so pages and API
  // routes render at request time instead of using Cache Components.
  cacheComponents: false,
  serverExternalPackages: [],
  images: { remotePatterns: [{ protocol: "https", hostname: "ik.imagekit.io" }] },
  turbopack: {
    rules: {
      "*.css": { loaders: ["@tailwindcss/turbopack"], as: "*.css" },
    },
  },
};

export default nextConfig;
