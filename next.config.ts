import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  // The app used to have one page per tool. Keep old links working.
  redirects() {
    return ["/intel", "/verify", "/defence"].map((source) => ({ source, destination: "/", permanent: false }));
  },
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
