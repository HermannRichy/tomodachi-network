import swc from 'unplugin-swc';
import { defineConfig } from 'vitest/config';

// Tests de bout en bout : vraie base PostgreSQL (tomodachi_test) et vrai Redis.
export default defineConfig({
  plugins: [swc.vite({ module: { type: 'es6' } })],
  test: {
    globals: true,
    root: './',
    include: ['test/**/*.e2e-spec.ts'],
    setupFiles: ['test/support/env.ts'],
    globalSetup: ['test/support/global-setup.ts'],
    fileParallelism: false,
    testTimeout: 30_000,
    hookTimeout: 60_000,
  },
});
