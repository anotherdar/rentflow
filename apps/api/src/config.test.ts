import { expect, it } from 'vitest';
import { loadConfig } from './config.js';

const productionEnv = {
  NODE_ENV: 'production',
  JWT_SECRET: 'production-secret',
  DATABASE_URL: 'postgres://localhost/rentflow',
  CORS_ORIGIN: 'https://admin.example.com',
};

it('requires an explicit CORS origin in production', () => {
  expect(() => loadConfig({ ...productionEnv, CORS_ORIGIN: '*' })).toThrow(
    /CORS_ORIGIN/,
  );
  const withoutOrigin = { ...productionEnv, CORS_ORIGIN: undefined };
  expect(() => loadConfig(withoutOrigin)).toThrow(/CORS_ORIGIN/);
});

it('keeps swagger off in production and on locally', () => {
  expect(loadConfig(productionEnv).enableSwagger).toBe(false);
  expect(
    loadConfig({ ...productionEnv, ENABLE_SWAGGER: 'true' }).enableSwagger,
  ).toBe(false);
  expect(loadConfig({ NODE_ENV: 'development' }).enableSwagger).toBe(true);
});

it('caps auth attempts at the global rate limit', () => {
  const config = loadConfig({
    ...productionEnv,
    RATE_LIMIT_MAX: '8',
    AUTH_RATE_LIMIT_MAX: '20',
    RATE_LIMIT_WINDOW_MS: '30000',
  });

  expect(config.rateLimitMax).toBe(8);
  expect(config.authRateLimitMax).toBe(8);
  expect(config.rateLimitWindowMs).toBe(30_000);
  expect(config.trustProxy).toBe(false);
});
