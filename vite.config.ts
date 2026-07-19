import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { VitePWA } from "vite-plugin-pwa";
export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: "autoUpdate",
      includeAssets: ["icon.svg"],
      manifest: {
        id: "/",
        name: "Fretboard Quest",
        short_name: "FretQuest",
        description: "A local-first personal guitar practice coach",
        lang: "en",
        start_url: "/#home",
        scope: "/",
        theme_color: "#111827",
        background_color: "#08111f",
        display: "standalone",
        orientation: "any",
        prefer_related_applications: false,
        categories: ["education", "music", "games"],
        shortcuts: [
          { name: "Daily Quest", short_name: "Quest", url: "/#home" },
          { name: "Free Practice", short_name: "Practice", url: "/#practice" },
          { name: "Song Practice", short_name: "Songs", url: "/#songs" },
          { name: "Settings", short_name: "Settings", url: "/#settings" },
        ],
        icons: [
          {
            src: "/icon.svg",
            sizes: "any",
            type: "image/svg+xml",
            purpose: "any maskable",
          },
        ],
      },
      workbox: {
        globPatterns: ["**/*.{js,css,html,svg}"],
        navigateFallback: "/index.html",
      },
    }),
  ],
});
