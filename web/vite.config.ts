import { playwright } from '@vitest/browser-playwright';
import { fileRoutes } from 'filesystem-routing/vite';
import { defineConfig } from 'vitest/config';
import solid from '@solidjs/vite-plugin';

/**
 * Vite and Vitest configuration.
 *
 * Client mode: the Solid plugin generates the entry around `src/App.tsx`
 * (wrapped by `src/Document.tsx`) and `vite build` prerenders a static shell
 * that the Rust server serves later. Tests run in a real headless Chromium so
 * browser font APIs (`FontFace`, `document.fonts`) behave as in production.
 */
export default defineConfig({
  plugins: [
    solid({ start: true, extensions: ['.jsx', '.tsx'], diagnostics: true }),
    fileRoutes({ types: true }),
  ],
  server: {
    port: 5173,
    strictPort: true,
    // Tests read the font fixtures shared with the Rust crates.
    fs: { allow: ['..'] },
    // In development the Rust server answers the API (`pnpm server`).
    proxy: { '/api': 'http://127.0.0.1:3000', '/files': 'http://127.0.0.1:3000' },
  },
  test: {
    globals: false,
    setupFiles: ['./vitest-setup.ts'],
    include: ['src/**/*.test.{ts,tsx}'],
    // Playwright runs the end-to-end specs against the real server.
    exclude: ['e2e/**', 'node_modules/**'],
    browser: {
      enabled: true,
      provider: playwright(),
      headless: true,
      instances: [{ browser: 'chromium' }],
    },
  },
  optimizeDeps: {
    // Loaded with a dynamic import on interaction, so Vite would only find it
    // mid-run and reload, failing the test files already collected.
    include: ['modern-screenshot'],
  },
  build: {
    target: 'esnext',
    assetsInlineLimit: 0,
  },
});
