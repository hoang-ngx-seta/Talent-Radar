import { defineConfig } from 'vitest/config';
export default defineConfig({
  test: {
    environment: 'happy-dom',
    include: ['lab/**/*.test.jsx'],
    setupFiles: ['./tests/setup.ts'],
    testTimeout: 15000,
  },
});
