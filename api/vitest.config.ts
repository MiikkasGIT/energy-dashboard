import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['test/**/*.test.ts'],
    // All test files share one test database, so they must not run at the same time.
    fileParallelism: false,
  },
});
