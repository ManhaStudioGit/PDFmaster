import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  // Sign-in only works on the real address, so the old one sends people there.
  redirects: async () => [{
    source: "/:path*",
    has: [{ type: "host", value: "pdfmaster-iota.vercel.app" }],
    destination: "https://manhatools.com/:path*",
    permanent: false,
  }],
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
