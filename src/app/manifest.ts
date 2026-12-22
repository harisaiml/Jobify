import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Jobify",
    short_name: "Jobify",
    description: "Find remote, hybrid, and on-site work that fits your skills.",
    start_url: "/",
    display: "standalone",
    background_color: "#f5f3ee",
    theme_color: "#c4f04d",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
  };
}
