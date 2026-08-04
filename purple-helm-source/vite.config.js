import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  // Relative base so the built site works from any path — a GitHub Pages
  // project page (e.g. username.github.io/purple-helm/), a Cloudflare
  // Pages root domain, or a subfolder on any static host.
  base: "./",
  plugins: [react()],
})
