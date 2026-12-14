import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  trailingSlash: true, // matches WordPress permalinks (/%postname%/)
  // same-origin path for the mobile PDF viewer (Sanity's CDN refuses cross-origin fetches)
  async rewrites() {
    return [{source: '/api/pdf/:file([a-f0-9]+\\.pdf)', destination: 'https://cdn.sanity.io/files/u4oawmgi/production/:file'}]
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
