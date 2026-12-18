import react from '@vitejs/plugin-react';
import { defineConfig, loadEnv, type Plugin } from 'vite';

export default defineConfig(({ mode }) => {
  const apiUrl = loadEnv(mode, import.meta.dirname).VITE_API_URL;
  if (!apiUrl) throw new Error('VITE_API_URL is missing, see .env.example');

  return {
    // GitHub Pages serves the app from /pdf-insight/. Dev uses the same path to catch broken URLs early.
    base: '/pdf-insight/',
    plugins: [react(), contentSecurityPolicy(apiUrl)],
  };
});

/**
 * The page shows text from unknown files, so the browser may load code only from our own origin
 * and send data only to our API. Dev is left out, because hot reload needs inline scripts.
 */
function contentSecurityPolicy(apiUrl: string): Plugin {
  const policy = [
    "default-src 'self'",
    "script-src 'self'",
    "worker-src 'self' blob:",
    `connect-src 'self' ${new URL(apiUrl).origin}`,
    "img-src 'self' data: blob:",
    "style-src 'self'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'none'",
  ].join('; ');

  return {
    name: 'content-security-policy',
    apply: 'build',
    transformIndexHtml: () => [
      {
        tag: 'meta',
        attrs: { 'http-equiv': 'Content-Security-Policy', content: policy },
        injectTo: 'head-prepend',
      },
    ],
  };
}
