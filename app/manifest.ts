import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "CrewHub",
    short_name: "CrewHub",
    description: "CrewHub connects event organizers with paid event volunteers safely.",
    start_url: "/",
    display: "standalone",
    background_color: "#f7f7fc",
    theme_color: "#111111",
    icons: [
      {
        src: "/icon-192.png",
        sizes: "192x192",
        type: "image/png",
      },
      {
        src: "/icon-512.png",
        sizes: "512x512",
        type: "image/png",
      },
    ],
  };
}
