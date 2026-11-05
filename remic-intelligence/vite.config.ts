import path from 'path';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'vite';

const port = Number(process.env.PORT) || 5172;
const basePath = (process.env.BASE_PATH || process.env.VITE_BASE_PATH || '/REMIC/').replace(/\/+|$/, '/');
const apiTarget = process.env.API_URL || 'http://127.0.0.1:8072';
const nginxApiBase = process.env.VITE_API_BASE || process.env.NGINX_API_BASE || '/REMIC/api';

export default defineConfig({
  base: basePath,
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      '@': path.resolve(import.meta.dirname, 'src'),
    },
    dedupe: ['react', 'react-dom'],
  },
  root: path.resolve(import.meta.dirname),
  build: {
    outDir: path.resolve(import.meta.dirname, 'dist/public'),
    emptyOutDir: true,
  },
  server: {
    port,
    host: '0.0.0.0',
    proxy: {
      [nginxApiBase]: {
        target: apiTarget,
        changeOrigin: true,
        rewrite: (requestPath) => requestPath.replace(new RegExp(`^${nginxApiBase}`), '/api'),
      },
      '/api': {
        target: apiTarget,
        changeOrigin: true,
      },
    },
  },
  preview: {
    port,
    host: '0.0.0.0',
    proxy: {
      [nginxApiBase]: {
        target: apiTarget,
        changeOrigin: true,
        rewrite: (requestPath) => requestPath.replace(new RegExp(`^${nginxApiBase}`), '/api'),
      },
      '/api': {
        target: apiTarget,
        changeOrigin: true,
      },
    },
  },
});
