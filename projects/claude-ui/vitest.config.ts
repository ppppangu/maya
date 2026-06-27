import { defineConfig } from 'vitest/config';

export default defineConfig({
  root: import.meta.dirname,
  test: {
    clearMocks: true,
    environment: 'node',
    include: ['test/**/*.test.ts'],
    passWithNoTests: false,
    restoreMocks: true,
  },
});
