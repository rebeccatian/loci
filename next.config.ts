import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Six 10 MiB photos plus multipart headers and memory fields.
  experimental: { proxyClientMaxBodySize: 64 * 1024 * 1024 },
  async rewrites() {
    return [
      {
        // Keep the collection endpoint slashless because Django's POST route
        // is defined as /api/scrapbooks.
        source: "/api/scrapbooks",
        destination: process.env.DJANGO_API_URL + "/api/scrapbooks",
      },
      {
        // path* matches zero or more additional path segments
        source: "/api/scrapbooks/:path*",
        destination: `${process.env.DJANGO_API_URL}/api/scrapbooks/:path*`,
      },
      {
        source: "/api/csrf",
        destination: `${process.env.DJANGO_API_URL}/api/csrf`,
      },
    ];
  },
};

export default nextConfig;
