import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "ManhaTools",
    short_name: "ManhaTools",
    description: "All your tools. One platform.",
    start_url: "/",
    display: "standalone",
    background_color: "#f8f9fe",
    theme_color: "#2141e6",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
