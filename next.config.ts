import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  async rewrites() {
    return [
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
