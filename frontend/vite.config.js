import react from '@vitejs/plugin-react';
import process from 'node:process';
import { defineConfig } from 'vite';

// The Vite dev server proxies /api to the local Spring Boot backend so the
// frontend can use same-origin relative URLs during local development and
// preview. Production builds call the backend directly via VITE_API_URL.
const devProxyTarget = process.env.VITE_DEV_PROXY_TARGET || 'http://localhost:8080';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: devProxyTarget,
        changeOrigin: true,
      },
    },
  },
  preview: {
    port: 4173,
    proxy: {
      '/api': {
        target: devProxyTarget,
        changeOrigin: true,
      },
    },
  },
});
