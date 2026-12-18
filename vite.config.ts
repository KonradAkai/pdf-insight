import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  // GitHub Pages serves the app from /pdf-insight/. Dev uses the same path to catch broken URLs early.
  base: '/pdf-insight/',
  plugins: [react()],
});
