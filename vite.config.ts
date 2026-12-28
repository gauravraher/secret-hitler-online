import { defineConfig } from 'vitest/config';

// Vite reads the Preact JSX settings from tsconfig.json.
export default defineConfig({
  root: 'web',
  // The security headers do not allow data: fonts, so never inline them.
  build: {
    assetsInlineLimit: 0,
    outDir: '../dist',
    emptyOutDir: true,
    rolldownOptions: { input: ['web/index.html', 'web/how-to-play.html', 'web/privacy.html'] },
  },
  server: { proxy: { '/ws': { target: 'ws://localhost:3000', ws: true } } },
  test: { root: '.', include: ['src/**/*.test.ts', 'test/**/*.test.ts'] },
});
