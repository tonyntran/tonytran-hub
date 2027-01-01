import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // /app is a redirect, so a robots meta tag would never be seen.
  headers: async () => [
    { source: "/app", headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }] },
  ],
};

export default nextConfig;
