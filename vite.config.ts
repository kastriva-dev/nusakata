import path from "path"
import react from "@vitejs/plugin-react"
import { defineConfig } from "vite"
import gameBuildOutput from "./scripts/build-output"
import pwaPrecache from "./scripts/pwa-precache"

// https://vite.dev/config/
export default defineConfig({
  base: './',
  plugins: [react(), pwaPrecache(), gameBuildOutput()],
  server: {
    port: 3000,
  },
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
});
