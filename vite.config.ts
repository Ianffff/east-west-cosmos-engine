import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'node:path';

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, 'src'),
      '@types': path.resolve(__dirname, 'types'),
      'geo-tz/all': path.resolve(__dirname, 'src/ui/geoTzBrowser.ts'),
    },
  },
  build: {
    sourcemap: false,
  },
  esbuild: {
    legalComments: 'eof',
  },
  server: {
    port: 5173,
    strictPort: false,
  },
});
