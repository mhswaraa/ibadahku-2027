import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { VitePWA } from "vite-plugin-pwa";

export default defineConfig({
  base: "./",
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
	  registerType: 'autoUpdate',
	  includeAssets: [
		'favicon.ico',
		'favicon.svg',
		'apple-touch-icon.png',
		'icon-192-v2.png',
		'icon-512-v2.png',
	  ],
	  manifest: {
		name: 'IbadahKu 2027 — Spiritual Tracker',
		short_name: 'IbadahKu',
		description:
		  'Aplikasi offline-first untuk monitoring pertumbuhan ibadah, tilawah, doa, dan muhasabah sepanjang 2027.',
		lang: 'id',
		theme_color: '#4b8326',
		background_color: '#f4f7ee',
		display: 'standalone',
		orientation: 'portrait',
		scope: './',
		start_url: './',
		icons: [
		  {
			src: 'icon-192-v2.png',
			sizes: '192x192',
			type: 'image/png',
			purpose: 'any',
		  },
		  {
			src: 'icon-512-v2.png',
			sizes: '512x512',
			type: 'image/png',
			purpose: 'any maskable',
		  },
		],
	  },
	  workbox: {
		globPatterns: ['**/*.{js,css,html,ico,png,svg,woff2}'],
		maximumFileSizeToCacheInBytes: 5 * 1024 * 1024,
		cleanupOutdatedCaches: true,
		clientsClaim: true,
		skipWaiting: true,
	  },
	})
  ],
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          vendor: ["react", "react-dom", "lucide-react"],
          db: ["dexie", "dexie-react-hooks"],
          excel: ["xlsx"],
        },
      },
    },
  },
});
