import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts', 'src/**/*.test.tsx'],
    // The soak test walks 7 sim days; give it room but keep the default tight.
    testTimeout: 20_000,
  },
});
