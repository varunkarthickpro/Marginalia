import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// https://vite.dev/config/
export default defineConfig({
  // GitHub Pages serves the app from /<repo>/ — the deploy workflow sets VITE_BASE.
  base: process.env.VITE_BASE || '/',
  plugins: [react()],
  server: {
    // In "server" mode (npm run dev:full) the app calls /api, which Vite forwards
    // to the Express API — same origin, so the session cookie just works.
    proxy: {
      '/api': { target: process.env.API_PROXY_TARGET || 'http://localhost:4000', changeOrigin: true },
    },
  },
});
