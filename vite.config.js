import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Бэкенд SmartOrchard не отдает CORS-заголовки, поэтому запросы к /v1 идут через прокси Vite.
// Цель можно переопределить: VITE_API_TARGET=http://127.0.0.1:9000 npm run dev
const apiTarget = process.env.VITE_API_TARGET || 'http://127.0.0.1:8080';
const apiProxy = { '/v1': { target: apiTarget, changeOrigin: true } };

export default defineConfig({
  plugins: [react()],
  base: './',
  server: { host: '127.0.0.1', port: 5173, strictPort: true, proxy: apiProxy },
  preview: { host: '127.0.0.1', port: 4173, strictPort: true, proxy: apiProxy },
});
