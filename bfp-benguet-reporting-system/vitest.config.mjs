import { defineConfig } from 'vitest/config';

// Unit tests for the pure helpers in lib/ (no database, no browser). The browser suites live in
// ../tests (Playwright). `npm run test:coverage` writes coverage/lcov.info for SonarQube.
export default defineConfig({
  test: {
    include: ['tests/unit/**/*.test.js'],
    environment: 'node',
    env: { SUPABASE_URL: 'https://example.supabase.co/' },
    coverage: {
      provider: 'v8',
      reporter: ['text-summary', 'lcov'],
      reportsDirectory: 'coverage',
      include: ['lib/**/*.js'],
    },
  },
});
