import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    include: ['{scripts,shared,src,worker}/**/*.test.ts'],
  },
});
