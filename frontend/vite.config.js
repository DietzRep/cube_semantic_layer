// frontend/vite.config.js
// Vite build configuration for the React frontend.
// VITE_* env vars from .env are automatically exposed to the browser bundle.
// Layer: frontend / build tooling.

import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  // Read .env from the repo root (one level up from frontend/)
  envDir: '../',
  server: {
    port: 5173,
    open: false,
    proxy: {
      // /api/chat → chat service (port 8001), rewrite to /chat
      // Must be listed before /api so Vite matches the longer prefix first
      '/api/chat': {
        target: 'http://localhost:8001',
        rewrite: (path) => path.replace(/^\/api\/chat/, '/chat'),
      },
      // /api/* → token service (port 8000)
      '/api': 'http://localhost:8000',
    },
  },
});
