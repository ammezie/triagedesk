import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    setupFiles: ['./test/setup.ts'],
    testTimeout: 20_000,
    env: {
      NODE_ENV: 'test',
      OPENAI_API_KEY: 'sk-test-not-used',
      MODEL_STANDARD: 'mock-standard',
      DATABASE_URL: 'pglite://memory',
      CONTEXT_TOKEN_BUDGET: '6000',
    },
  },
});
