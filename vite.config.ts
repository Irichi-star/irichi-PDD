import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  // Относительные пути, чтобы сборка работала и на GitHub Pages (/irichi-PDD/),
  // и на любом другом статическом хостинге.
  base: './',
  plugins: [react()],
  server: {
    port: 5173,
    open: false,
  },
  build: {
    chunkSizeWarningLimit: 2000,
  },
});
