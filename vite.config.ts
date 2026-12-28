import { defineConfig } from 'vitest/config';

// Vite reads the Preact JSX settings from tsconfig.json.
export default defineConfig({
  root: 'web',
  // The security headers do not allow data: fonts, so never inline them.
  build: { assetsInlineLimit: 0, outDir: '../dist', emptyOutDir: true },
  server: { proxy: { '/ws': { target: 'ws://localhost:3000', ws: true } } },
  test: { root: '.', include: ['src/**/*.test.ts', 'test/**/*.test.ts'] },
});
