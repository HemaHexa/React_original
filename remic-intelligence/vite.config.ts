import path from 'path';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'vite';

const port = Number(process.env.PORT) || 5172;
const basePath = (process.env.BASE_PATH || process.env.VITE_BASE_PATH || '/REMIC/').replace(/\/+|$/, '/');
const apiTarget = process.env.API_URL || 'http://127.0.0.1:8072';
const nginxApiBase = process.env.VITE_API_BASE || process.env.NGINX_API_BASE || '/REMIC/api';
const fundManagerPath = `${basePath}fund-manager`.replace(/\/{2,}/g, '/');

const sharedProxy = {
  // Serve Fund Manager UI under the frontend origin, e.g. /REMIC/fund-manager -> /api/fund-manager
  [fundManagerPath]: {
    target: apiTarget,
    changeOrigin: true,
    rewrite: (requestPath: string) =>
      requestPath.replace(
        new RegExp(`^${fundManagerPath.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`),
        '/api/fund-manager',
      ),
  },
  ...(nginxApiBase.startsWith('/')
    ? {
        [nginxApiBase]: {
          target: apiTarget,
          changeOrigin: true,
          rewrite: (requestPath: string) =>
            requestPath.replace(new RegExp(`^${nginxApiBase}`), '/api'),
        },
      }
    : {}),
  '/api': {
    target: apiTarget,
    changeOrigin: true,
  },
};

export default defineConfig({
  base: basePath,
  plugins: [
    react(),
    tailwindcss(),
    {
      name: 'fund-manager-trailing-slash',
      configureServer(server) {
        server.middlewares.use((req, res, next) => {
          if (req.url === fundManagerPath) {
            res.statusCode = 302;
            res.setHeader('Location', `${fundManagerPath}/`);
            res.end();
            return;
          }
          next();
        });
      },
      configurePreviewServer(server) {
        server.middlewares.use((req, res, next) => {
          if (req.url === fundManagerPath) {
            res.statusCode = 302;
            res.setHeader('Location', `${fundManagerPath}/`);
            res.end();
            return;
          }
          next();
        });
      },
    },
  ],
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
    proxy: sharedProxy,
  },
  preview: {
    port,
    host: '0.0.0.0',
    proxy: sharedProxy,
  },
});
