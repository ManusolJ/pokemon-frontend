import { fileURLToPath } from 'node:url';

import { defineConfig } from 'vitest/config';

const fromRoot = (path: string): string => fileURLToPath(new URL(`../${path}`, import.meta.url));

/**
 * Unit tests for the edge worker. Run with `npm run test:worker`. The worker shares code with the
 * app through the `@shared` and `@core` path aliases, which Vitest doesn't read from tsconfig.
 */
export default defineConfig({
  root: fromRoot(''),
  resolve: {
    alias: {
      '@core': fromRoot('src/app/core'),
      '@shared': fromRoot('src/app/shared'),
    },
  },
  test: {
    include: ['worker/**/*.spec.ts'],
    environment: 'node',
  },
});
