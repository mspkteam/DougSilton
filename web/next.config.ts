import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  trailingSlash: true, // matches WordPress permalinks (/%postname%/)
  /* config options here */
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
