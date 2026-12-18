import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    include: ['{shared,src,worker}/**/*.test.ts'],
  },
});
