import { defineConfig } from 'vitest/config';

// Normalize Windows drive letter casing so Vitest works whether launched from e:\ or E:\
const normalizedRoot = process.cwd().replace(/^[a-z]:/, (match) => match.toUpperCase());

export default defineConfig({
  root: normalizedRoot,
  test: {
    environment: 'node',
    setupFiles: ['./vitest.setup.ts'],
    globals: true,
    env: {
      JWT_ACCESS_SECRET: 'test-access-secret',
      JWT_REFRESH_SECRET: 'test-refresh-secret',
      TWILIO_AUTH_TOKEN: 'test-twilio-auth-token',
      NODE_ENV: 'test',
    },
  },
});
